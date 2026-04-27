// News Service for Berichtenbord - Fetches from local backend

/**
 * Fetch latest news items from the local API
 */
export async function getNewsData() {
    try {
        const response = await fetch('/api/news');
        if (!response.ok) throw new Error('Nieuws niet beschikbaar');
        
        const data = await response.json();
        
        // Cache data
        localStorage.setItem('berichtenbord_news', JSON.stringify(data));
        localStorage.setItem('berichtenbord_news_sync', new Date().toISOString());
        
        return data;
    } catch (error) {
        console.warn('News fetch error, using cache:', error);
        const cached = localStorage.getItem('berichtenbord_news');
        return cached ? JSON.parse(cached) : null;
    }
}
