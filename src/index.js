import express from 'express';
import session from 'express-session';
import path from 'path';
import { fileURLToPath } from 'url';
import login from './login.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
    session({
        secret: '20231234_eie4432_lab4', //Student ID
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true },
    })
);

app.use(
    session({
        secret: '23110035D_eie4432_lab4', // student ID
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true },
    })
);

app.use('/auth', login);

app.get('/', (req, res) => {
    // Redirect based on login status
    if (req.session.logged) {
        res.redirect('/index.html');
    } else {
        res.redirect('/login.html');
    }
});

app.use('/', express.static(path.join(__dirname, '../static')));

const PORT = 8080;
app.listen(PORT, () => {
    const hktTime = new Date().toLocaleString('en-HK', {
        timeZone: 'Asia/Hong_Kong',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    console.log(`Server started at ${hktTime} (HKT)`);
    console.log(`Server started at http://127.0.0.1:${PORT}`);
});