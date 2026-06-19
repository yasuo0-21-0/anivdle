import express from 'express';
import db from '../config/db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

function safeParse(value) {
    if (!value) return [];
    if (typeof value !== 'string') return value;
    try {
        return JSON.parse(value);
    } catch {
        return value ? [value] : [];
    }
}

async function get_dailyChampion(today) {
    const [results] = await db.query('SELECT COUNT(*) as total FROM champion');
    const total = results[0].total;
    if (total === 0) return null;
    const seed = today.split('-').join('');
    const index = parseInt(seed) % total;
    const [champion] = await db.query('SELECT * FROM champion ORDER BY id LIMIT 1 OFFSET ?', [index]);
    if (champion.length === 0) return null;
    const daily = champion[0];
    daily.position = safeParse(daily.position);
    daily.species = safeParse(daily.species);
    daily.region = safeParse(daily.region);
    //console.log(`Champion: ${daily.name} ID: ${daily.id}`);
    return daily;
}

router.get('/champions', async (req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM champion');
        results.forEach(champion => {
            champion.position = safeParse(champion.position);
            champion.species = safeParse(champion.species);
            champion.region = safeParse(champion.region);
        });
        res.json(results);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Database error' });
    }
});

router.get('/daily', authenticate, async (req, res) => {
    try { 
        const today = new Date().toISOString().split('T')[0];
        const dailyChampion = await get_dailyChampion(today);
        if (!dailyChampion) return res.status(404).json({ msg: 'No champions loaded' });
        res.json({ status: "Daily champion locked and ready" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Database error' });
    }
});

router.post('/guess', authenticate, async (req, res) => {
    const { guessId } = req.body;
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    try {
        const [userRows] = await db.query('SELECT streak, tries, DATE_FORMAT(last_played, "%Y-%m-%d") as last_played, has_won FROM user WHERE id = ?', [userId]);
        if (userRows.length === 0) return res.status(404).json({ msg: 'User not found' });

        let { streak, tries, last_played, has_won } = userRows[0];
        if (last_played !== today) {
            tries = 0;
            has_won = 0;
        }
        if (has_won === 1) {
            return res.status(403).json({ msg: 'You have already guessed today\'s champion' });
        }
        if (tries >= 5) return res.status(403).json({ msg: 'No attempts remaining today' });

        const secret = await get_dailyChampion(today);
        if (!secret) return res.status(404).json({ msg: 'Secret champion not found' });

        const [guessRows] = await db.query('SELECT * FROM champion WHERE id = ?', [guessId]);
        if (guessRows.length === 0) return res.status(404).json({ msg: 'Guessed champion not found' });

        const guess = guessRows[0];
        guess.position = safeParse(guess.position);
        guess.species = safeParse(guess.species);
        guess.region = safeParse(guess.region);

        tries += 1;
        const isCorrect = (guess.id === secret.id);

        if (isCorrect) {
            streak += 1;
            has_won = 1;
            await db.query(`
                INSERT INTO game_history (user_id, game_date, tries, won)
                VALUES (?, ?, ?, 1) 
                ON DUPLICATE KEY UPDATE tries = ?, won = 1
            `, [userId, today, tries, tries]);
        } else if (tries >= 5) {
            streak = 0;
            await db.query(`
                INSERT INTO game_history (user_id, game_date, tries, won)
                VALUES (?, ?, ?, 0) 
                ON DUPLICATE KEY UPDATE tries = ?, won = 0
            `, [userId, today, tries, tries]);
        }
        await db.query(
            'UPDATE user SET streak = ?, tries = ?, last_played = ?, has_won = ? WHERE id = ?', 
            [streak, tries, today, has_won, userId]
        );

        const compareArrays = (arr1, arr2) => {
            const a1 = Array.isArray(arr1) ? arr1 : [];
            const a2 = Array.isArray(arr2) ? arr2 : [];
            if (a1.length === a2.length && a1.every(v => a2.includes(v))) return "correct";
            return a1.some(v => a2.includes(v)) ? "partial" : "incorrect";
        };

        res.json({
            isCorrect, streak, tries, championName: isCorrect ? secret.name: null,
            comparison: {
                gender: guess.gender === secret.gender,
                position: compareArrays(guess.position, secret.position),
                species: compareArrays(guess.species, secret.species),
                resource: guess.resource === secret.resource,
                range: guess.range_type === secret.range_type,
                region: compareArrays(guess.region, secret.region),
                direction: Math.sign(Number(secret.release_year) - Number(guess.release_year))
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Database tracking failed' });
    }
});

router.get('/me', authenticate, async (req, res) => {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];
    try {
        const [rows] = await db.query('SELECT id, username, streak, tries, DATE_FORMAT(last_played, "%Y-%m-%d") as last_played, has_won FROM user WHERE id = ?', [userId]);
        if (rows.length === 0) return res.status(404).json({ msg: 'User not found' });
        
        let user = rows[0];
        if (user.last_played !== today) {
            user.tries = 0;
            user.has_won = 0;
            user.last_played = today;
            await db.query('UPDATE user SET tries = 0, has_won = 0, last_played = ? WHERE id = ?', [today, userId]);
        }
        res.json({ id: user.id, username: user.username, streak: user.streak, tries: user.tries, has_won: user.has_won });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Database error' });
    }
});

router.get('/leaderboard', async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    try {
        const [rows] = await db.query(
            `SELECT u.username, gh.tries 
             FROM game_history gh
             JOIN user u ON gh.user_id = u.id
             WHERE gh.game_date = ? AND gh.won = 1
             ORDER BY gh.tries ASC, u.username ASC`,
            [today]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Failed to fetch leaderboard' });
    }
});

router.get('/shame', async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    try {
        const [rows] = await db.query(
            `SELECT u.username 
             FROM game_history gh
             JOIN user u ON gh.user_id = u.id
             WHERE gh.game_date = ? AND gh.won = 0
             ORDER BY u.username ASC`,
            [today]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Failed to fetch wall of shame' });
    }
});

export default router;