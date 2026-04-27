# Gebruikershandleiding: Berichtenbord Informatiescherm Beheer

Welkom bij de beheeromgeving van het Berichtenbord informatiescherm. Met deze handleiding leer je hoe je de informatie op het grote scherm in het gebouw kunt aanpassen en bijhouden.

---

## 1. Toegang tot het Beheerpaneel

Het beheerpaneel is bereikbaar via je webbrowser op het adres van jouw specifieke domein met de locatieparameter:
**`https://berichtenbord.nl/admin.html?location=locatienaam`**

> [!IMPORTANT]
> Vervang `berichtenbord.nl` in het bovenstaande adres door de werkelijke URL van de server (bijvoorbeeld `beheer.berichtenbord.nl`).

---

## 2. Algemene Werkwijze

Het paneel is verdeeld in drie hoofdonderdelen: **Menu Planner**, **Dagprogramma Planner** en **Overige Slides**.

### Rollen en Toegang
Het systeem maakt gebruik van rollen om te zorgen dat iedereen alleen ziet wat voor hem of haar relevant is:
- **Keuken-team**: Ziet alleen de *Menu Planner*.
- **Activiteiten-team**: Ziet alleen de *Dagprogramma Planner* en *Overige Slides*.
- **Admin**: Ziet en beheert alle onderdelen.

Afhankelijk van je inloggegevens kunnen sommige onderdelen hieronder dus voor jou verborgen zijn.

> [!IMPORTANT]
> **Vergeet niet op te slaan!**
> Wijzigingen die je maakt worden pas zichtbaar op het scherm nadat je op de grote blauwe knop **"Wijzigingen Opslaan"** bovenaan de pagina hebt geklikt.

---

## 3. De Menu Planner 🍴

Hier voer je de maaltijden in voor de bewoners.

1.  **Nieuw menu toevoegen**: Klik op `+ Nieuw Menu Toevoegen`.
2.  **Datum kiezen**: Selecteer de datum waarvoor dit menu geldt.
3.  **Gerechten invullen**: Typ de namen van het voorgerecht, hoofdgerecht en nagerecht in de bijbehorende tekstvakken.
4.  **Preview**: Klik op `Bekijk Preview` om te zien hoe het menu er op het grote scherm uit komt te zien voor die specifieke dag.

---

## 4. De Dagprogramma Planner 📅

Houd de bewoners op de hoogte van alle activiteiten.

1.  **Nieuwe dag toevoegen**: Klik op `+ Nieuwe Dag Toevoegen`.
2.  **Datum kiezen**: Selecteer de datum van de activiteiten.
3.  **Activiteit toevoegen**: Klik binnen een dag op `+ Activiteit toevoegen`.
4.  **Tijd en Naam**: Vul de begintijd (bijv. "10:30") en de naam van de activiteit in.
5.  **Verwijderen**: Gebruik het kleine kruisje (`×`) achter een activiteit om deze te verwijderen.

---

## 5. Overige Slides 🖼️

Hier kun je algemene mededelingen, welkomteksten of afbeeldingen toevoegen.

### Type Slide
Je kunt kiezen uit twee types:
-   **Tekst**: Toont een titel en een groter tekstblok.
-   **Afbeelding**: Toont een afbeelding met een optionele titel en onderschrift.

### Plannen (Scheduling)
Bij elke slide kun je een **Vanaf** en **Tot** datum invullen.
-   De slide wordt pas getoond op de "Vanaf" datum.
-   De slide verdwijnt automatisch na de "Tot" datum.
-   Laat je deze velden leeg? Dan is de slide altijd zichtbaar.

### Afbeeldingen toevoegen
Voor afbeeldingen moet je een URL (internetadres) opgeven bij "Afbeelding URL".
*Tip: Zorg dat afbeeldingen van goede kwaliteit zijn (bijv. 1920x1080 pixels) voor de beste weergave.*

---

## 6. Tips voor een Mooi Scherm

-   **Kort en Krachtig**: Gebruik niet te veel tekst. Mensen lopen langs het scherm en moeten de informatie snel kunnen lezen.
-   **Contrast**: Gebruik heldere titels.
-   **Controle**: Gebruik de `Bekijk Preview` knoppen regelmatig. De monitor op de Raspberry Pi ververst zichzelf automatisch zodra een nieuwe ronde in de carrousel begint.
-   **Ticker (Lopende band)**: De balk onderaan het scherm toont automatisch de activiteiten van de komende 7 dagen. Je hoeft hier niets extra's voor te doen!

---

## 7. Problemen Oplossen

-   **Wijzigingen niet zichtbaar?** Controleer of je op "Wijzigingen Opslaan" hebt geklikt en of de datum van je slide/menu wel overeenkomt met de huidige dag.
-   **Verkeerde datum?** De monitor houdt rekening met de huidige datum. Slides met een einddatum in het verleden worden automatisch verborgen.

---
*Vragen? Neem contact op met de systeembeheerder.*
