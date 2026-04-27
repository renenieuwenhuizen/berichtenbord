# Installatiehandleiding: Berichtenbord Narrowcasting

Deze handleiding begeleidt je bij het instellen van de cloud-server en de Raspberry Pi Zero voor de Berichtenbord informatie-monitor.

---

## Deel 1: Cloud Server Setup (Ubuntu 24.04 ARM64)

Dit deel beschrijft hoe je een productie-omgeving opzet die veilig, stabiel en altijd beschikbaar is.

### 1. Systeem Voorbereiding & Beveiliging
Het is raadzaam om niet als `root` te werken. We maken een specifieke gebruiker aan en beveiligen de server met een firewall.

#### A. Nieuwe Gebruiker aanmaken
```bash
cr
```

#### B. Firewall (UFW) configureren
Zorg dat alleen de nodige poorten openstaan:
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
sudo ufw status
```

---

### 2. Node.js Installatie (via NVM)
Het gebruik van **NVM (Node Version Manager)** is ideaal omdat je hiermee eenvoudig tussen Node-versies kunt schakelen zonder root-rechten voor de runtime zelf.

```bash
# Systeem updaten
sudo apt update && sudo apt upgrade -y

# Download en installeer NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.4/install.sh | bash

# Laad NVM in de huidige sessie (zonder uit te loggen)
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Installeer de gewenste Node.js versie (bijv. v22 LTS of v24)
nvm install 24
nvm use 24

# Controleer installatie
node -v
npm -v
```

---

### 3. Project Deployment (Opties: PM2 of systemd)
Om te zorgen dat de applicatie altijd draait, ook na een herstart van de server, gebruiken we een proces-manager. Je kunt kiezen tussen **PM2** (eenvoudig via Node) of **systemd** (native Linux service).


#### A. Project ophalen en bouwen
```bash
git clone https://github.com/renenieuwenhuizen/berichtenbord.git
cd berichtenbord
npm install

# Configureer de beveiliging
cp .env.example .env
nano .env  # Pas de wachtwoorden aan!

