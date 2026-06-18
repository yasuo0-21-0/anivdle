import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';

const router = express.Router();

router.post('/register', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ msg: 'Please enter all fields' });
    }
    try {
        const [results] = await db.query('SELECT id FROM user WHERE username = ?', [username]);
        if (results.length > 0) return res.status(400).json({ msg: 'Username already taken' });
        const hashed = await bcrypt.hash(password, 10);
        const [result] = await db.query('INSERT INTO user (username, password) VALUES (?, ?)', [username, hashed]);
        res.status(201).json({ msg: 'User created', userId: result.insertId });
    } catch (err) {
        console.error("Registration endpoint crash:", err);
        res.status(500).json({ msg: 'Server error processing registration' });
    }
});

router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const today = new Date().toISOString().split('T')[0];
    if (!username || !password) {
        return res.status(400).json({ msg: 'Please enter all fields' });
    }
    try {
        const [results] = await db.query('SELECT id, username, password, DATE_FORMAT(last_played, "%Y-%m-%d") as last_played FROM user WHERE username = ?', [username]);
        if (results.length === 0) return res.status(401).json({ msg: 'Invalid credentials' });
        const user = results[0];
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ msg: 'Invalid credentials' });
        if (user.last_played !== today) {
            await db.query('UPDATE user SET tries = 0, has_won = 0, last_played = ? WHERE id = ?', [today, user.id]);
        }
        const token = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({ token, username: user.username });
    } catch (err) {
        console.error("Login endpoint crash:", err);
        res.status(500).json({ msg: 'Server error processing login' });
    }
});

export default router;