/**
 * Bestandsnaam: setup.js
 * Doel: Reset en vult de SQLite database met startdata voor de La Liga website.
 * Structuur: Maakt tabellen aan en voegt users, teams, spelers en wedstrijden toe.
 */

const sqlite3 = require('sqlite3').verbose();
// Database verbinding initialiseren
const db = new sqlite3.Database('./league.db');

// Array met de namen van de 10 La Liga teams
const teams = [
    "Real Madrid", "FC Barcelona", "Atletico Madrid", "Sevilla", "Valencia", 
    "Villarreal", "Real Betis", "Real Sociedad", "Athletic Bilbao", "Celta Vigo"
];

// Array met spelers inclusief hun data en foto-URL's
const sterspelers = [
    { fn: "Thibaut", ln: "Courtois", team: "Real Madrid", role: "Goalkeeper", num: 1, age: 31, photo: "https://assets.laliga.com/squad/2025/t186/p60772/2048x2048/p60772_t186_2025_1_003_000.png" },
    { fn: "Jude", ln: "Bellingham", team: "Real Madrid", role: "Midfielder", num: 5, age: 21, photo: "https://assets.laliga.com/squad/2025/t186/p244855/2048x2225/p244855_t186_2025_1_001_000.png" },
    { fn: "Vinícius", ln: "Júnior", team: "Real Madrid", role: "Forward", num: 7, age: 23, photo: "https://assets.laliga.com/squad/2025/t186/p246333/2048x2225/p246333_t186_2025_1_001_000.png" },
    { fn: "Antonio", ln: "Rüdiger", team: "Real Madrid", role: "Defender", num: 22, age: 31, photo: "https://assets.laliga.com/squad/2025/t186/p102380/2048x2225/p102380_t186_2025_1_001_000.png" },
    { fn: "Luka", ln: "Modrić", team: "Real Madrid", role: "Midfielder", num: 10, age: 38, photo: "https://uniqrenders.com/Uploads/12-8-2025/9377/preview-luka-modric-ac-milan-serie-a-croatia-croatian-footballers-render.jpg" },

    { fn: "Marc-André", ln: "ter Stegen", team: "FC Barcelona", role: "Goalkeeper", num: 1, age: 32, photo: "https://fcb-abj-pre.s3.amazonaws.com/img/jugadors/TER%20STEGEN-min.jpg" },
    { fn: "Pedri", ln: "González", team: "FC Barcelona", role: "Midfielder", num: 8, age: 21, photo: "https://www.fcbarcelona.com/photo-resources/2025/09/09/3dd2346c-01bb-4ad9-9b62-ed5cbf8d8b06/08-Pedri.png?width=670&height=790" },
    { fn: "Robert", ln: "Lewandowski", team: "FC Barcelona", role: "Forward", num: 9, age: 35, photo: "https://www.fcbarcelona.com/photo-resources/2025/09/09/3f98839a-bac3-451e-9431-6d58b79588d5/09-Lewandowski.png?width=670&height=790" },
    { fn: "Ronald", ln: "Araújo", team: "FC Barcelona", role: "Defender", num: 4, age: 25, photo: "https://www.fcbarcelona.com/photo-resources/2025/09/09/072afc10-1ec9-483e-a4a5-8775cb6cea23/04-Araujo.png?width=670&height=790" },
    { fn: "Frenkie", ln: "de Jong", team: "FC Barcelona", role: "Midfielder", num: 21, age: 27, photo: "https://www.fcbarcelona.com/photo-resources/2025/09/09/b62d13a8-5712-4823-b627-18dcce921378/21-De_Jong.png?width=670&height=790" }
];

