const { invoke } = window.__TAURI__.core;
let API_BASE = localStorage.getItem('api_ip') || 'http://192.168.1.2:8000';

// State
let appMode = 'video'; // 'video' | 'music'
let allVideos = [];
let allMusic = [];
let currentCategory = 'All';
let currentSearchQuery = '';

// Music State
let currentPlaylist = [];
let currentTrackIndex = -1;
let isMusicPlaying = false;


// Containers
const gridContainer = document.getElementById('video-grid');
const musicContainer = document.getElementById('music-list');
const categoryContainer = document.getElementById('category-list');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error-msg');
const errorText = document.getElementById('error-text');

// Video Modal Elements
const modal = document.getElementById('video-modal');
const mainPlayer = document.getElementById('main-player');
const modalTitle = document.getElementById('modal-title');
const modalCategory = document.getElementById('modal-category');
const modalContentWrapper = document.getElementById('modal-content-wrapper');
const iconMaximize = document.getElementById('icon-maximize');
const iconMinimize = document.getElementById('icon-minimize');

// Audio Player Elements
const stickyPlayer = document.getElementById('sticky-audio-player');
const audioPlayer = document.getElementById('global-audio');
const audioTitleDisplay = document.getElementById('audio-title');
const audioArtistDisplay = document.getElementById('audio-artist');
const audioProgressBar = document.getElementById('audio-progress');
const btnPlayMusic = document.getElementById('icon-play-music');
const btnPauseMusic = document.getElementById('icon-pause-music');

// Mode Buttons
const btnModeVideo = document.getElementById('btn-mode-video');
const btnModeMusic = document.getElementById('btn-mode-music');


async function fetchAllData() {
    loadingDiv.classList.remove('hidden');
    errorDiv.classList.add('hidden');
    
    try {
        // Fetch Videos
        const vidRes = await fetch(`${API_BASE}/api/videos`);
        if (!vidRes.ok) throw new Error("Failed to load video data");
        allVideos = await vidRes.json();

        // Fetch Music
        const musRes = await fetch(`${API_BASE}/api/music`);
        if (!musRes.ok) throw new Error("Failed to load audio data");
        allMusic = await musRes.json();

        setupCategoryFilter();
        applyFilters();

    } catch (err) {
        console.error(err);
        errorText.innerText = `${err.message}. Make sure the API server is on ${API_BASE}`;
        errorDiv.classList.remove('hidden');
    } finally {
        loadingDiv.classList.add('hidden');
    }
}

// Switching
function switchMode(mode) {
    appMode = mode;
    currentCategory = 'All'; // Reset kategori saat pindah mode
    
    // Update UI Button State
    if (mode === 'video') {
        btnModeVideo.classList.add('active');
        btnModeMusic.classList.remove('active');
        
        gridContainer.classList.remove('hidden');
        musicContainer.classList.add('hidden');
    } else {
        btnModeVideo.classList.remove('active');
        btnModeMusic.classList.add('active');
        
        gridContainer.classList.add('hidden');
        musicContainer.classList.remove('hidden');
    }

    // Re-render filter dan konten
    setupCategoryFilter();
    applyFilters();
}

window.switchMode = switchMode; // Expose to HTML

// Filter
function handleSearch(query) {
    currentSearchQuery = query.toLowerCase();
    applyFilters();
}
window.handleSearch = handleSearch;

function filterByCategory(category) {
    currentCategory = category;
    setupCategoryFilter();
    applyFilters();
}
window.filterByCategory = filterByCategory;

