/**
 * Bestandsnaam: players.js
 * Doel: Bevat ES6 classes voor spelers, haalt data op uit de database 
 * en rendert de spelerskaarten op het scherm (inclusief admin acties).
 */

// Basis class voor een persoon
class Person {
    #firstName; #lastName; #born; #age;
    
    constructor(firstName, lastName, born, age) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.born = born;
        this.age = age;
    }
    
    get firstName() { return this.#firstName; }
    get lastName() { return this.#lastName; }
    get born() { return this.#born; }
    get age() { return this.#age; }

    set firstName(v) { if (v !== "") this.#firstName = v; }
    set lastName(v) { if (v !== "") this.#lastName = v; }
    set age(v) { if (v !== "") this.#age = v; }
    set born(v) { this.#born = new Date(v); }
}

// Uitgebreide class voor een speler
class Player extends Person {
    #role; #number; #photo;
    
    constructor(firstName, lastName, born, age, role, number, photo) {
        super(firstName, lastName, born, age);
        this.role = role;
        this.number = number;
        this.photo = photo;
    }
    
    get role() { return this.#role; }
    get number() { return this.#number; }
    get photo() { return this.#photo; }

    set role(v) { if (v !== "") this.#role = v; }
    set photo(v) { if (v !== "") this.#photo = v; }
    set number(v) { if (v > 0) this.#number = v; }
}

// Start logica zodra de pagina is geladen
document.addEventListener('DOMContentLoaded', function() {
    // Haal gelijktijdig de ingelogde gebruiker en de lijst met spelers op
    Promise.all([
        fetch('/api/user').then(res => res.json()),
        fetch('/api/players').then(res => res.json())
    ])
    .then(([userData, dataArray]) => {
        const isAdmin = userData.loggedIn && userData.user.role === 'admin';

        // Formatteer de database data naar bruikbare objecten
        const formattedData = dataArray.map(pData => {
            return {
                id: pData.id, 
                firstName: pData.firstName,
                lastName: pData.lastName,
                born: "2000-01-01", 
                age: pData.age,
                role: pData.role,
                number: pData.number,
                photo: pData.photo,
            };
        });

        // Teken de spelers op het scherm
        maakSpelersAan(formattedData, isAdmin);
        
        // Highlight het favoriete team indien ingelogd
        if (window.userFavoriteTeam && typeof highlightTeam === 'function') {
            highlightTeam(window.userFavoriteTeam);
        }
    })
    .catch(error => console.error("Fout bij het ophalen van data:", error));
});

// Functie die de spelerskaarten genereert en groepeert per positie
function maakSpelersAan(dataArray, isAdmin) {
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

        // Loop door alle spelers en check of ze bij de huidige positie horen
        dataArray.forEach(pData => {
            if (pData.role === huidigePositie) {
                spelersGevonden = true;
                let speler = new Player(pData.firstName, pData.lastName, pData.born, pData.age, pData.role, pData.number, pData.photo);

                let article = document.createElement('article');
                article.className = 'player-card';

                // Foto toevoegen
                let img = document.createElement('img');
                img.className = 'player-card__image';
                img.src = speler.photo;
                img.alt = `${speler.firstName} ${speler.lastName}`;
                article.appendChild(img);

                // Info div toevoegen
                let infoDiv = document.createElement('div');
                infoDiv.className = 'player-card__info';
                article.appendChild(infoDiv);

                // Naam met link naar profielpagina
                let naam = document.createElement('h2');
                naam.className = 'player-card__name';
                let link = document.createElement('a');
                link.href = `player.html?id=${pData.id}`; 
                link.textContent = `${speler.firstName} ${speler.lastName}`;
                link.style.color = '#00529F'; 
                link.style.textDecoration = 'none'; 
                naam.appendChild(link);
                infoDiv.appendChild(naam);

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
                        if(confirm(`Weet je zeker dat je ${speler.firstName} ${speler.lastName} wilt verwijderen?`)) {
                            fetch('/api/admin/delete-player', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ playerId: pData.id }) 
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