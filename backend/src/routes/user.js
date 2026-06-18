import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/profile', authenticate, (req, res) => {
    res.json({ msg: `Hello ${req.user.username}` });
});

export default router;
