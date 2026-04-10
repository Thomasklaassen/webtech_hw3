/**
 * Bestandsnaam: results.js
 * Doel: Haalt wedstrijden op en splitst ze in "10 laatste" en "10 aankomende", 
 * inclusief een admin interface om scores direct aan te passen.
 */

document.addEventListener('DOMContentLoaded', function() {
    haalWedstrijdenOp();
});

// Functie om de wedstrijden via de API op te halen
function haalWedstrijdenOp() {
    Promise.all([
        fetch('/api/user').then(res => res.json()),
        fetch(`/api/matches`).then(res => res.json())
    ])
    .then(([userData, matches]) => {
        const isAdmin = userData.loggedIn && userData.user.role === 'admin';
        
        // Splits de wedstrijden in twee losse lijsten
        const playedMatches = matches.filter(m => m.status === 'played').slice(0, 10);
        const upcomingMatches = matches.filter(m => m.status === 'upcoming').slice(0, 10);

        // Teken beide tabellen
        renderTable('playedContainer', playedMatches, isAdmin);
        renderTable('upcomingContainer', upcomingMatches, isAdmin);
        
        // Als je highlight functie bestaat, roep die aan
        if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
            highlightTeam(window.userFavoriteTeam);
        }
    })
    .catch(err => console.error("Fout bij laden wedstrijden:", err));
}

// Functie om een tabel te genereren voor een specifieke lijst met wedstrijden
function renderTable(containerId, matchArray, isAdmin) {
    const container = document.getElementById(containerId);
    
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
                    ${isAdmin ? '<th style="padding: 10px;">Admin Actie</th>' : ''}
                </tr>
            </thead>
            <tbody>
    `;

    // Loop door de wedstrijden en voeg rijen toe
    matchArray.forEach(match => {
        if (isAdmin) {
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
    container.innerHTML = tableHTML;
}