import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';
import { XMLParser } from 'fast-xml-parser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const apiPlugin = () => ({
  name: 'api-plugin',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      // Very loose check to start with
      if (req.url.includes('/api/save-slides')) {
        console.log(`[API] Received ${req.method} request for save-slides`);
        
        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });
        req.on('end', () => {
          try {
            const data = JSON.parse(body);
            const filePath = path.resolve(__dirname, 'public/data/slides.json');
            fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true }));
            console.log('[API] Saved successfully');
          } catch (error) {
            console.error('[API] Error:', error);
            res.statusCode = 500;
            res.end(JSON.stringify({ error: error.message }));
          }
        });
        return;
      }

      if (req.url.includes('/api/news')) {
        console.log('[API] Fetching news from NOS...');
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
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(items));
              console.log('[API] News fetched successfully');
            } catch (err) {
              console.error('[API] Parse error:', err);
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Fout bij verwerken nieuws' }));
            }
          });
        }).on('error', (err) => {
          console.error('[API] News fetch error:', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Nieuwsfeed niet bereikbaar' }));
        });
        return;
      }
      next();
    });
  }
});

export default defineConfig({
  plugins: [apiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
