const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const jwtMiddleware = async (req, res, next) => {
    console.log("Inside JWT middleware");

    if (!req.headers.authorization) {
        return res.status(401).json("Authentication error: No token provided");
    }

    const authHeader = req.headers.authorization;
    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader.slice(7);

    try {
        const jwtKey = process.env.jwtKey || process.env.JWT_SECRET || 'secretkey';
        const jwtVerification = jwt.verify(token, jwtKey);
        console.log(jwtVerification);

        req.payload = jwtVerification.userMail || jwtVerification.email || jwtVerification.id || jwtVerification.userId;
        req.role = jwtVerification.role;

        if (jwtVerification.id || jwtVerification._id) {
            const user = await User.findById(jwtVerification.id || jwtVerification._id);
            if (user) req.user = user;
        } else if (req.payload) {
            const user = await User.findOne({ email: req.payload });
            if (user) req.user = user;
        }

        next();
    } catch (err) {
        res.status(401).json("Authentication error: " + err);
    }
};

module.exports = jwtMiddleware;