// Start database operaties opeenvolgend
db.serialize(() => {

    // Verwijder oude tabellen indien ze bestaan
    db.run("DROP TABLE IF EXISTS users");
    db.run("DROP TABLE IF EXISTS teams");
    db.run("DROP TABLE IF EXISTS players");
    db.run("DROP TABLE IF EXISTS matches");

    // Maak nieuwe, lege tabellen aan
    db.run(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, firstName TEXT, lastName TEXT, email TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'visitor', favoriteTeam TEXT)`);
    db.run(`CREATE TABLE teams (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, city TEXT, country TEXT)`);
    db.run(`CREATE TABLE players (id INTEGER PRIMARY KEY AUTOINCREMENT, firstName TEXT, lastName TEXT, team TEXT, role TEXT, number INTEGER, age INTEGER, photo TEXT)`);
    db.run(`CREATE TABLE matches (id INTEGER PRIMARY KEY AUTOINCREMENT, homeTeam TEXT, awayTeam TEXT, homeScore INTEGER, awayScore INTEGER, status TEXT)`);

    // Statement voor het invoegen van gebruikers
    const stmtUsers = db.prepare("INSERT INTO users (firstName, lastName, email, password, role, favoriteTeam) VALUES (?, ?, ?, ?, ?, ?)");
    stmtUsers.run("Admin", "Baas", "admin@laliga.com", "admin123", "admin", "Real Madrid");
    stmtUsers.run("Jan", "Jansen", "jan@test.nl", "welkom123", "visitor", "FC Barcelona");
    stmtUsers.run("Piet", "Pieters", "piet@test.nl", "welkom123", "visitor", "Atletico Madrid");
    stmtUsers.run("Klaas", "Klaassen", "klaas@test.nl", "welkom123", "visitor", "Sevilla");
    stmtUsers.finalize();

    // Statement voor het invoegen van teams
    const stmtTeams = db.prepare("INSERT INTO teams (name, city, country) VALUES (?, ?, ?)");
    teams.forEach(t => stmtTeams.run(t, "Onbekend", "Spain"));
    stmtTeams.finalize();

    // Statement voor het invoegen van spelers
    const stmtPlayers = db.prepare("INSERT INTO players (firstName, lastName, team, role, number, age, photo) VALUES (?, ?, ?, ?, ?, ?, ?)");
    
    // Voeg de vooraf gedefinieerde sterspelers toe
    sterspelers.forEach(p => stmtPlayers.run(p.fn, p.ln, p.team, p.role, p.num, p.age, p.photo));
    
    // Array met posities om te verdelen over de overige spelers
    const posities = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
    for (let i = 2; i < teams.length; i++) {
        for (let j = 1; j <= 5; j++) {
            // Genereer willekeurige leeftijd
            let rndAge = Math.floor(Math.random() * 15) + 18; 
            stmtPlayers.run(`Speler${j}`, `Van ${teams[i]}`, teams[i], posities[j % 4], j * 3, rndAge, "https://placehold.co/200x250/eeeeee/333333?text=Geen+Foto");
        }
    }
    stmtPlayers.finalize();

    // Statement voor het invoegen van wedstrijden
    const stmtMatches = db.prepare("INSERT INTO matches (homeTeam, awayTeam, homeScore, awayScore, status) VALUES (?, ?, ?, ?, ?)");
    
    // Array met reeds gespeelde wedstrijden
    const gespeeld = [
        ["Real Madrid", "FC Barcelona", 3, 1], ["Atletico Madrid", "Real Madrid", 1, 1],
        ["Sevilla", "Valencia", 2, 0], ["Villarreal", "Real Betis", 0, 0],
        ["Real Sociedad", "Athletic Bilbao", 2, 1], ["Celta Vigo", "Real Madrid", 1, 4],
        ["FC Barcelona", "Sevilla", 3, 0], ["Valencia", "Atletico Madrid", 1, 2],
        ["Athletic Bilbao", "Villarreal", 1, 1], ["Real Betis", "Real Sociedad", 0, 2]
    ];
    gespeeld.forEach(m => stmtMatches.run(m[0], m[1], m[2], m[3], "played"));

    // Array met toekomstige wedstrijden
    const aankomend = [
        ["Real Madrid", "Valencia"], ["Atletico Madrid", "FC Barcelona"],
        ["Sevilla", "Villarreal"], ["Real Betis", "Celta Vigo"],
        ["Athletic Bilbao", "Real Madrid"], ["FC Barcelona", "Real Sociedad"],
        ["Valencia", "Athletic Bilbao"], ["Villarreal", "Atletico Madrid"],
        ["Celta Vigo", "Sevilla"], ["Real Sociedad", "Real Betis"]
    ];
    aankomend.forEach(m => stmtMatches.run(m[0], m[1], null, null, "upcoming"));
    stmtMatches.finalize();

    // Log succesbericht in console
    console.log("Database succesvol opgebouwd. Bevat: 4 Users (incl. Admin), 10 Teams, 50 Spelers en 20 Wedstrijden.");
});

// Sluit de database verbinding
db.close();