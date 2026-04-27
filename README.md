# Berichtenbord Narrowcasting

Dit project is een modern informatiesysteem (narrowcasting) voor **Berichtenbord**, ontworpen om dynamische informatie te tonen op een groot scherm via een Raspberry Pi. Het systeem combineert een gebruiksvriendelijk beheerpaneel met een visueel aantrekkelijke presentatie van menu's, activiteiten, nieuws en weerberichten.

## 🚀 Kernfuncties

- **Dynamische Carrousel**: Een soepel lopende presentatie van verschillende informatieve slides.
- **Menu Planner**: Beheer en toon de dagelijkse menu's voor de bewoners.
- **Dagprogramma**: Houd iedereen op de hoogte van de geplande activiteiten in Berichtenbord.
- **Real-time Nieuws**: Automatische integratie van de laatste NOS nieuwsfeed.
- **Weersinformatie**: Actuele weersverwachting voor de regio.
- **Beheerpaneel**: Een intuïtieve `/admin.html` pagina om content aan te passen zonder technische kennis.
- **Multi-Location Support**: Ondersteuning voor meerdere locaties op één server via een URL parameter (bijv. `?location=stegemanhof`). Elk heeft zijn eigen data en wachtwoorden.

> [!NOTE]
> In deze documentatie wordt `berichtenbord.nl` gebruikt als placeholder. Vervang dit door de daadwerkelijke URL of het IP-adres waarop jouw Berichtenbord server draait (bijv. `berichtenbord.nl` of `192.168.1.100`).
- **Offline Ondersteuning**: Het scherm blijft functioneren bij tijdelijk internetverlies dankzij lokale caching en Service Workers.
- **Kiosk Modus**: Geoptimaliseerd voor een Raspberry Pi Zero die automatisch opstart in een fullscreen browser.

## 🛠️ Technologie Stack

### Frontend
- **Framework**: [Vite](https://vitejs.dev/) voor een razendsnelle ontwikkelervaring en geoptimaliseerde builds.
- **Talen**: Vanilla JavaScript (ES Modules), HTML5 en moderne CSS3.
- **Design**: Gebruik van het "Outfit" font voor een moderne en leesbare uitstraling.

### Backend
- **Runtime**: Node.js
- **Server**: Express.js
- **Functies**: Serveert de statische bestanden, beheert de slides API en fungeert als proxy voor de nieuwsfeed (CORS handling).

### Hardware
- **Display**: Raspberry Pi Zero (W) in Kiosk modus.
- **OS**: Raspberry Pi OS Lite met een minimale grafische laag (Openbox/X11).

## 🏗️ Architectuur

1. **De Cloud Server**: Draait de Node.js applicatie die de administratieve wijzigingen opslaat in `slides.json` en de frontend serveert.
2. **De Raspberry Pi**: Maakt verbinding met de server via een browser in kiosk-modus.
3. **Synchronisatie**: Wijzigingen in de admin-omgeving worden direct opgeslagen. Het display ververst zijn data automatisch bij elke ronde van de carrousel.

## 📦 Installatie & Documentatie

Voor gedetailleerde informatie over het systeem en het beheer, raadpleeg de volgende documenten:

- 📖 **[Gebruikershandleiding](file:///home/rnh/projects/berichtenbord/GEBRUIKERSHANDLEIDING.md)**: Voor beheerders die de content (menu's, slides, programma) willen aanpassen.
- 🛠️ **[Installatiehandleiding](file:///home/rnh/projects/berichtenbord/INSTALLATIEHANDLEIDING.md)**: Voor systeembeheerders die de server of Raspberry Pi willen inrichten.

## 💻 Ontwikkeling

Om lokaal aan het project te werken:

1. Installeer afhankelijkheden:
   ```bash
   npm install
   ```
2. Start de ontwikkelserver (Vite):
   ```bash
   npm run dev
   ```
3. Start de backend server voor API functionaliteit:
   ```bash
   npm start
   ```

---
*Ontwikkeld voor Berichtenbord.*
