/* Adapts the Forest Glass pages to the account and notification modules in Vite. */
(() => {
    const workspaceKey = 'travelsplit-react-workspace-v1';
    const uiEvent = 'travelsplit:ui';
    const imageByTrip = { altai: 'mountains', norway: 'forest', switzerland: 'mountains', italy: 'italy', japan: 'japan' };
    const routeKeys = { 'trip:altai': 'altai', 'trip:italy': 'coast' };
    let accountId = null;
    let tripRevision = 0;
    let demoNotifications = false;

    function migrate(seed) {
        try {
            if (localStorage.getItem(Store.key)) return seed;
            const old = JSON.parse(localStorage.getItem(workspaceKey) || 'null');
            const lists = ['users', 'trips', 'teams', 'memberships', 'invitations', 'bookings', 'albums', 'media', 'places', 'favorites'];
            if (old?.version !== 1 || !lists.every(key => Array.isArray(old[key])) || !old.users.length) return seed;
            const ownerByTeam = new Map(old.teams.map(team => [team.id, team.ownerUserId]));
            const demo = old.users.find(user => user.id === old.currentUserId && !user.serverAccount)
                || old.users.find(user => user.id === 'demo-anna');
            const routeKey = key => routeKeys[key] || key.replace(/^atlas:/, '');
            const points = {};
            for (const [key, value] of Object.entries(old.routeStops || {})) {
                if (Array.isArray(value)) (points[routeKey(key)] ??= []).push(...value);
            }
            const updated = {
                ...seed,
                profile: demo?.displayName || seed.profile,
                users: old.users,
                trips: old.trips.map(trip => ({
                    id: trip.id, teamId: trip.teamId, name: trip.place, country: trip.destination,
                    start: trip.start, end: trip.end, status: trip.status, notes: trip.notes,
                    image: Object.hasOwn(imageByTrip, trip.id) ? imageByTrip[trip.id] : 'forest',
                    budget: trip.budget, expenses: trip.expenses || [], timeZone: trip.timeZone,
                })),
                teams: old.teams,
                memberships: old.memberships.map(member => ({
                    ...member, role: ownerByTeam.get(member.teamId) === member.userId ? 'OWNER' : 'MEMBER',
                })),
                invitations: old.invitations,
                bookings: old.bookings.map(booking => ({ ...booking, amount: String(booking.amount) })),
                albums: old.albums,
                media: old.media.map(item => ({ ...item, kind: 'PHOTO', storageKey: item.id })),
                places: old.places.map(place => ({ ...place, city: place.name })),
                atlasRoutePoints: points,
                atlasFavorites: [...new Set(old.favorites.map(routeKey))],
                collaborationInitialized: true,
            };
            if (!Store.save(updated)) return seed;
            if (demo) {
                demoUserId = demo.id;
                Store.setPref('demo-user', demo.id);
            }
            return updated;
        } catch {
            return seed;
        }
    }

    function upsertServerTrip(serverTrip) {
        if (!Array.isArray(data.users)) data.users = [];
        if (!Array.isArray(data.teams)) data.teams = [];
        if (!Array.isArray(data.memberships)) data.memberships = [];
        if (!Array.isArray(data.trips)) data.trips = [];

        const members = Array.isArray(serverTrip.members) ? serverTrip.members : [];
        for (const member of members) {
            const memberId = 'account:' + member.id;
            const identity = { id: memberId, username: member.username, displayName: member.displayName, serverAccount: true };
            const idx = data.users.findIndex(user => user.id === memberId);
            if (idx < 0) data.users.push(identity);
            else data.users[idx] = identity;
        }

        const organizer = members.find(member => member.role === 'ORGANIZER') || members[0];
        const ownerUserId = organizer ? 'account:' + organizer.id : accountId;
        const teamIdx = data.teams.findIndex(team => team.id === serverTrip.teamId);
        const teamRecord = { id: serverTrip.teamId, name: serverTrip.title, ownerUserId, createdAt: serverTrip.createdAt };
        if (teamIdx < 0) data.teams.push(teamRecord);
        else data.teams[teamIdx] = teamRecord;

        data.memberships = data.memberships.filter(item => item.teamId !== serverTrip.teamId);
        for (const member of members) {
            data.memberships.push({
                teamId: serverTrip.teamId,
                userId: 'account:' + member.id,
                role: member.role === 'ORGANIZER' ? 'OWNER' : 'MEMBER',
                joinedAt: serverTrip.createdAt || new Date().toISOString(),
            });
        }

        const existing = data.trips.find(item => item.id === serverTrip.id);
        const tripRecord = {
            id: serverTrip.id,
            teamId: serverTrip.teamId,
            name: serverTrip.title,
            country: serverTrip.destination,
            start: serverTrip.startsOn,
            end: serverTrip.endsOn,
            status: existing?.status || 'planned',
            notes: serverTrip.description || '',
            image: serverTrip.coverImageUrl || existing?.image || 'forest',
            budget: Math.round((serverTrip.budgetMinor || 0) / 100),
            expenses: existing?.expenses || [],
            timeZone: existing?.timeZone || '',
            serverSynced: true,
        };
        const tripIdx = data.trips.findIndex(item => item.id === serverTrip.id);
        if (tripIdx < 0) data.trips.push(tripRecord);
        else data.trips[tripIdx] = tripRecord;
    }

    async function syncServerTrips() {
        if (typeof fetch !== 'function' || !accountId) return;
        const revision = tripRevision;
        try {
            const response = await fetch('/api/me/trips', { cache: 'no-store' });
            if (!response.ok) return;
            const serverTrips = await response.json();
            if (revision !== tripRevision || !Array.isArray(serverTrips)) return;
            const incomingIds = new Set(serverTrips.map(item => item.id));
            const staleTeamIds = new Set(
                (data.trips || []).filter(item => item.serverSynced && !incomingIds.has(item.id)).map(item => item.teamId)
            );
            data.trips = (data.trips || []).filter(item => !item.serverSynced || incomingIds.has(item.id));
            if (staleTeamIds.size > 0) {
                data.teams = (data.teams || []).filter(team => !staleTeamIds.has(team.id));
                data.memberships = (data.memberships || []).filter(item => !staleTeamIds.has(item.teamId));
            }
            for (const serverTrip of serverTrips) upsertServerTrip(serverTrip);
            persist();
            render();
            updateUI();
        } catch {
            // Keep existing local state if the server is temporarily unreachable.
        }
    }

    async function mutateServerTrip(path, method, payload) {
        const currentAccount = accountId;
        const options = { method };
        if (payload !== undefined) {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify(payload);
        }
        const response = await fetch(path, options);
        if (accountId !== currentAccount) throw Error(t("storageError"));
        if (response.status === 404 && method === 'DELETE') {
            tripRevision++;
            return null;
        }
        if (!response.ok) {
            const error = await response.json().catch(() => null);
            throw Error(error?.message || t("storageError"));
        }
        const result = response.status === 204 ? null : await response.json();
        if (accountId !== currentAccount) throw Error(t("storageError"));
        tripRevision++;
        return result;
    }

    async function createServerTrip(payload, status) {
        const created = await mutateServerTrip('/api/trips', 'POST', payload);
        upsertServerTrip(created);
        if (status === 'completed') data.trips.find(trip => trip.id === created.id).status = status;
        persist();
        return created;
    }

    async function saveServerTripNotes(tripId, notes) {
        const result = await mutateServerTrip('/api/trips/' + encodeURIComponent(tripId) + '/notes', 'PATCH', { notes });
        return result.notes;
    }

    function deleteServerTrip(tripId) {
        return mutateServerTrip('/api/trips/' + encodeURIComponent(tripId), 'DELETE');
    }

    function setAccount(account, sampleTrips = []) {
        tripRevision++;
        accountId = account ? 'account:' + account.id : null;
        if (account) {
            const identity = { id: accountId, username: account.username, displayName: account.name, serverAccount: true };
            const old = data.users.findIndex(user => user.id === accountId);
            if (old < 0) data.users.push(identity);
            else data.users[old] = identity;
            for (const trip of data.trips.filter(item => sampleTrips.includes(item.id))) {
                const team = data.teams.find(item => item.id === trip.teamId);
                if (team?.ownerUserId === 'demo-anna' && !data.memberships.some(item => item.teamId === team.id && item.userId === accountId)) {
                    data.memberships.push({ teamId: team.id, userId: accountId, role: 'MEMBER', joinedAt: new Date().toISOString() });
                }
            }
            persist();
        }
        selectedAlbumId = null;
        slide = 0;
        closeModal();
        render();
        if (account) void syncServerTrips();
    }

    function updateUI() {
        window.dispatchEvent(new Event(uiEvent));
    }

    function canUseNotifications() {
        return Boolean(accountId) || (demoNotifications && ['anna', 'maria', 'ivan', 'dmitry'].includes(currentMember().username));
    }

    function getTrip(id) {
        if (!canViewTrip(id)) return null;
        const trip = data.trips.find(item => item.id === id);
        return { id, place: local(trip.name), timeZone: trip.timeZone || '' };
    }

    function openTarget(tripId, targetType, targetId) {
        if (!getTrip(tripId)) return false;
        const tab = targetType === 'ITINERARY' ? 'reminders' : targetType === 'BOOKING' ? 'bookings' : 'route';
        navigate('trips');
        tripDetail(tripId, tab);
        if (tab === 'reminders') {
            const portal = document.querySelector('[data-margo-reminders]');
            if (portal) portal.dataset.targetId = targetId;
            updateUI();
        } else if (tab === 'bookings') {
            const button = [...document.querySelectorAll('#modal [data-booking]')].find(item => item.dataset.booking === targetId);
            button?.focus();
        }
        return true;
    }

    function expenses(trip) {
        const en = lang === 'en';
        const entries = Array.isArray(trip.expenses) ? trip.expenses : [];
        const format = value => new Intl.NumberFormat(en ? 'en-GB' : 'ru-RU', { style: 'currency', currency: 'RUB' }).format(value);
        const budget = Number(trip.budget) || 0;
        const spent = entries.reduce((total, item) => total + (Number(item.amount) || 0), 0);
        return `<p>${en ? 'Budget' : 'Общий бюджет'}: <strong>${format(budget)}</strong></p>
            <p>${en ? 'Spent' : 'Потрачено'}: <strong>${format(spent)}</strong></p>
            ${entries.map(item => `<div class="itinerary-item"><span>${esc(item.title)}<br><small>${esc(item.paidBy)} · ${esc(item.date)}</small></span><strong>${format(Number(item.amount) || 0)}</strong></div>`).join('')}`;
    }

    globalThis.TravelSplitMargo = {
        get accountId() { return accountId; },
        get language() { return lang; },
        get theme() { return theme; },
        get user() { return currentMember(); },
        getTrip, setAccount, migrate, openTarget, updateUI, expenses, createTrip: createServerTrip, saveTripNotes: saveServerTripNotes, deleteTrip: deleteServerTrip,
        canUseNotifications, toast: message => toast(message),
        setColorMode(value) {
            theme = value;
            Store.setPref('theme', value);
            setTheme();
            updateUI();
        },
        getMotion() { return globalThis.JourneyMotion.preference(); },
        setMotion(allowed) { globalThis.JourneyMotion.setPreference(allowed); },
        enableDemoNotifications(enabled) { demoNotifications = enabled; },
    };
})();
