/**
 * Bestandsnaam: results.js
 * Doel: Haalt wedstrijden op en splitst ze in gespeeld/aankomend.
 * Bevat logica voor 'Load More' (pagination) en een admin interface.
 */

// Globale variabelen om de data en de limieten (10 stuks) op te slaan
let allPlayedMatches = [];
let allUpcomingMatches = [];
let playedLimit = 10;
let upcomingLimit = 10;
let isAdminGlobal = false;

document.addEventListener('DOMContentLoaded', function() {
    haalWedstrijdenOp();
});

// Functie om alle wedstrijden via de API op te halen
function haalWedstrijdenOp() {
    Promise.all([
        fetch('/api/user').then(res => res.json()),
        fetch(`/api/matches`).then(res => res.json())
    ])
    .then(([userData, matches]) => {
        isAdminGlobal = userData.loggedIn && userData.user.role === 'admin';
        
        // Bewaar alle wedstrijden netjes in de globale variabelen
        allPlayedMatches = matches.filter(m => m.status === 'played');
        allUpcomingMatches = matches.filter(m => m.status === 'upcoming');

        // Teken beide tabellen (beginnend bij de eerste 10)
        tekenGedeelte('playedContainer', allPlayedMatches, playedLimit, 'played');
        tekenGedeelte('upcomingContainer', allUpcomingMatches, upcomingLimit, 'upcoming');
        
        // Zorg dat het favoriete team opvalt
        if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
            highlightTeam(window.userFavoriteTeam);
        }
    })
    .catch(err => console.error("Fout bij laden wedstrijden:", err));
}

// Functie om een tabel te tekenen met een specifieke limiet (pagination)
function tekenGedeelte(containerId, matchArray, limit, type) {
    const container = document.getElementById(containerId);
    
    // Knip de array af op de huidige limiet
    const matchesToRender = matchArray.slice(0, limit);
    
    if (matchArray.length === 0) {
        container.innerHTML = "<p>Geen wedstrijden gevonden.</p>";
        return;
    }

    // Bouw de basis van de tabel
    let tableHTML = `
        <table class="results-table" style="width: 100%; text-align: left;">
            <thead>
                <tr style="background-color: #00529F; color: white;">
                    <th style="padding: 10px;">Thuis</th>
                    <th style="padding: 10px;">Score</th>
                    <th style="padding: 10px;">Uit</th>
                    <th style="padding: 10px;">Status</th>
                    ${isAdminGlobal ? '<th style="padding: 10px;">Admin Actie</th>' : ''}
                </tr>
            </thead>
            <tbody>
    `;

    // Loop door de afgeknipte lijst met wedstrijden en voeg rijen toe
    matchesToRender.forEach(match => {
        if (isAdminGlobal) {
            // Beheerders weergave (met invulvelden)
            tableHTML += `
                <tr style="border-bottom: 1px solid #ccc;">
                    <td style="padding: 10px;">
                        <form id="form_${match.id}" action="/api/admin/update-match" method="POST">
                            <input type="hidden" name="matchId" value="${match.id}">
                        </form>
                        ${match.homeTeam}
                    </td>
                    <td style="padding: 10px;">
                        <input form="form_${match.id}" type="number" name="homeScore" value="${match.homeScore !== null ? match.homeScore : ''}" style="width: 40px; text-align: center;"> 
                        - 
                        <input form="form_${match.id}" type="number" name="awayScore" value="${match.awayScore !== null ? match.awayScore : ''}" style="width: 40px; text-align: center;">
                    </td>
                    <td style="padding: 10px;">${match.awayTeam}</td>
                    <td style="padding: 10px;">${match.status}</td>
                    <td style="padding: 10px;">
                        <button form="form_${match.id}" type="submit" class="button" style="padding: 5px 10px; background-color: red; margin-top: 0;">Opslaan</button>
                    </td>
                </tr>
            `;
        } else {
            // Bezoekers weergave (alleen tekst)
            const scoreDisplay = match.status === 'played' ? `${match.homeScore} - ${match.awayScore}` : 'vs';
            tableHTML += `
                <tr style="border-bottom: 1px solid #ccc;">
                    <td style="padding: 10px;">${match.homeTeam}</td>
                    <td style="padding: 10px; font-weight: bold;">${scoreDisplay}</td>
                    <td style="padding: 10px;">${match.awayTeam}</td>
                    <td style="padding: 10px;">
                        <span style="background-color: ${match.status === 'played' ? '#d4edda' : '#fff3cd'}; padding: 3px 8px; border-radius: 12px; font-size: 0.9em;">
                            ${match.status}
                        </span>
                    </td>
                </tr>
            `;
        }
    });

    tableHTML += `</tbody></table>`;

    if (limit < matchArray.length) {
        tableHTML += `
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="laadMeer('${type}')" class="button">Load More</button>
            </div>
        `;
    }

    container.innerHTML = tableHTML;
}

// Functie die wordt aangeroepen door de "Load More" knop
window.laadMeer = function(type) {
    if (type === 'played') {
        playedLimit += 10; // Verhoog de limiet met 10
        tekenGedeelte('playedContainer', allPlayedMatches, playedLimit, 'played');
    } else {
        upcomingLimit += 10; // Verhoog de limiet met 10
        tekenGedeelte('upcomingContainer', allUpcomingMatches, upcomingLimit, 'upcoming');
    }
    
    // Voer de highlight functie opnieuw uit voor de nieuw geladen rijen
    if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
        highlightTeam(window.userFavoriteTeam);
    }
};