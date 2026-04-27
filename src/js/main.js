// Main Carousel Logic for Berichtenbord - Scheduling Edition
import { getWeatherData } from './weather.js';
import { getNewsData } from './news.js';

let currentSlideIndex = 0;
let allSlidesData = null; // Store full JSON
let activeSlides = [];
let slideInterval = null;

const slidesWrapper = document.getElementById('slides-wrapper');
const clockElement = document.getElementById('clock');
const dateElement = document.getElementById('date');

/**
 * Initialize the application
 */
async function init() {
    updateClock();
    setInterval(updateClock, 1000);

    // Try loading from cache first for immediate display
    const cachedData = localStorage.getItem('berichtenbord_slides');
    if (cachedData) {
        try {
            allSlidesData = JSON.parse(cachedData);
            processSlides();
            renderTicker();
            startCarousel();
        } catch (e) {
            console.error('Failed to parse cached slides:', e);
        }
    }

    await loadData();
    
    // If we didn't have cache, we need to start or restart the carousel
    if (!cachedData) {
        renderTicker(); 
        startCarousel();
    }

    // Add connectivity listeners
    initConnectivityListeners();
}

/**
 * Handle online/offline status
 */
function initConnectivityListeners() {
    const indicator = document.createElement('div');
    indicator.id = 'offline-indicator';
    indicator.innerHTML = 'Offline - Laatste update: ' + (localStorage.getItem('berichtenbord_last_sync') ? new Date(localStorage.getItem('berichtenbord_last_sync')).toLocaleTimeString('nl-NL', {hour: '2-digit', minute:'2-digit'}) : 'onbekend');
    document.body.appendChild(indicator);

    function updateStatus() {
        if (navigator.onLine) {
            indicator.classList.remove('visible');
            loadData(); // Try to refresh when coming back online
        } else {
            indicator.classList.add('visible');
        }
    }

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    
    // Initial check
    if (!navigator.onLine) indicator.classList.add('visible');
}

/**
 * Load and process data based on current date
 */
async function loadData() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const location = urlParams.get('location') || '';
        const response = await fetch(`/api/slides?location=${encodeURIComponent(location)}`);
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const newData = await response.json();
        
        // Update global data and save to cache
        allSlidesData = newData;
        localStorage.setItem('berichtenbord_slides', JSON.stringify(newData));
        localStorage.setItem('berichtenbord_last_sync', new Date().toISOString());
        
        // Update offline indicator timestamp if it exists
        const indicator = document.getElementById('offline-indicator');
        if (indicator) {
            indicator.innerHTML = 'Offline - Laatste update: ' + new Date().toLocaleTimeString('nl-NL', {hour: '2-digit', minute:'2-digit'});
        }

        processSlides();
    } catch (error) {
        console.warn('Failed to fetch slides from network, staying with current/cached data:', error);
        
        // If we don't even have cached data, show error
        if (!allSlidesData) {
            slidesWrapper.innerHTML = `<div class="slide active"><div class="slide-text"><h2>Fout bij laden van gegevens</h2><p>Controleer de internetverbinding.</p></div></div>`;
        }
    }
}

/**
 * Filter slides and menus for the current day
 */
function processSlides() {
    // Check for Time Travel / Preview date in URL
    const urlParams = new URLSearchParams(window.location.search);
    const previewDate = urlParams.get('date');
    
    const today = previewDate || new Date().toISOString().split('T')[0];
    
    // Add preview indicator if needed
    updatePreviewIndicator(previewDate);

    // 1. Find Menu for today
    const menuToday = allSlidesData.menus?.find(m => m.date === today);
    
    // 2. Find Program for today
    const programToday = allSlidesData.programs?.find(p => p.date === today);
    
    // 3. Filter slides by date range
    const filteredSlides = allSlidesData.slides.filter(slide => {
        const start = slide.startDate ? new Date(slide.startDate) : null;
        const end = slide.endDate ? new Date(slide.endDate) : null;
        
        // When in preview mode, we treat the previewDate as 'now'
        const now = new Date(today);
        now.setHours(0,0,0,0);

        if (start && now < start) return false;
        if (end && now > end) return false;
        return true;
    });

    // 4. Assemble active slides
    activeSlides = [];

    // Add Program slide if it exists
    if (programToday) {
        activeSlides.push({
            type: 'program',
            title: 'Programma van Vandaag',
            subtitle: formatDate(today),
            activities: programToday.activities
        });
    }

    // Add Menu slide if it exists, otherwise add a fallback or skip
    if (menuToday) {
        activeSlides.push({
            type: 'menu',
            title: 'Menu van de Dag',
            subtitle: formatDate(today),
            data: menuToday
        });
    } else {
        // Fallback or skip
    }

    // Add Weather slide
    activeSlides.push({
        type: 'weather',
        title: 'Het Weer in Aalten',
        subtitle: 'Actuele weersverwachting'
    });

    // Add News slide
    activeSlides.push({
        type: 'news',
        title: 'Laatste Nieuws',
        subtitle: 'NOS Nieuws'
    });

    activeSlides = [...activeSlides, ...filteredSlides];
    
    renderSlides();
}

