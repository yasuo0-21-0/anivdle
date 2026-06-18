import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db from './src/config/db.js';
import authRoutes from './src/routes/auth.js';
import userRoutes from './src/routes/user.js';
import gameRoutes from './src/routes/game.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Backend running');
});

app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/game', gameRoutes);

app.listen(PORT, async () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    try {
        const connection = await db.getConnection();
        console.log('Database connection pool established successfully.');
        connection.release();
    } catch (err) {
        console.error('CRITICAL ERROR: Could not connect to the database on startup!');
        console.error(err.message);
    }
});
