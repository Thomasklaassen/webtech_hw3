/**
 * Bestandsnaam: server.js
 * Doel: Express backend voor de La Liga applicatie. Beheert de database-connectie, 
 * API endpoints (data ophalen/opslaan) en gebruikerssessies.
 */

const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const logger = require('morgan');

const app = express();
const port = 8002;

// Verbinden met de SQLite database
const db = new sqlite3.Database('./league.db', (err) => {
    if (err) console.error("Database error:", err.message);
    else console.log("Verbonden met de SQLite database.");
});

// Middleware instellingen (Logging, JSON parsers, en statische bestanden)
app.use(logger('dev')); 
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Sessies configureren voor ingelogde gebruikers
app.use(session({
    secret: 'geheim-la-liga-wachtwoord', 
    resave: false,
    saveUninitialized: false
}));

//    API ROUTES VOOR DATA OPHALEN 

// Haal alle spelers op
app.get('/api/players', (req, res) => {
    db.all("SELECT * FROM players", [], (err, rows) => {
        if (err) res.status(500).json({ error: err.message });
        else res.json(rows); 
    });
});

// Haal alle teams op voor de overzichtspagina
app.get('/api/teams', (req, res) => {
    db.all("SELECT * FROM teams", [], (err, rows) => {
        if (err) res.status(500).json({ error: err.message });
        else res.json(rows); 
    });
});

// Haal alle spelers van één specifiek team op
app.get('/api/team/:teamName/players', (req, res) => {
    db.all("SELECT * FROM players WHERE team = ?", [req.params.teamName], (err, rows) => {
        if (err) res.status(500).json({ error: err.message });
        else res.json(rows); 
    });
});

// Haal alle wedstrijden van één specifiek team op
app.get('/api/team/:teamName/matches', (req, res) => {
    db.all("SELECT * FROM matches WHERE homeTeam = ? OR awayTeam = ?", [req.params.teamName, req.params.teamName], (err, rows) => {
        if (err) res.status(500).json({ error: err.message });
        else res.json(rows);
    });
});

// Haal profiel van één specifieke speler op via ID
app.get('/api/player/:id', (req, res) => {
    db.get("SELECT * FROM players WHERE id = ?", [req.params.id], (err, speler) => {
        if (err) res.status(500).json({ error: err.message });
        else if (!speler) res.status(404).json({ error: "Speler niet gevonden" }); 
        else res.json(speler); 
    });
});

//  API ROUTES VOOR DE ADMIN 

// Voeg een nieuwe speler toe (Alleen Admin)
app.post('/api/admin/add-player', (req, res) => {
    if (req.session.role !== 'admin') return res.send("<h1>Toegang geweigerd! Je bent geen admin.</h1>");

    const { firstName, lastName, team, role, number, age, photo } = req.body;
    const stmt = db.prepare("INSERT INTO players (firstName, lastName, team, role, number, age, photo) VALUES (?, ?, ?, ?, ?, ?, ?)");
    
    stmt.run(firstName, lastName, team, role, number, age, photo, function(err) {
        if (err) return res.send("<h1>Fout bij toevoegen speler!</h1>" + err.message);
        res.send("<h1>Speler succesvol toegevoegd!</h1><a href='/admin.html'>Terug naar Admin Paneel</a> <br> <a href='/players.html'>Bekijk de spelers pagina</a>");
    });
    stmt.finalize();
});

// Verwijder een speler (Alleen Admin)
app.post('/api/admin/delete-player', (req, res) => {
    if (req.session.role !== 'admin') return res.status(403).send("Toegang geweigerd");

    const stmt = db.prepare("DELETE FROM players WHERE id = ?");
    stmt.run(req.body.playerId, function(err) {
        if (err) return res.status(500).send("Fout bij verwijderen.");
        res.send("Speler succesvol verwijderd");
    });
    stmt.finalize();
});

// Update een wedstrijdscore (Alleen Admin)
app.post('/api/admin/update-match', (req, res) => {
    if (req.session.role !== 'admin') return res.send("<h1>Toegang geweigerd!</h1>");

    const { matchId, homeScore, awayScore } = req.body;
    const status = (homeScore !== "" && awayScore !== "") ? "played" : "upcoming";

    const stmt = db.prepare("UPDATE matches SET homeScore = ?, awayScore = ?, status = ? WHERE id = ?");
    stmt.run(homeScore, awayScore, status, matchId, function(err) {
        if (err) return res.send("Fout bij updaten: " + err.message);
        res.redirect('/results.html'); 
    });
    stmt.finalize();
});

