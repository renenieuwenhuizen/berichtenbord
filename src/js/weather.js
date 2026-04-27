// Weather Service for Berichtenbord - Uses Open-Meteo API

const LATITUDE = 51.92; // Aalten
const LONGITUDE = 6.58;

/**
 * Mapping of WMO weather codes to readable Dutch text and icons
 */
const WEATHER_CODES = {
    0: { text: 'Helder', icon: '☀️' },
    1: { text: 'Licht bewolkt', icon: '🌤️' },
    2: { text: 'Half bewolkt', icon: '⛅' },
    3: { text: 'Bewolkt', icon: '☁️' },
    45: { text: 'Mist', icon: '🌫️' },
    48: { text: 'Rijpfrost', icon: '🌫️' },
    51: { text: 'Lichte motregen', icon: '🌦️' },
    53: { text: 'Motregen', icon: '🌦️' },
    55: { text: 'Zware motregen', icon: '🌧️' },
    61: { text: 'Lichte regen', icon: '🌦️' },
    63: { text: 'Regen', icon: '🌧️' },
    65: { text: 'Zware regen', icon: '🌧️' },
    71: { text: 'Lichte sneeuwval', icon: '🌨️' },
    73: { text: 'Sneeuwval', icon: '🌨️' },
    75: { text: 'Zware sneeuwval', icon: '❄️' },
    80: { text: 'Lichte buien', icon: '🌦️' },
    81: { text: 'Regenbuien', icon: '🌧️' },
    82: { text: 'Zware buien', icon: '⛈️' },
    95: { text: 'Onweer', icon: '⛈️' }
};

/**
 * Fetch current weather and 5-day forecast
 */
export async function getWeatherData() {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Weerdata niet beschikbaar');
        
        const data = await response.json();
        const processed = processWeatherData(data);

        // Cache data
        localStorage.setItem('berichtenbord_weather', JSON.stringify(processed));
        localStorage.setItem('berichtenbord_weather_sync', new Date().toISOString());

        return processed;
    } catch (error) {
        console.warn('Weather fetch error, using cache:', error);
        const cached = localStorage.getItem('berichtenbord_weather');
        return cached ? JSON.parse(cached) : null;
    }
}

/**
 * Process raw API data into a clean structure
 */
function processWeatherData(data) {
    const current = data.current_weather;
    const daily = data.daily;
    
    // Process 5-day forecast
    const forecast = [];
    for (let i = 1; i <= 5; i++) {
        const date = new Date(daily.time[i]);
        forecast.push({
            day: date.toLocaleDateString('nl-NL', { weekday: 'short' }),
            maxTemp: Math.round(daily.temperature_2m_max[i]),
            minTemp: Math.round(daily.temperature_2m_min[i]),
            ...getWeatherMeta(daily.weathercode[i])
        });
    }

    return {
        current: {
            temp: Math.round(current.temperature),
            ...getWeatherMeta(current.weathercode)
        },
        forecast: forecast
    };
}

function getWeatherMeta(code) {
    return WEATHER_CODES[code] || { text: 'Onbekend', icon: '❓' };
}
