import fs from 'fs';

const VIEWERS_FILE = 'active_viewers.json';

// Initialiser le fichier des viewers
export function initViewersFile() {
    if (!fs.existsSync(VIEWERS_FILE)) {
        fs.writeFileSync(VIEWERS_FILE, JSON.stringify({ viewers: [], startedAt: null }, null, 2));
    }
}

// Ajouter un viewer à la liste
export function addViewer(username) {
    try {
        const data = JSON.parse(fs.readFileSync(VIEWERS_FILE, 'utf-8'));
        
        // Éviter les doublons
        if (!data.viewers.includes(username)) {
            data.viewers.push(username);
            fs.writeFileSync(VIEWERS_FILE, JSON.stringify(data, null, 2));
            console.log(`✅ Viewer added: ${username}`);
        }
    } catch (error) {
        console.error('Error adding viewer:', error);
    }
}

// Récupérer tous les viewers actifs
export function getActiveViewers() {
    try {
        const data = JSON.parse(fs.readFileSync(VIEWERS_FILE, 'utf-8'));
        return data.viewers || [];
    } catch (error) {
        console.error('Error getting viewers:', error);
        return [];
    }
}

// Vider la liste des viewers (quand le stream se termine)
export function flushViewers() {
    try {
        fs.writeFileSync(VIEWERS_FILE, JSON.stringify({ viewers: [], startedAt: null }, null, 2));
        console.log('✅ Viewers list cleared');
    } catch (error) {
        console.error('Error flushing viewers:', error);
    }
}

// Obtenir la taille de la liste
export function getViewersCount() {
    const viewers = getActiveViewers();
    return viewers.length;
}