import fetch from 'node-fetch';
import { CONFIG } from './config/config.js';
import * as fs from 'fs';

export async function getSchedule(scheduleUrl, clientId, oauthToken) {
    try {
        const response = await fetch(scheduleUrl, {
            headers: {
                'Authorization': `Bearer ${oauthToken}`,
                'Client-Id': clientId,
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch schedule: ${response.statusText}`);
        }

        const data = await response.json();
        return data.data || [];
    } catch (error) {
        console.error('Error fetching schedule:', error);
        return [];
    }
}

export function saveScheduleToFile(schedule) {
    try {
        fs.writeFileSync('events-otw.json', JSON.stringify(schedule, null, 2), 'utf-8');
        console.log('✅ Schedule saved to events-otw.json');
    } catch (error) {
        console.error('Error saving schedule:', error);
    }
}