//  API ROUTES VOOR USERS EN AUTHENTICATIE 

// Registreer een nieuwe bezoeker
app.post('/api/register', (req, res) => {
    const { firstName, lastName, email, password, passwordConfirm, favoriteTeam } = req.body;
    if (password !== passwordConfirm) return res.send("<h1>Fout! Wachtwoorden komen niet overeen.</h1><a href='/login.html'>Ga terug</a>");

    const stmt = db.prepare("INSERT INTO users (firstName, lastName, email, password, favoriteTeam) VALUES (?, ?, ?, ?, ?)");
    stmt.run(firstName, lastName, email, password, favoriteTeam, function(err) {
        if (err) return res.send("<h1>Fout! E-mailadres bestaat waarschijnlijk al.</h1><a href='/login.html'>Ga terug</a>");
        res.send("<h1>Succesvol geregistreerd!</h1><a href='/login.html'>Log nu in</a>");
    });
    stmt.finalize();
});

// Log een bezoeker in
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get("SELECT * FROM users WHERE email = ? AND password = ?", [email, password], (err, user) => {
        if (err) return res.send("Database fout.");
        if (user) {
            req.session.userId = user.id;
            req.session.role = user.role;
            res.redirect('/'); 
        } else {
            res.send("<h1>Fout! Verkeerd emailadres of wachtwoord.</h1><a href='/login.html'>Ga terug</a>");
        }
    });
});

// Check actieve sessie en stuur user data terug
app.get('/api/user', (req, res) => {
    if (req.session.userId) {
        db.get("SELECT id, firstName, lastName, email, role, favoriteTeam FROM users WHERE id = ?", [req.session.userId], (err, user) => {
            if (err || !user) res.json({ loggedIn: false });
            else res.json({ loggedIn: true, user: user });
        });
    } else {
        res.json({ loggedIn: false });
    }
});

// Log de gebruiker uit
app.get('/api/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/'); 
});

// Update het profiel
app.post('/api/profile', (req, res) => {
    if (!req.session.userId) return res.redirect('/login.html');

    const { firstName, lastName, favoriteTeam } = req.body;
    const stmt = db.prepare("UPDATE users SET firstName = ?, lastName = ?, favoriteTeam = ? WHERE id = ?");
    
    stmt.run(firstName, lastName, favoriteTeam, req.session.userId, function(err) {
        if (err) return res.send("<h1>Fout bij updaten!</h1><a href='/profile.html'>Ga terug</a>");
        res.send("<h1>Profiel succesvol geüpdatet!</h1><a href='/profile.html'>Ga terug naar je profiel</a>");
    });
    stmt.finalize();
});

//  API ROUTES VOOR KLASSEMENT EN WEDSTRIJDEN 

// Haal alle wedstrijden op
app.get('/api/matches', (req, res) => {
    db.all("SELECT * FROM matches", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Bereken dynamisch het La Liga leaderboard
app.get('/api/leaderboard', (req, res) => {
    db.all("SELECT * FROM matches WHERE status = 'played'", [], (err, matches) => {
        if (err) return res.status(500).json({ error: err.message });

        let teamsStats = {};

        matches.forEach(m => {
            if (!teamsStats[m.homeTeam]) teamsStats[m.homeTeam] = { team: m.homeTeam, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 };
            if (!teamsStats[m.awayTeam]) teamsStats[m.awayTeam] = { team: m.awayTeam, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 };

            let home = teamsStats[m.homeTeam];
            let away = teamsStats[m.awayTeam];

            home.played++; away.played++;
            home.gf += m.homeScore; home.ga += m.awayScore;
            away.gf += m.awayScore; away.ga += m.homeScore;

            if (m.homeScore > m.awayScore) { 
                home.won++; home.points += 3; away.lost++; 
            } else if (m.homeScore < m.awayScore) { 
                away.won++; away.points += 3; home.lost++; 
            } else { 
                home.drawn++; away.drawn++; home.points += 1; away.points += 1; 
            }
        });

        let leaderboard = Object.values(teamsStats).map(t => {
            t.gd = t.gf - t.ga;
            return t;
        });

        leaderboard.sort((a, b) => b.points - a.points || b.gd - a.gd);
        leaderboard.forEach((t, index) => t.rank = index + 1);

        res.json(leaderboard);
    });
});

// Start de server
app.listen(port, () => {
    console.log(`website draait op http://localhost:${port}`);
});