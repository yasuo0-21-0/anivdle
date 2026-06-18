import 'dotenv/config';
import db from '../src/config/db.js';
import champions from '../../frontend/champions.json' assert { type: 'json' };

for (const champion of champions) {
    try {
        await db.query(
            `INSERT INTO champion (id, name, gender, resource, range_type, release_year, icon_url, position, species, region)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                champion.id,
                champion.name,
                champion.gender,
                champion.resource,
                champion.range_type,
                champion.release_year,
                champion.assets?.icon || champion.icon_url,
                JSON.stringify(champion.position),
                JSON.stringify(champion.species),
                JSON.stringify(champion.region)
            ]
        );
        console.log(`Inserted: ${champion.name}`);
    } catch (err) {
        console.error(`Error inserting ${champion.name}:`, err.message);
    }
}
console.log('Database seeding complete');
await db.end();