/**
 * Format date for display (e.g. "Zaterdag 11 April")
 */
function formatDate(dateStr) {
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    return new Date(dateStr).toLocaleDateString('nl-NL', options);
}

/**
 * Update the real-time clock and date
 */
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    clockElement.textContent = `${hours}:${minutes}:${seconds}`;

    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    dateElement.textContent = now.toLocaleDateString('nl-NL', options);
}

/**
 * Show a banner if we are in preview mode
 */
function updatePreviewIndicator(previewDate) {
    let indicator = document.getElementById('preview-indicator');
    if (previewDate) {
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'preview-indicator';
            indicator.style.position = 'fixed';
            indicator.style.top = '16vh';
            indicator.style.right = '2rem';
            indicator.style.background = '#e53e3e';
            indicator.style.color = 'white';
            indicator.style.padding = '0.5rem 1rem';
            indicator.style.borderRadius = '10px';
            indicator.style.zIndex = '1000';
            indicator.style.fontSize = '1rem';
            indicator.style.fontWeight = 'bold';
            indicator.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
            document.body.appendChild(indicator);
        }
        indicator.textContent = `PREVIEW MODUS: ${previewDate}`;
    } else if (indicator) {
        indicator.remove();
    }
}

/**
 * Render all slides into the DOM
 */
function renderSlides() {
    slidesWrapper.innerHTML = '';
    
    activeSlides.forEach((slide, index) => {
        const slideDiv = document.createElement('div');
        slideDiv.className = `slide ${index === 0 ? 'active' : ''}`;
        slidesWrapper.appendChild(slideDiv);

        switch (slide.type) {
            case 'news':
                slideDiv.innerHTML = `<div class="slide-news loading">Nieuws laden...</div>`;
                getNewsData().then(newsData => {
                    if (newsData) {
                        slideDiv.innerHTML = renderNewsSlide(slide, newsData);
                    } else {
                        slideDiv.innerHTML = `<div class="slide-news error">Nieuws niet beschikbaar</div>`;
                    }
                });
                break;
            case 'weather':
                slideDiv.innerHTML = `<div class="slide-weather loading">Laden...</div>`;
                getWeatherData().then(weatherData => {
                    if (weatherData) {
                        slideDiv.innerHTML = renderWeatherSlide(slide, weatherData);
                    } else {
                        slideDiv.innerHTML = `<div class="slide-weather error">Weergegevens niet beschikbaar</div>`;
                    }
                });
                break;
            case 'program':
                slideDiv.innerHTML = renderProgramSlide(slide);
                break;
            case 'menu':
                slideDiv.innerHTML = renderMenuSlide(slide);
                break;
            case 'menu-fallback':
                slideDiv.innerHTML = renderMenuFallback(slide);
                break;
            case 'image':
                slideDiv.innerHTML = renderImageSlide(slide);
                break;
            case 'text':
                slideDiv.innerHTML = renderTextSlide(slide);
                break;
            default:
                slideDiv.innerHTML = `<div>Onbekend slide type</div>`;
        }
    });
}

/**
 * Template for News slide
 */
function renderNewsSlide(slide, data) {
    let newsHtml = '';
    data.forEach(item => {
        newsHtml += `
            <div class="news-item">
                <h3>${item.title}</h3>
                <p>${item.description}</p>
            </div>
        `;
    });

    return `
        <div class="slide-news">
            <div class="news-header">
                <h2>${slide.title}</h2>
                <div class="nos-logo">NOS</div>
            </div>
            <div class="news-list">
                ${newsHtml}
            </div>
        </div>
    `;
}

/**
 * Template for Weather slide
 */
function renderWeatherSlide(slide, data) {
    let forecastHtml = '';
    data.forecast.forEach(f => {
        forecastHtml += `
            <div class="forecast-day">
                <span class="day-name">${f.day}</span>
                <span class="day-icon">${f.icon}</span>
                <span class="day-temp">${f.maxTemp}° / ${f.minTemp}°</span>
            </div>
        `;
    });

    return `
        <div class="slide-weather">
            <div class="weather-current">
                <div class="current-main">
                    <span class="current-icon">${data.current.icon}</span>
                    <div class="current-text">
                        <span class="temp">${data.current.temp}°</span>
                        <span class="desc">${data.current.text}</span>
                    </div>
                </div>
                <h2>${slide.title}</h2>
            </div>
            <div class="weather-forecast">
                ${forecastHtml}
            </div>
        </div>
    `;
}

