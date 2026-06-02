import fs from 'fs';

export function isScheduleQuestion(message) {
    const regex = /\b(quand.*(stream|live)|(prochain|heure).*(stream|live)|planning)\b/i;
    return regex.test(message);
    console.log("Schedule question detected:", message);
}

export function handleScheduleCommand(message) {
    try {
        const rawData = fs.readFileSync('events-otw.json', 'utf-8');
        const scheduleData = JSON.parse(rawData);

        const msg = message.trim().toLowerCase();

        const events = scheduleData.segments;

        if (!events || events.length === 0) {
            return "Aucun stream prévu pour le moment. 😕";
        }

        if (msg === "planning") {
            const brodcasterName = scheduleData.broadcaster_name.toLowerCase();
            return `📅 Planning complet : https://www.twitch.tv/${brodcasterName}/schedule`;
        }

        // Date actuelle
        const now = new Date();

        // Cherche le prochain stream
        const nextEvent = events.find(event => {
            const eventDate = new Date(event.start_time);
            return eventDate > now;
        });

        if (!nextEvent) {
            return "Aucun prochain stream trouvé. 😕";
        }

        // Format FR
        const formattedDate = new Date(nextEvent.start_time)
            .toLocaleString('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit'
            }).replace(':', 'h');

        return `📅 Prochain stream sur ${nextEvent.category.name} le ${formattedDate}`;

    } catch (error) {
        console.error('Error in schedule command:', error);
        return "Impossible de récupérer le planning pour le moment. 😕";
    }
}