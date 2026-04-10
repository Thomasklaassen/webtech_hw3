/**
 * Bestandsnaam: script.js
 * Doel: Bevat globale frontend logica, sessie-controle, UI-updates voor ingelogde gebruikers,
 * en het inladen van het La Liga leaderboard.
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
                // Maak een echt User object aan met de ES6 class
                let currentUser = new User(
                    data.user.firstName, 
                    data.user.lastName, 
                    data.user.email, 
                    data.user.role, 
                    data.user.favoriteTeam
                );

                let nav = document.querySelector('.nav');
                let header = document.querySelector('.header');

                // Verwijder de standaard "Login" link
                let loginLink = document.querySelector('a[href="login.html"]');
                if (loginLink) loginLink.remove();

                // Voeg Profile en Logout knoppen toe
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

                // Voeg Admin link toe als de rol 'admin' is
                if (currentUser.role === 'admin') {
                    let adminLink = document.createElement('a');
                    adminLink.className = 'nav__link';
                    adminLink.href = 'admin.html';
                    adminLink.textContent = 'Admin Paneel';
                    adminLink.style.color = 'red'; 
                    nav.appendChild(adminLink);
                }

                // Plaats de welkomsttekst rechtsboven in de header
                let welcomeBox = document.createElement('div');
                welcomeBox.style.position = 'absolute'; 
                welcomeBox.style.right = '20px'; 
                
                let welcomeMsg = document.createElement('span');
                welcomeMsg.textContent = `Welcome, ${currentUser.firstName} ${currentUser.lastName}!`;
                welcomeMsg.style.fontWeight = 'bold';
                welcomeMsg.style.color = '#EFC460'; 

                welcomeBox.appendChild(welcomeMsg);
                header.appendChild(welcomeBox);

                // Highlight het favoriete team van de ingelogde gebruiker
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
    
    // Check of we daadwerkelijk op de pagina met het leaderboard zijn
    if (leaderboardBody) {
        fetch('/api/leaderboard')
            .then(response => response.json()) 
            .then(data => {
                leaderboardBody.innerHTML = '';

                // Loop door elk team en maak een HTML-rij aan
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
                
                // Roep highlighting nogmaals aan voor het geval de tabel later inlaadde dan de login check
                if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
                    highlightTeam(window.userFavoriteTeam);
                }
            })
            .catch(error => console.error("Fout bij ophalen leaderboard:", error));
    }
}