npm run build
```

#### Beveiliging & Rollen (.env)
Het systeem gebruikt `dotenv` voor de configuratie. Zorg dat de volgende variabelen in je `.env` bestand staan:
- `ADMIN_USER` / `ADMIN_PASS`: Volledige toegang.
- `KEUKEN_USER` / `KEUKEN_PASS`: Alleen toegang tot menu's.
- `ACTIVITEITEN_USER` / `ACTIVITEITEN_PASS`: Toegang tot programma en slides.

*(Zie `.env.example` voor een sjabloon).*

#### B: systemd (Aanbevolen voor productie)
Systemd is de standaard manier om services te beheren op Linux.

1.  **Maak het service-bestand aan**:
    Gebruik het sjabloon `berichtenbord.service.template` uit de repository:
    ```bash
    sudo cp berichtenbord.service.template /etc/systemd/system/berichtenbord.service
    ```

2.  **Pas het pad aan**:
    Zorg dat de `User`, `WorkingDirectory` en `ExecStart` in `/etc/systemd/system/berichtenbord.service` correct zijn. Vooral het pad naar `node` kan verschillen als je NVM gebruikt.
    ```bash
    sudo nano /etc/systemd/system/berichtenbord.service
    ```

3.  **Activeer de service**:
    ```bash
    sudo systemctl daemon-reload
    sudo systemctl enable berichtenbord
    sudo systemctl start berichtenbord
    ```

4.  **Beheer**:
    *   Status bekijken: `sudo systemctl status berichtenbord`
    *   Logs inzien: `journalctl -u berichtenbord -f`

---


### 4. Nginx Reverse Proxy Setup
Nginx ontvangt het verkeer van het internet en stuurt dit door naar de Node.js app. Dit is veiliger en sneller.

#### A. Nginx Installeren
```bash
sudo apt install -y nginx
```

#### B. Site Configuratie
Maak de configuratie aan:
```bash
sudo nano /etc/nginx/sites-available/berichtenbord
```
Plak de volgende inhoud:
```nginx
server {
    listen 80;
    server_name berichtenbord.nl;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Activeer de site:
```bash
sudo ln -s /etc/nginx/sites-available/berichtenbord /etc/nginx/sites-enabled/
sudo nginx -t  # Controleer op fouten
sudo systemctl restart nginx
```

---

### 5. SSL Certificaat (Let's Encrypt via Pip/Venv - Zonder Snap)
Als je geen Snap wilt gebruiken, is de aanbevolen methode om Certbot te installeren in een eigen Python Virtual Environment.

#### A. Benodigdheden installeren
```bash
sudo apt update
sudo apt install -y python3 python3-venv libaugeas0
```

#### B. Certbot Installeren in een Virtual Environment
```bash
# Maak een map aan en stel de venv in
sudo python3 -m venv /opt/certbot/
sudo /opt/certbot/bin/pip install --upgrade pip

# Installeer Certbot en de Nginx plugin
sudo /opt/certbot/bin/pip install certbot certbot-nginx

# Maak een symlink zodat je het 'certbot' commando overal kunt gebruiken
sudo ln -s /opt/certbot/bin/certbot /usr/bin/certbot
```

#### C. Certificaat aanvragen
Certbot zal je Nginx-configuratie automatisch aanpassen:
```bash
sudo certbot --nginx -d berichtenbord.nl
```
- Vul je e-mailadres in voor updates.
- Kies om al het verkeer automatisch naar HTTPS (port 443) door te sturen.

#### D. Automatische verlenging instellen
Omdat we Pip gebruiken, moeten we zelf een "cronjob" of "timer" aanmaken om te zorgen dat het certificaat elke 3 maanden vernieuwd wordt:
```bash
echo "0 0,12 * * * root /usr/bin/certbot renew -q" | sudo tee -a /etc/crontab > /dev/null
```
Controleer of de verlenging werkt (dry-run):
```bash
sudo certbot renew --dry-run
```

---

## Deel 2: Raspberry Pi Zero Setup

We gebruiken een "Lite" installatie om de Pi Zero zo snel mogelijk te houden.

### 1. OS Installatie
- Gebruik de **Raspberry Pi Imager**.
- Kies **Raspberry Pi OS Lite (32-bit)**.
- Configureer WiFi en SSH via de instellingen in de Imager.

### 2. Benodigde Software installeren
Log in via SSH en voer de volgende commando's uit:
```bash
sudo apt update
sudo apt install -y --no-install-recommends xserver-xorg x11-xserver-utils xinit openbox chromium-browser

# Tip: Als Chromium niet start of foutmeldingen geeft over 'shared libraries', 
# installeer dan de volgende extra afhankelijkheden:
# sudo apt install -y libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libmesa-glapi-0 libgbm1
```

### 3. Kiosk Script maken
Maak een script dat de browser opstart. Maak een bestand aan: `/home/pi/kiosk.sh`
```bash
#!/bin/bash
# Scherm instellingen (geen screensaver)
xset s with off
xset s noblank
xset -dpms

# Start Chromium in Kiosk mode
sed -i 's/"exited_cleanly":false/"exited_cleanly":true/' ~/.config/chromium/Default/Preferences
sed -i 's/"exit_type":"Crashed"/"exit_type":"Normal"/' ~/.config/chromium/Default/Preferences

/usr/bin/chromium-browser --noerrdialogs --disable-infobars --kiosk --incognito https://berichtenbord.nl
```
Maak het script uitvoerbaar: `chmod +x /home/pi/kiosk.sh`

### 4. Automatisch Opstarten
Zorg dat de Pi direct in de interface start bij het aanzetten.
Bewerk het bestand `.bash_profile` (of maak het aan):
```bash
if [ -z "$DISPLAY" ] && [ "$XDG_VTNR" -eq 1 ]; then
  exec startx /home/pi/kiosk.sh
fi
```

### 5. Scherm rotatie (optioneel)
Als de monitor verticaal hangt, voeg dit toe aan `/boot/config.txt`:
`display_rotate=1` (voor 90 graden)

---

### 4. Multi-Location Setup (Meerdere locaties)
Het systeem ondersteunt het draaien van meerdere Berichtenborden vanaf één server-instantie op elk willekeurig domein.

#### A. Toegang via URL
Je wisselt tussen locaties door de `location` parameter in de URL te gebruiken:
- Bezoeker: `https://berichtenbord.nl/?location=locatienaam`
- Beheer: `https://berichtenbord.nl/admin.html?location=locatienaam`

*Let op: Vervang `berichtenbord.nl` door de URL van jouw server.*

#### B. Mapstructuur
De data voor elke locatie wordt opgeslagen in:
`public/data/locations/[locatienaam]/`

#### C. Locatie-specifieke Wachtwoorden (auth.json)
Maak een bestand aan op:
`public/data/locations/[locatienaam]/auth.json`

Inhoud van `auth.json`:
```json
{
  "ADMIN_USER": "admin_gebruikersnaam",
  "ADMIN_PASS": "wachtwoord123",
  "KEUKEN_USER": "keuken_gebruikersnaam",
  "KEUKEN_PASS": "wachtwoord456",
  "ACTIVITEITEN_USER": "activiteiten_gebruikersnaam",
  "ACTIVITEITEN_PASS": "wachtwoord789"
}
```
*Als dit bestand ontbreekt voor een locatie, worden de globale wachtwoorden uit de `.env` gebruikt.*

---

## Deel 3: Onderhoud & Troubleshooting

### Geen verbinding?
De monitor toont automatisch een indicator ("Offline") en schakelt over naar de laatst bekende data uit de lokale cache. Zodra de verbinding hersteld is, ververst de data automatisch.

### Pi op afstand herstarten
Als je SSH toegang hebt, kun je de Pi herstarten met:
`sudo reboot`

### Slides aanpassen
Ga op een willekeurige computer naar `https://berichtenbord.nl/admin.html?location=locatienaam` om de slides en het programma bij te werken. De Pi zal de wijzigingen automatisch oppikken bij de volgende ronde in de carrousel.
