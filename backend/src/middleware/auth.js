import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
    const authHeader = req.headers['authorization'] || req.headers.authorization; 
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }
    const token = authHeader.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, decodedPayload) => {
        if (err) {
            return res.status(401).json({ msg: 'Token is not valid or has expired' });
        }
        req.user = decodedPayload; 
        next();
    });
}
