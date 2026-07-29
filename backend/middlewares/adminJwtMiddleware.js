const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const adminJwtMiddleware = async (req, res, next) => {
    console.log("Inside Admin JWT middleware");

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

        let userRole = jwtVerification.role;
        if (!userRole) {
            const user = (jwtVerification.id || jwtVerification._id)
                ? await User.findById(jwtVerification.id || jwtVerification._id)
                : await User.findOne({ email: req.payload });

            if (user) {
                userRole = user.role;
                req.user = user;
            }
        }

        if (userRole === "Admin" || userRole === "admin") {
            next();
        } else {
            console.log(userRole);
            res.status(403).json("Access denied");
        }
    } catch (err) {
        res.status(401).json("Authentication error: " + err);
    }
};

module.exports = adminJwtMiddleware;
