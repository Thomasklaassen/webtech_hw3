/**
 * Bestandsnaam: players.js
 * Doel: Haalt data op uit de database en rendert de spelerskaarten 
 * op het scherm (inclusief admin acties).
 */

// Start logica zodra de pagina is geladen
document.addEventListener('DOMContentLoaded', function() {
    // Haal gelijktijdig de ingelogde gebruiker en de lijst met spelers op
    Promise.all([
        fetch('/api/user').then(res => res.json()),
        fetch('/api/players').then(res => res.json())
    ])
    .then(([userData, dataArray]) => {
        const isAdmin = userData.loggedIn && userData.user.role === 'admin';

        const spelersObjecten = dataArray.map(pData => {
            return new Player(
                pData.id, 
                pData.firstName, 
                pData.lastName, 
                "2000-01-01", 
                pData.age, 
                pData.team, 
                pData.role, 
                pData.number, 
                pData.photo
            );
        });

        // Teken de spelers op het scherm door de lijst met objecten door te geven
        maakSpelersAan(spelersObjecten, isAdmin);
        
        // Highlight het favoriete team indien ingelogd
        if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
            highlightTeam(window.userFavoriteTeam);
        }
    })
    .catch(error => console.error("Fout bij het ophalen van data:", error));
});

// Functie die de spelerskaarten genereert en groepeert per positie
function maakSpelersAan(spelersArray, isAdmin) {
    const container = document.getElementById('playersContainer');
    container.classList.remove('hidden');
    container.innerHTML = ''; // Maak container leeg

    const posities = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];

    // Loop door elke positie (Keepers, Verdedigers, etc.)
    posities.forEach(huidigePositie => {
        let spelersGevonden = false;
        
        let sectie = document.createElement('section');
        sectie.className = 'card';

        let titel = document.createElement('h2');
        titel.className = 'section-title';
        titel.textContent = huidigePositie + 's';
        sectie.appendChild(titel);

        let grid = document.createElement('div');
        grid.className = 'player-grid';
        sectie.appendChild(grid);

        // Loop door alle Player objecten en check of ze bij de huidige positie horen
        spelersArray.forEach(speler => {
            if (speler.role === huidigePositie) {
                spelersGevonden = true;

                let article = document.createElement('article');
                article.className = 'player-card';

                // Foto toevoegen
                let img = document.createElement('img');
                img.className = 'player-card__image';
                img.src = speler.photo;
                img.alt = speler.getFullName();
                article.appendChild(img);

                // Info div toevoegen
                let infoDiv = document.createElement('div');
                infoDiv.className = 'player-card__info';
                article.appendChild(infoDiv);

                // Naam met link naar profielpagina
                let naam = document.createElement('h2');
                naam.className = 'player-card__name';
                let link = document.createElement('a');
                link.href = `player.html?id=${speler.id}`; 
                link.textContent = speler.getFullName();
                link.style.color = '#00529F'; 
                link.style.textDecoration = 'none'; 
                naam.appendChild(link);
                infoDiv.appendChild(naam);

                // Teamnaam toevoegen
                let teamText = document.createElement('p');
                teamText.style.fontWeight = "bold";
                teamText.style.marginBottom = "5px";
                teamText.textContent = speler.team;
                infoDiv.appendChild(teamText);

                // Positie en rugnummer
                let positieText = document.createElement('p');
                positieText.className = 'player-card__position';
                positieText.textContent = `${speler.role} | Number: ${speler.number}`;
                infoDiv.appendChild(positieText);

                // Leeftijd
                let ageText = document.createElement('p');
                ageText.textContent = `Age: ${speler.age}`;
                ageText.style.fontSize = "0.9rem";
                ageText.style.color = "#666666";
                infoDiv.appendChild(ageText);

                // Admin-only verwijder knop
                if (isAdmin) {
                    let deleteBtn = document.createElement('button');
                    deleteBtn.textContent = "Verwijder Speler";
                    deleteBtn.className = "button";
                    deleteBtn.style.backgroundColor = "red";
                    deleteBtn.style.marginTop = "10px";
                    deleteBtn.style.width = "100%";
                    
                    deleteBtn.addEventListener('click', function() {
                        if(confirm(`Weet je zeker dat je ${speler.getFullName()} wilt verwijderen?`)) {
                            fetch('/api/admin/delete-player', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ playerId: speler.id }) 
                            }).then(() => {
                                article.remove(); 
                            });
                        }
                    });
                    infoDiv.appendChild(deleteBtn);
                }
                
                grid.appendChild(article);
            }
        });

        // Voeg de sectie alleen toe als er spelers in zitten
        if (spelersGevonden) {
            container.appendChild(sectie);
        }
    });
}