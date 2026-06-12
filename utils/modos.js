import fs from 'fs';

const MODOS_FILE = 'modos.json';

function loadModos() {
    if (!fs.existsSync(MODOS_FILE)) {
        fs.writeFileSync(MODOS_FILE, JSON.stringify([], null, 2));
        return [];
    }

    try {
        const data = fs.readFileSync(MODOS_FILE, 'utf-8');

        if (!data.trim()) {
            return [];
        }

        return JSON.parse(data);

    } catch (err) {
        console.error("❌ modos.json corrompu, reset automatique");

        fs.writeFileSync(MODOS_FILE, JSON.stringify([], null, 2));
        return [];
    }
}

function saveModos(modos) {
    fs.writeFileSync(MODOS_FILE, JSON.stringify(modos, null, 2));
}

export function isUserModerator(userId) {
    const modos = loadModos();
    return modos.some(m => m.id === userId);
}

export function addModo(userId, login) {
    const modos = loadModos();

    if (modos.some(m => m.id === userId)) {
        return false;
    }

    modos.push({
        id: userId,
        login,
        addedAt: new Date().toISOString()
    });

    saveModos(modos);
    return true;
}

export function removeModo(userId) {
    const modos = loadModos();

    const filtered = modos.filter(m => m.id !== userId);

    if (filtered.length === modos.length) {
        return false; // pas trouvé
    }

    saveModos(filtered);
    return true;
}

export function listModos() {
    const modos = loadModos();

    // Retour simple (tableau brut)
    return modos;
}