import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

// Get directory path for file operations
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const users = new Map();

async function init_userdb() {
    // Quit if database is not empty
    if (users.size > 0) return;

    try {
        // Read users.json file
        const filePath = path.join(__dirname, '../users.json');
        const data = await fs.readFile(filePath, 'utf8');
        const userArray = JSON.parse(data);

        // Populate users map
        userArray.forEach(user => {
            users.set(user.username, user);
        });
    } catch (error) {
        console.error('Error initializing user database:', error);
    }
}

async function validate_user(username, password) {
    const user = users.get(username);

    // Check if user exists and password matches
    if (!user || user.password !== password) {
        return false;
    }

    return {
        username: user.username,
        role: user.role,
        enabled: user.enabled
    };
}

const route = express.Router();

const form = multer();

route.use(express.urlencoded({ extended: true }));

route.post('/login', form.none(), async (req, res) => {
    try {
        // Debug: Check if we're receiving form data
        console.log('Received login data:', req.body);

        // Initialize user database if empty
        if (users.size === 0) {
            await init_userdb();
        }

        // Reset login status if already logged in
        if (req.session.logged) {
            req.session.logged = false;
        }

        // Destructure with fallback to avoid errors
        const { username = '', password = '' } = req.body;

        // Validate input presence
        if (!username || !password) {
            return res.status(400).json({
                status: "failed",
                message: "Username and password are required"
            });
        }

        // Validate user credentials
        const user = await validate_user(username, password);

        if (!user) {
            // Invalid credentials
            return res.status(401).json({
                status: "failed",
                message: "Incorrect username and password"
            });
        }

        if (!user.enabled) {
            // User exists but is disabled
            return res.status(401).json({
                status: "failed",
                message: `User \`${username}\` is currently disabled`
            });
        }

        // Valid user - set session data
        req.session.logged = true;
        req.session.username = user.username;
        req.session.role = user.role;
        req.session.timestamp = new Date().toISOString();

        // Send success response
        return res.json({
            status: "success",
            user: {
                username: user.username,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            status: "failed",
            message: "Server error during login"
        });
    }
});

route.post('/logout', (req, res) => {
    if (req.session.logged) {
        // Destroy session if logged in
        req.session.destroy(err => {
            if (err) {
                return res.status(500).json({
                    status: "failed",
                    message: "Error logging out"
                });
            }
            res.end();
        });
    } else {
        // Not logged in
        res.status(401).json({
            status: "failed",
            message: "Unauthorized"
        });
    }
});

route.get('/me', async (req, res) => {
    if (req.session.logged && req.session.username) {
        // Get user information from database
        const user = users.get(req.session.username);

        if (user) {
            return res.json({
                status: "success",
                user: {
                    username: user.username,
                    role: user.role
                }
            });
        }
    }

    // Not logged in or user not found
    res.status(401).json({
        status: "failed",
        message: "Unauthorized"
    });
});

export default route;
