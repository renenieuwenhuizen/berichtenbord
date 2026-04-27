// Admin Dashboard Logic for Berichtenbord - Dagprogramma Edition

let slidesData = null;

const menusList = document.getElementById('menus-list');
const programsList = document.getElementById('programs-list');
const slidesList = document.getElementById('slides-list');
const saveBtn = document.getElementById('save-btn');
const addSlideBtn = document.getElementById('add-slide-btn');
const addMenuBtn = document.getElementById('add-menu-btn');
const addProgramBtn = document.getElementById('add-program-btn');

/**
 * Initialize Admin App
 */
async function init() {
    const urlParams = new URLSearchParams(window.location.search);
    const location = urlParams.get('location') || '';
    const locQuery = `location=${encodeURIComponent(location)}`;

    // 1. Check user role first
    let userRole = 'admin';
    try {
        const meRes = await fetch(`/api/me?${locQuery}`);
        if (meRes.ok) {
            const user = await meRes.json();
            userRole = user.role;
            applyRoleRestrictions(userRole);
        }
    } catch (e) {
        console.error('Failed to fetch user role:', e);
    }

    try {
        const response = await fetch(`/api/slides?${locQuery}`);
        slidesData = await response.json();
        
        // Ensure structure exists
        if (!slidesData.menus) slidesData.menus = [];
        if (!slidesData.programs) slidesData.programs = [];
        
        renderMenusList();
        renderProgramsList();
        renderSlidesList();
    } catch (error) {
        alert('Fout bij laden van gegevens: ' + error.message);
    }

    saveBtn.addEventListener('click', saveAll);
    addSlideBtn.addEventListener('click', addNewSlide);
    addMenuBtn.addEventListener('click', addNewMenu);
    addProgramBtn.addEventListener('click', addNewProgram);
}

/**
 * Apply UI restrictions based on role
 */
function applyRoleRestrictions(role) {
    console.log(`[Admin] Applying restrictions for role: ${role}`);
    if (role === 'admin') return;

    if (role === 'keuken') {
        document.getElementById('program-editor').style.display = 'none';
        document.getElementById('slides-editor').style.display = 'none';
    } else if (role === 'activiteiten') {
        document.getElementById('menu-editor').style.display = 'none';
    }
}

/**
 * Render list of menus
 */
function renderMenusList() {
    menusList.innerHTML = '';
    slidesData.menus.sort((a, b) => new Date(a.date) - new Date(b.date));
    slidesData.menus.forEach((menu, index) => {
        const item = document.createElement('div');
        item.className = 'slide-admin-item';
        item.innerHTML = `
            <div class="controls">
                <button class="btn-preview" data-date="${menu.date}">Bekijk Preview</button>
                <button class="btn-delete-menu" data-index="${index}">Verwijder</button>
            </div>
            <div class="form-group"><label>Datum</label><input type="date" class="menu-date" value="${menu.date}"></div>
            <div class="menu-grid">
                <div class="form-group"><label>Voorgerecht</label><textarea class="menu-voorgerecht">${menu.voorgerecht}</textarea></div>
                <div class="form-group"><label>Hoofdgerecht</label><textarea class="menu-hoofdgerecht">${menu.hoofdgerecht}</textarea></div>
                <div class="form-group"><label>Nagerecht</label><textarea class="menu-nagerecht">${menu.nagerecht}</textarea></div>
            </div>
        `;
        menusList.appendChild(item);
    });
    document.querySelectorAll('.btn-delete-menu').forEach(btn => btn.onclick = (e) => {
        slidesData.menus.splice(e.target.dataset.index, 1);
        renderMenusList();
    });
}

/**
 * Render list of daily programs
 */
function renderProgramsList() {
    programsList.innerHTML = '';
    slidesData.programs.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    slidesData.programs.forEach((prog, index) => {
        const item = document.createElement('div');
        item.className = 'slide-admin-item';
        
        let activitiesHtml = '';
        prog.activities.forEach((act, aIndex) => {
            activitiesHtml += `
                <div class="activity-row" style="display: flex; gap: 1rem; margin-bottom: 0.5rem;">
                    <input type="text" class="act-time" placeholder="Tijd" value="${act.time}" style="width: 100px;">
                    <input type="text" class="act-name" placeholder="Activiteit" value="${act.name}" style="flex: 1;">
                    <button class="btn-delete-act" data-p-index="${index}" data-a-index="${aIndex}">×</button>
                </div>
            `;
        });

        item.innerHTML = `
            <div class="controls">
                <button class="btn-preview" data-date="${prog.date}">Bekijk Preview</button>
                <button class="btn-delete-prog" data-index="${index}">Verwijder Dag</button>
            </div>
            <div class="form-group"><label>Datum</label><input type="date" class="prog-date" value="${prog.date}"></div>
            <div class="activities-container">
                <label>Activiteiten</label>
                ${activitiesHtml}
                <button class="btn-add-act" data-index="${index}" style="font-size: 0.8rem; margin-top: 0.5rem;">+ Activiteit toevoegen</button>
            </div>
        `;
        programsList.appendChild(item);
    });

    // Event listeners
    document.querySelectorAll('.btn-preview').forEach(btn => btn.onclick = (e) => {
        const date = e.target.dataset.date;
        window.open(`/?date=${date}`, '_blank');
    });

    // Event listeners for programs
    document.querySelectorAll('.btn-delete-prog').forEach(btn => btn.onclick = (e) => {
        slidesData.programs.splice(e.target.dataset.index, 1);
        renderProgramsList();
    });
    document.querySelectorAll('.btn-add-act').forEach(btn => btn.onclick = (e) => {
        slidesData.programs[e.target.dataset.index].activities.push({time: '', name: ''});
        renderProgramsList();
    });
    document.querySelectorAll('.btn-delete-act').forEach(btn => btn.onclick = (e) => {
        slidesData.programs[e.target.dataset.pIndex].activities.splice(e.target.dataset.aIndex, 1);
        renderProgramsList();
    });
}