/**
 * Template for Program slide
 */
function renderProgramSlide(slide) {
    let listHtml = '';
    slide.activities.forEach(act => {
        listHtml += `
            <div class="program-item">
                <span class="time">${act.time}</span>
                <span class="name">${act.name}</span>
            </div>
        `;
    });

    return `
        <div class="slide-program">
            <h2>${slide.title}</h2>
            <h3>${slide.subtitle}</h3>
            <div class="program-list">
                ${listHtml}
            </div>
        </div>
    `;
}

function renderMenuSlide(slide) {
    const { voorgerecht, hoofdgerecht, nagerecht } = slide.data;
    return `
        <div class="slide-menu">
            <h2>${slide.title}</h2>
            <h3>${slide.subtitle}</h3>
            <div class="menu-items">
                <div class="menu-item">
                    <span class="label">Voorgerecht</span>
                    <span class="value">${voorgerecht}</span>
                </div>
                <div class="menu-item">
                    <span class="label">Hoofdgerecht</span>
                    <span class="value">${hoofdgerecht}</span>
                </div>
                <div class="menu-item">
                    <span class="label">Nagerecht</span>
                    <span class="value">${nagerecht}</span>
                </div>
            </div>
        </div>
    `;
}

function renderMenuFallback(slide) {
    return `
        <div class="slide-menu" style="justify-content: center; align-items: center; text-align: center;">
            <h2>${slide.title}</h2>
            <h3>${slide.subtitle}</h3>
            <p style="font-size: 2rem; margin-top: 4rem; color: #a0aec0;">${slide.content}</p>
        </div>
    `;
}

function renderImageSlide(slide) {
    return `
        <div class="slide-image">
            <img src="${slide.image}" alt="${slide.title}" class="image-bg">
            <div class="image-overlay">
                <h2>${slide.title}</h2>
                <p>${slide.subtitle || ''}</p>
            </div>
        </div>
    `;
}

function renderTextSlide(slide) {
    return `
        <div class="slide-text">
            <h2>${slide.title}</h2>
            <div class="content">${slide.content}</div>
        </div>
    `;
}

/**
 * Start the carousel rotation
 */
function startCarousel() {
    if (slideInterval) clearInterval(slideInterval);
    
    const interval = allSlidesData?.settings?.interval || 10000;

    slideInterval = setInterval(async () => {
        if (activeSlides.length === 0) return;

        // 1. Increment index
        let nextIndex = (currentSlideIndex + 1) % activeSlides.length;

        // 2. Refresh data if loop restarts
        if (nextIndex === 0) {
            await loadData();
            renderTicker();
            // Re-calculate nextIndex in case slides were added/removed
            nextIndex = 0;
        }

        // 3. Perform transition
        const slides = slidesWrapper.children;
        if (slides[currentSlideIndex]) {
            slides[currentSlideIndex].classList.remove('active');
        }

        currentSlideIndex = nextIndex;

        if (slides[currentSlideIndex]) {
            slides[currentSlideIndex].classList.add('active');
        }
    }, interval);
}

/**
 * Render the bottom ticker with future activities
 */
function renderTicker() {
    const ticker = document.querySelector('.ticker');
    if (!ticker) return;

    // Use preview date if set
    const urlParams = new URLSearchParams(window.location.search);
    const previewDate = urlParams.get('date');
    
    const today = previewDate ? new Date(previewDate) : new Date();
    today.setHours(0,0,0,0);
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    // Filter and collect activities for the next 7 days
    let futureActivities = [];
    
    allSlidesData.programs?.forEach(prog => {
        const progDate = new Date(prog.date);
        if (progDate >= today && progDate <= nextWeek) {
            const dayName = progDate.toLocaleDateString('nl-NL', { weekday: 'long' });
            prog.activities.forEach(act => {
                // Shorten activity name if needed
                const shortName = act.name.split('|')[0].trim();
                futureActivities.push(`${dayName}: ${act.time} ${shortName}`);
            });
        }
    });

    // Add highlighted slides as well
    allSlidesData.slides.forEach(slide => {
        const start = slide.startDate ? new Date(slide.startDate) : null;
        if (start && start >= today && start <= nextWeek) {
            const dayName = start.toLocaleDateString('nl-NL', { weekday: 'long' });
            futureActivities.push(`TIP: ${dayName} - ${slide.title}`);
        }
    });

    if (futureActivities.length > 0) {
        ticker.innerHTML = futureActivities.map(text => `<span>${text}</span>`).join('<span>•</span>');
    } else {
        ticker.innerHTML = '<span>Welkom bij Berichtenbord</span><span>•</span><span>Fijne dag gewenst!</span>';
    }
}

// Start the app
init();
