const API_BASE = 'http://192.168.100.106:8000'; 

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
let currentCategory = 'Semua';
let currentSearchQuery = '';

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
        if (!response.ok) throw new Error("Gagal mengambil data");
        
        allVideos = await response.json();
        setupCategoryFilter(allVideos);
        applyFilters();

    } catch (err) {
        console.error(err);
        errorDiv.innerText = `Koneksi Gagal: ${err.message}`;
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
        const matchCategory = currentCategory === 'Semua' || video.category === currentCategory;
        const matchSearch = video.title.toLowerCase().includes(currentSearchQuery);
        return matchCategory && matchSearch;
    });
    renderGrid(filtered);
}

function setupCategoryFilter(videos) {
    const uniqueCategories = ['Semua', ...new Set(videos.map(v => v.category))];
    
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

function renderGrid(videos) {
    if (videos.length === 0) {
        gridContainer.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #666;">
                <p>Tidak ada video ditemukan.</p>
            </div>`;
        return;
    }

    gridContainer.innerHTML = videos.map(video => {
        const thumbUrl = `${API_BASE}${video.thumbnail_url}`; 
        const streamUrl = `${API_BASE}/stream/video/${video.category}/${video.filename}`;
        const displayTitle = toTitleCase(video.title);

        return `
        <div class="video-card" onclick="playVideo('${displayTitle}', '${video.category}', '${streamUrl}')">
            <img src="${thumbUrl}" 
                 alt="${displayTitle}" 
                 class="card-thumb"
                 loading="lazy"
                 onerror="this.src='./assets/nonton-bareng.svg'">
            
            <div class="card-content">
                <h3 class="card-title">${displayTitle}</h3>
                <span class="card-tag">${video.category}</span>
            </div>
        </div>
        `;
    }).join('');
}


// function closeModal() {
//     player.pause();
//     player.currentTime = 0;
//     player.src = ""; // Stop buffering
//     player.load();   // Release resource
//
//     modal.classList.remove('active');
//     setTimeout(() => {
//     }, 300);
// }

async function playVideo(title, category, url) {
    modalTitle.innerText = title;
    modalCategory.innerText = category;

    modal.classList.remove('hidden');
    modal.classList.add('active');

    player.src = url;
    
    try {
        await player.play();
    } catch (err) {
        console.error("Gagal memutar video:", err);
    }
}

function toggleFooter() {
    const wrapper = document.getElementById('modal-content-wrapper');
    wrapper.classList.toggle('footer-hidden');
}

function toggleFullscreen() {
    const isFull = modal.classList.contains('is-fullscreen');

    if (!isFull) {
        modal.classList.add('is-fullscreen');
        
        iconMaximize.classList.add('hidden');
        iconMinimize.classList.remove('hidden');

        // Coba Rotate Layar ke Landscape (Android Chrome/WebView support)
        if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(e => console.log('Rotation lock blocked/not supported'));
        }
        
        // Opsional: Masuk Native Fullscreen untuk container (biar status bar HP hilang)
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(e => {});
        }

    } else {
        modal.classList.remove('is-fullscreen');
        
        iconMaximize.classList.remove('hidden');
        iconMinimize.classList.add('hidden');

        // Unlock Rotation (kembali ke auto/portrait)
        if (screen.orientation && screen.orientation.unlock) {
            screen.orientation.unlock();
        }

        // Keluar Native Fullscreen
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

    // Reset Orientasi
    if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
    }
    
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

// Init
fetchVideos();