function setupCategoryFilter() {
    // Tentukan dataset berdasarkan mode
    const dataSet = appMode === 'video' ? allVideos : allMusic;
    const uniqueCategories = ['All', ...new Set(dataSet.map(item => item.category))];
    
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

function applyFilters() {
    const dataSet = appMode === 'video' ? allVideos : allMusic;
    
    const filtered = dataSet.filter(item => {
        const matchCategory = currentCategory === 'All' || item.category === currentCategory;
        const matchSearch = item.title.toLowerCase().includes(currentSearchQuery);
        return matchCategory && matchSearch;
    });

    // Sort Alphabetical
    filtered.sort((a, b) => a.title.localeCompare(b.title));

    if (appMode === 'video') {
        renderVideoGrid(filtered);
    } else {
        currentPlaylist = filtered; // Update playlist saat filter berubah
        renderMusicList(filtered);
    }
}

// Render
async function renderVideoGrid(videos) {
    const mobileStatus = await isMobile();

    if (videos.length === 0) {
        gridContainer.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #666;">
                <p>Video not found</p>
            </div>`;
        return;
    }

    gridContainer.innerHTML = videos.map(video => {
        const thumbUrl = `${API_BASE}${video.thumbnail_url}`; 
        const streamUrl = `${API_BASE}/stream/video/${video.category}/${video.filename}`;
        const displayTitle = toTitleCase(video.title);
        const mpvButton = !mobileStatus ? `
            <button class="btn-mpv" onclick="runMpv(event, '${streamUrl}')">
                Play MPV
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
                    <span class="card-tag" style="color:#888; font-size:0.8rem;">${video.category}</span>
                    ${mpvButton}
                </div>
            </div>
        </div>
        `;
    }).join('');
}

function renderMusicList(musicList) {
    if (musicList.length === 0) {
        musicContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <p>Musik not found</p>
            </div>`;
        return;
    }

    musicContainer.innerHTML = musicList.map((track, index) => {
        // Cek apakah track ini sedang dimainkan
        const isPlaying = (currentTrackIndex !== -1 && currentPlaylist[currentTrackIndex]?.id === track.id);
        const activeClass = isPlaying ? 'playing' : '';
        const playingText = isPlaying ? `<div style="font-size:0.75rem; color:var(--primary); font-weight:600;">Now Playing...</div>` : '';

        return `
        <div class="music-row ${activeClass}" onclick="playTrack(${index})">
            <div class="music-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
            </div>
            <div class="music-info">
                <div class="music-title">${toTitleCase(track.title)}</div>
                <div class="music-artist">${track.category}</div>
            </div>
            ${playingText}
        </div>`;
    }).join('');
}

// Audio Player
function playTrack(index) {
    if (index < 0 || index >= currentPlaylist.length) return;

    currentTrackIndex = index;
    const track = currentPlaylist[index];
    
    // Gunakan encodeURIComponent untuk menangani spasi atau karakter khusus
    const streamUrl = `${API_BASE}/stream/audio/${encodeURIComponent(track.category)}/${encodeURIComponent(track.filename)}`;
    
    audioPlayer.src = streamUrl;
    audioPlayer.play().catch(e => console.error("Audio Play Error:", e));
    isMusicPlaying = true;
    
    updatePlayerUI(track);
    stickyPlayer.classList.remove('hidden');
    
    // Re-render list untuk highlight track yang aktif
    renderMusicList(currentPlaylist);
}
window.playTrack = playTrack;

function updatePlayerUI(track) {
    audioTitleDisplay.innerText = toTitleCase(track.title);
    audioArtistDisplay.innerText = track.category;
    updatePlayPauseIcon(true);
}

function togglePlayMusic() {
    if (audioPlayer.paused) {
        audioPlayer.play();
        isMusicPlaying = true;
    } else {
        audioPlayer.pause();
        isMusicPlaying = false;
    }
    updatePlayPauseIcon(!audioPlayer.paused);
}
window.togglePlayMusic = togglePlayMusic;

function updatePlayPauseIcon(isPlaying) {
    const playerWrapper = document.querySelector('.sticky-player');
    const visualizer = document.getElementById('music-visualizer'); // Element Visualizer

    if (isPlaying) {
        btnPlayMusic.classList.add('hidden');
        btnPauseMusic.classList.remove('hidden');
        
        if(playerWrapper) playerWrapper.classList.add('is-playing');
        
        // Aktifkan visualizer
        if(visualizer) {
            visualizer.classList.add('playing');
            visualizer.classList.remove('paused');
        }

    } else {
        btnPlayMusic.classList.remove('hidden');
        btnPauseMusic.classList.add('hidden');
        
        if(playerWrapper) playerWrapper.classList.remove('is-playing');

        // Matikan visualizer
        if(visualizer) {
            visualizer.classList.remove('playing');
            visualizer.classList.add('paused');
        }
    }
}

function nextTrack() {
    let nextIndex = currentTrackIndex + 1;
    // Loop ke awal jika sudah habis
    if (nextIndex >= currentPlaylist.length) nextIndex = 0; 
    playTrack(nextIndex);
}
window.nextTrack = nextTrack;

function prevTrack() {
    let prevIndex = currentTrackIndex - 1;
    // Loop ke akhir jika di awal
    if (prevIndex < 0) prevIndex = currentPlaylist.length - 1; 
    playTrack(prevIndex);
}
window.prevTrack = prevTrack;

function seekAudio(e) {
    const container = e.currentTarget;
    const width = container.clientWidth;
    const clickX = e.offsetX;
    const duration = audioPlayer.duration;
    
    if (duration) {
        audioPlayer.currentTime = (clickX / width) * duration;
    }
}
window.seekAudio = seekAudio;

// Audio Events
audioPlayer.addEventListener('ended', () => {
    nextTrack(); // Auto play next
});

audioPlayer.addEventListener('timeupdate', () => {
    if (audioPlayer.duration) {
        const progress = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        audioProgressBar.style.width = `${progress}%`;
    }
});

// Video Player
async function playVideo(title, category, url) {
    if (!audioPlayer.paused) {
        audioPlayer.pause();
        updatePlayPauseIcon(false);
    }

    stickyPlayer.classList.add('hidden');

    modalTitle.innerText = title;
    modalCategory.innerText = category;

    modal.classList.remove('hidden');
    modal.classList.add('active');

    mainPlayer.src = url;
    
    try {
        await mainPlayer.play();
    } catch (err) {
        console.error("Failed to play video:", err);
    }
}
window.playVideo = playVideo;

async function runMpv(event, url) {
    event.stopPropagation(); 
    if (!audioPlayer.paused) {
        audioPlayer.pause();
        updatePlayPauseIcon(false);
    }

    stickyPlayer.classList.add('hidden');

    try {
        console.log("Play with MPV:", url);
        await invoke('play_with_mpv', { video: url });
    } catch (err) {
        alert("Failed to play with MPV.\nError: " + err);
    }
}
window.runMpv = runMpv;

function closeModal() {
    modalContentWrapper.classList.remove('footer-hidden');
    mainPlayer.pause();
    mainPlayer.removeAttribute('src'); 
    mainPlayer.load();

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
// Event listener untuk tutup modal
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Settings
function toggleFooter() {
    // Jika sedang fullscreen, kembalikan ke mode normal terlebih dulu
    if (modal.classList.contains('is-fullscreen')) {
        toggleFullscreen();
    } else {
        modalContentWrapper.classList.toggle('footer-hidden');
    }
}
window.toggleFooter = toggleFooter;

function toggleFullscreen() {
    const isFull = modal.classList.contains('is-fullscreen');

    if (!isFull) {
        modal.classList.add('is-fullscreen');
        modalContentWrapper.classList.add('footer-hidden');
        iconMaximize.classList.add('hidden');
        iconMinimize.classList.remove('hidden');
        
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(e => {});
        }
    } else {
        modal.classList.remove('is-fullscreen');
        modalContentWrapper.classList.remove('footer-hidden');
        iconMaximize.classList.remove('hidden');
        iconMinimize.classList.add('hidden');

        if (document.exitFullscreen && document.fullscreenElement) {
            document.exitFullscreen().catch(e => {});
        }
    }
}
window.toggleFullscreen = toggleFullscreen;

function openSettings() {
    document.getElementById('settings-modal').classList.add('active');
    document.getElementById('ip-input').value = API_BASE;
}
window.openSettings = openSettings;

function closeSettings() {
    document.getElementById('settings-modal').classList.remove('active');
}
window.closeSettings = closeSettings;

function saveSettings() {
    const val = document.getElementById('ip-input').value;
    if (val) {
        localStorage.setItem('api_ip', val.trim());
        window.location.reload();
    }
}
window.saveSettings = saveSettings;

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

// Global Shortkeys
window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === ',') { // Ctrl + , untuk buka setting
        openSettings();
    }
});

// Scroll horizontal
const categoryScrollContainer = document.getElementById('category-list');

categoryScrollContainer.addEventListener('wheel', (evt) => {
    evt.preventDefault();
    categoryScrollContainer.scrollLeft += evt.deltaY;
});

// Start Application
fetchAllData();
