import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { XMLParser } from 'fast-xml-parser';
import https from 'https';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Basic Auth Configuration (Global Defaults)
const GLOBAL_USERS = {};
if (process.env.ADMIN_USER) GLOBAL_USERS[process.env.ADMIN_USER] = { pass: process.env.ADMIN_PASS, role: 'admin' };
if (process.env.KEUKEN_USER) GLOBAL_USERS[process.env.KEUKEN_USER] = { pass: process.env.KEUKEN_PASS, role: 'keuken' };
if (process.env.ACTIVITEITEN_USER) GLOBAL_USERS[process.env.ACTIVITEITEN_USER] = { pass: process.env.ACTIVITEITEN_PASS, role: 'activiteiten' };

/**
 * Get the path to a data file, checking for location-specific versions first.
 */
const getLocationDataPath = (location, filename, ensureDir = false) => {
    const isProd = fs.existsSync(path.resolve(__dirname, '../dist'));
    const baseDir = isProd ? path.resolve(__dirname, '../dist') : path.resolve(__dirname, '../public');
    
    // Default location if none specified
    const loc = location || 'default';
    
    // Location-specific path
    const locationDir = path.join(baseDir, 'data/locations', loc);
    const locationPath = path.join(locationDir, filename);
    
    if (ensureDir && !fs.existsSync(locationDir)) {
        fs.mkdirSync(locationDir, { recursive: true });
    }

    if (fs.existsSync(locationPath)) {
        return locationPath;
    }
    
    // If it's for saving (ensureDir=true), we want to return the location path even if it doesn't exist yet
    if (ensureDir) return locationPath;

    // Fallback to global file
    return path.join(baseDir, 'data', filename);
};

/**
 * Load users for a specific location, falling back to global defaults.
 */
const getLocationUsers = (location) => {
    const users = { ...GLOBAL_USERS };
    if (!location) return users;

    const authPath = getLocationDataPath(location, 'auth.json');
    
    // Check if the authPath actually belongs to this location (and isn't the fallback)
    if (fs.existsSync(authPath) && authPath.includes(location)) {
        try {
            const locationAuth = JSON.parse(fs.readFileSync(authPath, 'utf8'));
            // Merge or override with location-specific users
            if (locationAuth.ADMIN_USER) users[locationAuth.ADMIN_USER] = { pass: locationAuth.ADMIN_PASS, role: 'admin' };
            if (locationAuth.KEUKEN_USER) users[locationAuth.KEUKEN_USER] = { pass: locationAuth.KEUKEN_PASS, role: 'keuken' };
            if (locationAuth.ACTIVITEITEN_USER) users[locationAuth.ACTIVITEITEN_USER] = { pass: locationAuth.ACTIVITEITEN_PASS, role: 'activiteiten' };
        } catch (e) {
            console.error(`[Server] Error parsing auth.json for location ${location}:`, e);
        }
    }
    return users;
};

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Berichtenbord Admin"');
        return res.status(401).send('Authentication required');
    }

    try {
        const auth = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
        const user = auth[0];
        const pass = auth[1];

        const location = req.query.location;
        const locationUsers = getLocationUsers(location);

        if (locationUsers[user] && locationUsers[user].pass === pass) {
            req.user = { name: user, role: locationUsers[user].role };
            next();
        } else {
            res.setHeader('WWW-Authenticate', 'Basic realm="Berichtenbord Admin"');
            return res.status(401).send('Invalid credentials');
        }
    } catch (e) {
        return res.status(400).send('Invalid auth header');
    }
};

// API: Get Current User/Role
app.get('/api/me', authMiddleware, (req, res) => {
    res.json(req.user);
});

// API: Get Slides (Location-Aware)
app.get('/api/slides', (req, res) => {
    const location = req.query.location;
    const filePath = getLocationDataPath(location, 'slides.json');
    console.log(`[Server] Fetching slides for location: ${location || 'default'} from ${filePath}`);
    
    try {
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'Slides file not found' });
        }
        const data = fs.readFileSync(filePath, 'utf8');
        res.json(JSON.parse(data));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Save Slides (with RBAC and Location-Aware)
app.post('/api/save-slides', authMiddleware, (req, res) => {
    const { role } = req.user;
    const location = req.query.location || 'default';
    console.log(`[Server] Save request for location: ${location} from role: ${role}`);
    
    try {
        // Get path, ensuring the location directory exists for saving
        const filePath = getLocationDataPath(location, 'slides.json', true);
            
        // Load current data for partial update (fallback to empty if totally new location)
        let currentData = { settings: {}, menus: [], programs: [], slides: [] };
        if (fs.existsSync(filePath)) {
            currentData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        } else {
            // If location file doesn't exist yet, try to clone from global as starting point
            const globalPath = path.join(__dirname, '../public/data/slides.json');
            if (fs.existsSync(globalPath)) {
                currentData = JSON.parse(fs.readFileSync(globalPath, 'utf8'));
            }
        }

        const newData = req.body;

        // Apply RBAC Logic
        if (role === 'admin') {
            // Admin can overwrite everything
            fs.writeFileSync(filePath, JSON.stringify(newData, null, 2));
        } else if (role === 'keuken') {
            // Kitchen can only update menus
            currentData.menus = newData.menus;
            fs.writeFileSync(filePath, JSON.stringify(currentData, null, 2));
        } else if (role === 'activiteiten') {
            // Activities can update programs and slides
            currentData.programs = newData.programs;
            currentData.slides = newData.slides;
            fs.writeFileSync(filePath, JSON.stringify(currentData, null, 2));
        } else {
            return res.status(403).json({ error: 'Onvoldoende rechten' });
        }

        res.json({ success: true });
        console.log(`[Server] Saved successfully to ${filePath} by ${req.user.name}`);
    } catch (error) {
        console.error('[Server] Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// API: Get News (NOS RSS)
app.get('/api/news', (req, res) => {
    console.log('[Server] Fetching news from NOS...');
    https.get('https://feeds.nos.nl/nosnieuwsalgemeen', (nosRes) => {
        let data = '';
        nosRes.on('data', (chunk) => data += chunk);
        nosRes.on('end', () => {
            try {
                const parser = new XMLParser();
                const jsonObj = parser.parse(data);
                const items = jsonObj.rss.channel.item.slice(0, 5).map(item => ({
                    title: item.title,
                    description: item.description.replace(/<[^>]*>?/gm, '').split('.')[0] + '.', 
                    link: item.link,
                    pubDate: item.pubDate
                }));
                res.json(items);
                console.log('[Server] News fetched successfully');
            } catch (err) {
                console.error('[Server] Parse error:', err);
                res.status(500).json({ error: 'Fout bij verwerken nieuws' });
            }
        });
    }).on('error', (err) => {
        console.error('[Server] News fetch error:', err);
        res.status(500).json({ error: 'Nieuwsfeed niet bereikbaar' });
    });
});

// Serve frontend in production
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
    console.log('[Server] Production mode: Serving static files from dist/');
    
    // Protect admin.html specifically
    app.get('/admin.html', authMiddleware, (req, res) => {
        res.sendFile(path.join(distPath, 'admin.html'));
    });

    app.use(express.static(distPath));
    
    // SPA fallback
    app.get('/*path', (req, res, next) => {
        if (req.url.startsWith('/api')) return next();
        res.sendFile(path.join(distPath, 'index.html'));
    });
} else {
    console.log('[Server] Development mode: No dist/ folder found.');
}

app.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
});