/**
 * Render list of slides
 */
function renderSlidesList() {
    slidesList.innerHTML = '';
    slidesData.slides.forEach((slide, index) => {
        const item = document.createElement('div');
        item.className = 'slide-admin-item';
        item.innerHTML = `
            <div class="controls"><button class="btn-delete-slide" data-index="${index}">Verwijder</button></div>
            <div class="menu-grid" style="grid-template-columns: 1fr 1fr 1fr; margin-bottom: 1rem;">
                <div class="form-group"><label>Type</label><select class="slide-type"><option value="text" ${slide.type==='text'?'selected':''}>Tekst</option><option value="image" ${slide.type==='image'?'selected':''}>Afbeelding</option></select></div>
                <div class="form-group"><label>Vanaf</label><input type="date" class="slide-start-date" value="${slide.startDate||''}"></div>
                <div class="form-group"><label>Tot</label><input type="date" class="slide-end-date" value="${slide.endDate||''}"></div>
            </div>
            <div class="form-group"><label>Titel</label><input type="text" class="slide-title" value="${slide.title}"></div>
            ${slide.type==='image' ? `
                <div class="form-group"><label>Afbeelding URL</label><input type="text" class="slide-image-url" value="${slide.image}"></div>
                <div class="form-group"><label>Onderschrift</label><input type="text" class="slide-subtitle" value="${slide.subtitle}"></div>
            ` : `
                <div class="form-group"><label>Inhoud</label><textarea class="slide-content">${slide.content}</textarea></div>
            `}
        `;
        slidesList.appendChild(item);
    });
    document.querySelectorAll('.btn-delete-slide').forEach(btn => btn.onclick = (e) => {
        slidesData.slides.splice(e.target.dataset.index, 1);
        renderSlidesList();
    });
}

function addNewMenu() {
    slidesData.menus.push({date: new Date().toISOString().split('T')[0], voorgerecht: '', hoofdgerecht: '', nagerecht: ''});
    renderMenusList();
}

function addNewProgram() {
    slidesData.programs.push({date: new Date().toISOString().split('T')[0], activities: [{time: '', name: ''}]});
    renderProgramsList();
}

function addNewSlide() {
    slidesData.slides.push({id: 'new-'+Date.now(), type: 'text', title: 'Nieuwe Slide', content: ''});
    renderSlidesList();
}

async function saveAll() {
    // Sync Menus
    slidesData.menus = Array.from(document.querySelectorAll('#menus-list .slide-admin-item')).map(item => ({
        date: item.querySelector('.menu-date').value,
        voorgerecht: item.querySelector('.menu-voorgerecht').value,
        hoofdgerecht: item.querySelector('.menu-hoofdgerecht').value,
        nagerecht: item.querySelector('.menu-nagerecht').value
    }));

    // Sync Programs
    slidesData.programs = Array.from(document.querySelectorAll('#programs-list .slide-admin-item')).map(item => {
        const activities = Array.from(item.querySelectorAll('.activity-row')).map(row => ({
            time: row.querySelector('.act-time').value,
            name: row.querySelector('.act-name').value
        }));
        return {
            date: item.querySelector('.prog-date').value,
            activities: activities
        };
    });

    // Sync Slides
    slidesData.slides = Array.from(document.querySelectorAll('#slides-list .slide-admin-item')).map(item => {
        const type = item.querySelector('.slide-type').value;
        const slide = {
            id: 'id-' + Math.random().toString(36).substr(2, 9),
            type: type,
            title: item.querySelector('.slide-title').value,
            startDate: item.querySelector('.slide-start-date').value || undefined,
            endDate: item.querySelector('.slide-end-date').value || undefined
        };
        if (type === 'image') {
            slide.image = item.querySelector('.slide-image-url').value;
            slide.subtitle = item.querySelector('.slide-subtitle').value;
        } else {
            slide.content = item.querySelector('.slide-content').value;
        }
        return slide;
    });

    try {
        const urlParams = new URLSearchParams(window.location.search);
        const location = urlParams.get('location') || '';
        const response = await fetch(`/api/save-slides?location=${encodeURIComponent(location)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(slidesData)
        });
        if (response.ok) showToast();
        else alert('Fout bij opslaan');
    } catch (error) {
        alert('Fout: ' + error.message);
    }
}

function showToast() {
    let toast = document.querySelector('.success-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'success-toast';
        toast.textContent = 'Wijzigingen succesvol opgeslagen!';
        document.body.appendChild(toast);
    }
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

init();
