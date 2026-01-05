const { invoke } = window.__TAURI__.core;
let API_BASE = localStorage.getItem('api_ip') || 'http://192.168.1.2:8000';

// Elements
const gridContainer = document.getElementById('video-grid');
const categoryContainer = document.getElementById('category-list');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error-msg');
const searchInput = document.getElementById('search-input'); 

const modal = document.getElementById('video-modal');
const player = document.getElementById('main-player');
const modalTitle = document.getElementById('modal-title');
const modalCategory = document.getElementById('modal-category');

const iconMaximize = document.getElementById('icon-maximize');
const iconMinimize = document.getElementById('icon-minimize');

let allVideos = [];
let currentCategory = 'All';
let currentSearchQuery = '';

function openSettings() {
    document.getElementById('settings-modal').classList.add('active');
    document.getElementById('ip-input').value = API_BASE;
}

function closeSettings() {
    document.getElementById('settings-modal').classList.remove('active');
}

function saveSettings() {
    const val = document.getElementById('ip-input').value;
    if (val) {
        localStorage.setItem('api_ip', val.trim());
        window.location.reload();
    }
}

async function isMobile() {
    try {
        const platform = await window.__TAURI__.device.getPlatform();
        return platform === 'android' || platform === 'ios';
    } catch (e) {
        return false;
    }
}

function toTitleCase(str) {
    return str.replace(/\w\S*/g, function(txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
}

async function fetchVideos() {
    loadingDiv.classList.remove('hidden');
    errorDiv.classList.add('hidden');
    gridContainer.innerHTML = ''; 

    try {
        const response = await fetch(`${API_BASE}/api/videos`);
        if (!response.ok) throw new Error("Failed to fetch data");
        
        allVideos = await response.json();
        setupCategoryFilter(allVideos);
        applyFilters();

    } catch (err) {
        console.error(err);
        // errorDiv.innerText = `Koneksi Gagal: ${err.message}`;
        // errorDiv.classList.remove('hidden');
        const errorText = document.getElementById('error-text');
        errorText.innerText = `${err.message}. Make sure the API server is on. ${API_BASE}`;
        errorDiv.classList.remove('hidden');
    } finally {
        loadingDiv.classList.add('hidden');
    }
}

function handleSearch(query) {
    currentSearchQuery = query.toLowerCase();
    applyFilters();
}

function filterByCategory(category) {
    currentCategory = category;
    setupCategoryFilter(allVideos);
    applyFilters();
}

function applyFilters() {
    const filtered = allVideos.filter(video => {
        const matchCategory = currentCategory === 'All' || video.category === currentCategory;
        const matchSearch = video.title.toLowerCase().includes(currentSearchQuery);
        return matchCategory && matchSearch;
    });

    filtered.sort((a, b) => {
        return a.title.localeCompare(b.title);
    });

    renderGrid(filtered);
}

function setupCategoryFilter(videos) {
    const uniqueCategories = ['All', ...new Set(videos.map(v => v.category))];
    
    categoryContainer.innerHTML = uniqueCategories.map(cat => {
        const isActive = cat === currentCategory ? 'active' : '';
        return `
            <button 
                onclick="filterByCategory('${cat}')"
                class="chip ${isActive}">
                ${cat}
            </button>
        `;
    }).join('');
}

async function renderGrid(videos) {
    const mobileStatus = await isMobile();

    if (videos.length === 0) {
        gridContainer.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #666;">
                <p>Videos not found</p>
            </div>`;
        return;
    }

    gridContainer.innerHTML = videos.map(video => {
        const thumbUrl = `${API_BASE}${video.thumbnail_url}`; 
        const streamUrl = `${API_BASE}/stream/video/${video.category}/${video.filename}`;
        const displayTitle = toTitleCase(video.title);
        const mpvButton = !mobileStatus ? `
            <button class="btn-mpv" onclick="runMpv(event, '${streamUrl}')">
                Play with MPV
            </button>
        ` : '';

        return `
        <div class="video-card" onclick="playVideo('${displayTitle}', '${video.category}', '${streamUrl}')">
            <img src="${thumbUrl}" 
                 alt="${displayTitle}" 
                 class="card-thumb"
                 loading="lazy"
                 onerror="this.src='./assets/nonton-bareng.svg'">
            
            <div class="card-content">
                <h3 class="card-title">${displayTitle}</h3>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
                    <span class="card-tag">${video.category}</span>
                    ${mpvButton}
                </div>
            </div>
        </div>
        `;
    }).join('');
}

async function runMpv(event, url) {
    event.stopPropagation(); 
    try {
        console.log("Play with MPV:", url);
        await invoke('play_with_mpv', { video: url });
    } catch (err) {
        alert("Failed to play with MPV.\nError: " + err);
    }
}

async function playVideo(title, category, url) {
    modalTitle.innerText = title;
    modalCategory.innerText = category;

    modal.classList.remove('hidden');
    modal.classList.add('active');

    player.src = url;
    
    try {
        await player.play();
    } catch (err) {
        console.error("Failed to play video:", err);
    }
}

function toggleFooter() {
    const wrapper = document.getElementById('modal-content-wrapper');
    
    // Jika sedang fullscreen , kembalikan ke mode normal terlebih dulu
    if (modal.classList.contains('is-fullscreen')) {
        toggleFullscreen();
    } else {
        // Jika mode normal, cukup sembunyikan/tampilkan footer saja
        wrapper.classList.toggle('footer-hidden');
    }
}

function toggleFullscreen() {
    const isFull = modal.classList.contains('is-fullscreen');
    const wrapper = document.getElementById('modal-content-wrapper');

    if (!isFull) {
        modal.classList.add('is-fullscreen');
        wrapper.classList.add('footer-hidden'); // Otomatis sembunyikan footer
        iconMaximize.classList.add('hidden');
        iconMinimize.classList.remove('hidden');
        
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(e => {});
        }
    } else {
        modal.classList.remove('is-fullscreen');
        wrapper.classList.remove('footer-hidden'); // Pastikan footer muncul lagi
        iconMaximize.classList.remove('hidden');
        iconMinimize.classList.add('hidden');

        if (document.exitFullscreen && document.fullscreenElement) {
            document.exitFullscreen().catch(e => {});
        }
    }
}

function closeModal() {
    document.getElementById('modal-content-wrapper').classList.remove('footer-hidden');
    player.pause();
    player.removeAttribute('src'); 
    player.load();

    // Reset Fullscreen State
    modal.classList.remove('is-fullscreen');
    modal.classList.remove('active');
    
    // Reset Icon
    iconMaximize.classList.remove('hidden');
    iconMinimize.classList.add('hidden');

    
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(e => {});
    }
}

// Tutup modal
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === ',') { // Ctrl + , untuk buka setting
        openSettings();
    }
});

// Init
fetchVideos();
