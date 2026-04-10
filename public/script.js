/**
 * Bestandsnaam: script.js
 * Doel: Bevat globale frontend logica (ES6 classes), sessie-controle, 
 * UI-updates voor ingelogde gebruikers, en het leaderboard.
 */

// ES6 Class voor de Gebruiker
class User {
    constructor(firstName, lastName, email, role, favoriteTeam) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.role = role;
        this.favoriteTeam = favoriteTeam;
    }
}

// ES6 Class voor een Team
class Team {
    constructor(id, name, city, country) {
        this.id = id;
        this.name = name;
        this.city = city;
        this.country = country;
    }
}

// Basis ES6 class voor een Persoon
class Person {
    #id; #firstName; #lastName; #born; #age;
    
    constructor(id, firstName, lastName, born, age) {
        this.id = id;
        this.firstName = firstName;
        this.lastName = lastName;
        this.born = born;
        this.age = age;
    }
    
    get id() { return this.#id; }
    get firstName() { return this.#firstName; }
    get lastName() { return this.#lastName; }
    get born() { return this.#born; }
    get age() { return this.#age; }

    set id(v) { this.#id = v; }
    set firstName(v) { if (v !== "") this.#firstName = v; }
    set lastName(v) { if (v !== "") this.#lastName = v; }
    set age(v) { if (v !== "") this.#age = v; }
    set born(v) { this.#born = new Date(v); }

    getFullName() {
        return `${this.firstName} ${this.lastName}`;
    }
}

// Uitgebreide ES6 class voor een Speler
class Player extends Person {
    #team; #role; #number; #photo;
    
    constructor(id, firstName, lastName, born, age, team, role, number, photo) {
        super(id, firstName, lastName, born, age); 
        this.team = team;
        this.role = role;
        this.number = number;
        this.photo = photo;
    }
    
    get team() { return this.#team; }
    get role() { return this.#role; }
    get number() { return this.#number; }
    get photo() { return this.#photo; }

    set team(v) { if (v !== "") this.#team = v; }
    set role(v) { if (v !== "") this.#role = v; }
    set photo(v) { if (v !== "") this.#photo = v; }
    set number(v) { if (v > 0) this.#number = v; }
}

// Start alle functies zodra de HTML volledig is geladen
document.addEventListener('DOMContentLoaded', function() {
    maakEventPropagationAan();
    checkLoginStatus(); 
    loadLeaderboard();
});

// Controleert via de API of de bezoeker is ingelogd en past de navigatie aan
function checkLoginStatus() {
    fetch('/api/user')
        .then(response => response.json())
        .then(data => {
            if (data.loggedIn) {
                let currentUser = new User(data.user.firstName, data.user.lastName, data.user.email, data.user.role, data.user.favoriteTeam);

                let nav = document.querySelector('.nav');
                let header = document.querySelector('.header');

                let loginLink = document.querySelector('a[href="login.html"]');
                if (loginLink) loginLink.remove();

                let profileLink = document.createElement('a');
                profileLink.className = 'nav__link';
                profileLink.href = 'profile.html';
                profileLink.textContent = 'Profile';

                let logoutLink = document.createElement('a');
                logoutLink.className = 'nav__link';
                logoutLink.href = '/api/logout';
                logoutLink.textContent = 'Logout';

                nav.appendChild(profileLink);
                nav.appendChild(logoutLink);

                if (currentUser.role === 'admin') {
                    let adminLink = document.createElement('a');
                    adminLink.className = 'nav__link';
                    adminLink.href = 'admin.html';
                    adminLink.textContent = 'Admin Paneel';
                    adminLink.style.color = 'red'; 
                    nav.appendChild(adminLink);
                }

                let welcomeBox = document.createElement('div');
                welcomeBox.style.position = 'absolute'; 
                welcomeBox.style.right = '20px'; 
                
                let welcomeMsg = document.createElement('span');
                welcomeMsg.textContent = `Welcome, ${currentUser.firstName} ${currentUser.lastName}!`;
                welcomeMsg.style.fontWeight = 'bold';
                welcomeMsg.style.color = '#EFC460'; 

                welcomeBox.appendChild(welcomeMsg);
                header.appendChild(welcomeBox);

                window.userFavoriteTeam = currentUser.favoriteTeam;
                if (typeof highlightTeam === 'function') {
                    highlightTeam(window.userFavoriteTeam);
                }
            }
        })
        .catch(error => console.error("Fout bij het checken van login:", error));
}

// Markeert het favoriete team van de gebruiker met een opvallende kleur
function highlightTeam(teamName) {
    if (!teamName) return;

    let elements = document.querySelectorAll('td, span, a');
    
    elements.forEach(el => {
        if (el.textContent.trim() === teamName) {
            el.style.backgroundColor = '#EFC460'; 
            el.style.color = '#003366'; 
            el.style.fontWeight = 'bold';
            el.style.padding = '2px 5px';
            el.style.borderRadius = '4px';
        }
    });
}

// Voorkomt ongewenst klik-gedrag in de footer
function maakEventPropagationAan() {
    let footer = document.getElementById('mainFooter');
    let container = document.getElementById('footerContainer');
    if (!footer || !container) return;

    container.addEventListener('click', function(event) {
        event.stopPropagation(); 
    });
}

// Haalt het actuele klassement op via de API en bouwt de tabel op
function loadLeaderboard() {
    const leaderboardBody = document.getElementById('leaderboard-body');
    
    if (leaderboardBody) {
        fetch('/api/leaderboard')
            .then(response => response.json()) 
            .then(data => {
                leaderboardBody.innerHTML = '';

                data.forEach(team => {
                    const tr = document.createElement('tr');
                    
                    tr.innerHTML = `
                        <td>${team.rank}</td>
                        <td style="text-align: left; font-weight: bold;">
                            <a href="team.html?name=${team.team}" style="color: inherit; text-decoration: none;">
                                ${team.team}
                            </a>
                        </td>
                        <td>${team.played}</td>
                        <td>${team.won}</td>
                        <td>${team.drawn}</td>
                        <td>${team.lost}</td>
                        <td>${team.gf}</td>
                        <td>${team.ga}</td>
                        <td>${team.gd}</td>
                        <td style="font-weight: bold;">${team.points}</td>
                    `;
                    
                    leaderboardBody.appendChild(tr);
                });
                
                if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
                    highlightTeam(window.userFavoriteTeam);
                }
            })
            .catch(error => console.error("Fout bij ophalen leaderboard:", error));
    }
}