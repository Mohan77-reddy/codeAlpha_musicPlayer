/* ==========================================================================
   Aethera Music Player - Core Application Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. Tracks Database (Unsplash High-Quality Art & Stable SoundHelix Audio)
    // ----------------------------------------------------------------------
    const trackList = [
        {
            id: 0,
            title: "Midnight Drive",
            artist: "Retro Synthwave",
            audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
            coverUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
            colorAccent: "hsl(263, 90%, 65%)", // Indigo Glow
            colorAccentLight: "hsl(280, 95%, 70%)"
        },
        {
            id: 1,
            title: "Study Sessions",
            artist: "Lofi Cafe Ambient",
            audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
            coverUrl: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600&auto=format&fit=crop&q=80",
            colorAccent: "hsl(30, 90%, 60%)", // Amber/Gold Glow
            colorAccentLight: "hsl(45, 95%, 65%)"
        },
        {
            id: 2,
            title: "Cosmic Odyssey",
            artist: "Deep Space Ambient",
            audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
            coverUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=600&auto=format&fit=crop&q=80",
            colorAccent: "hsl(320, 85%, 60%)", // Magenta Glow
            colorAccentLight: "hsl(340, 90%, 65%)"
        },
        {
            id: 3,
            title: "Cyber Neon Grid",
            artist: "Neo Tokyo Chill",
            audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
            coverUrl: "https://images.unsplash.com/photo-1515621061946-eff1c2a352bd?w=600&auto=format&fit=crop&q=80",
            colorAccent: "hsl(190, 90%, 50%)", // Electric Teal Glow
            colorAccentLight: "hsl(170, 95%, 55%)"
        },
        {
            id: 4,
            title: "Whispering Pines",
            artist: "Ethereal Nature Woods",
            audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
            coverUrl: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=600&auto=format&fit=crop&q=80",
            colorAccent: "hsl(145, 80%, 45%)", // Forest Green Glow
            colorAccentLight: "hsl(160, 85%, 55%)"
        }
    ];

    // ----------------------------------------------------------------------
    // 2. DOM Selection Hooks
    // ----------------------------------------------------------------------
    const audio = document.getElementById('audio-player');
    const playBtn = document.getElementById('play-btn');
    const playIcon = document.getElementById('play-icon');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const shuffleBtn = document.getElementById('shuffle-btn');
    const repeatBtn = document.getElementById('repeat-btn');
    
    const trackCover = document.getElementById('track-cover');
    const trackTitle = document.getElementById('track-title');
    const trackArtist = document.getElementById('track-artist');
    const favoriteToggle = document.getElementById('favorite-toggle');
    
    const progressSlider = document.getElementById('progress-slider');
    const progressFill = document.getElementById('progress-fill');
    const progressTooltip = document.getElementById('progress-tooltip');
    const currentTimeEl = document.getElementById('current-time');
    const totalDurationEl = document.getElementById('total-duration');
    
    const muteBtn = document.getElementById('mute-btn');
    const volumeIcon = document.getElementById('volume-icon');
    const volumeSlider = document.getElementById('volume-slider');
    const volumeFill = document.getElementById('volume-fill');
    
    const searchInput = document.getElementById('playlist-search');
    const tracklistContainer = document.getElementById('tracklist-container');
    const queueCountEl = document.getElementById('queue-count');
    
    const visualizerCanvas = document.getElementById('visualizer');
    const toggleVisualizerBtn = document.getElementById('toggle-visualizer');
    const visualizerStatusEl = document.getElementById('visualizer-status');
    const vizBarsContainer = document.getElementById('viz-bars');

    const navFavorites = document.getElementById('nav-favorites');

    // ----------------------------------------------------------------------
    // 3. State Management
    // ----------------------------------------------------------------------
    let currentTrackIdx = 0;
    let isPlaying = false;
    let isMuted = false;
    let preMuteVolume = 0.7;
    let shuffleMode = false; // false, true
    let repeatMode = 'none'; // 'none', 'one', 'all'
    let favorites = JSON.parse(localStorage.getItem('aethera_favorites')) || [];
    let showFavoritesOnly = false;
    let filteredTracks = [...trackList];

    // Web Audio Variables for Analyser Visualizer
    let audioContextInitialized = false;
    let audioCtx;
    let analyser;
    let sourceNode;
    let visualizerEnabled = true;
    let animationFrameId;

    // Initialize Lucide Icons
    lucide.createIcons();

    // ----------------------------------------------------------------------
    // 4. Initialization & Setup
    // ----------------------------------------------------------------------
    function initPlayer() {
        loadTrack(currentTrackIdx);
        renderPlaylist();
        updateVolumeUI();
        
        // Synced with Audio volume defaults
        audio.volume = volumeSlider.value / 100;
        
        // Update favorites count and lists
        saveFavorites();
    }

    // Load track information into DOM elements
    function loadTrack(idx) {
        const track = trackList[idx];
        audio.src = track.audioUrl;
        
        // Set metadata elements
        trackCover.src = track.coverUrl;
        trackCover.alt = `${track.title} Album Art`;
        trackTitle.textContent = track.title;
        trackArtist.textContent = track.artist;
        
        // Reset Progress UI
        progressSlider.value = 0;
        progressFill.style.width = '0%';
        currentTimeEl.textContent = "0:00";
        totalDurationEl.textContent = "--:--";
        
        // Favorite state update
        if (favorites.includes(track.id)) {
            favoriteToggle.classList.add('active');
        } else {
            favoriteToggle.classList.remove('active');
        }

        // Apply primary ambient accent glows dynamically!
        document.documentElement.style.setProperty('--bg-accent-1', track.colorAccent);
        document.documentElement.style.setProperty('--bg-accent-2', track.colorAccentLight);
        document.documentElement.style.setProperty('--bg-accent-glow', track.colorAccent.replace(')', ', 0.15)').replace('hsl', 'hsla'));
        
        // Highlight active track item
        updateActiveTracklistItem();
    }

    // ----------------------------------------------------------------------
    // 5. Playlist Drawer System (Render, Search & Filter)
    // ----------------------------------------------------------------------
    function renderPlaylist() {
        tracklistContainer.innerHTML = '';
        
        // Filter tracklist based on search term and favorites status
        const searchTerm = searchInput.value.toLowerCase().trim();
        
        filteredTracks = trackList.filter(track => {
            const matchesSearch = track.title.toLowerCase().includes(searchTerm) || 
                                  track.artist.toLowerCase().includes(searchTerm);
            const matchesFav = !showFavoritesOnly || favorites.includes(track.id);
            return matchesSearch && matchesFav;
        });

        // Set playlist sub-title track count
        queueCountEl.textContent = `${filteredTracks.length} Song${filteredTracks.length !== 1 ? 's' : ''}`;

        if (filteredTracks.length === 0) {
            tracklistContainer.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 2rem 1rem; color: var(--text-muted);">
                    <i data-lucide="search-code" style="width: 32px; height: 32px; margin-bottom: 0.8rem; opacity: 0.5;"></i>
                    <p style="font-size: 0.85rem; font-weight: 500;">No tracks match your query.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        filteredTracks.forEach((track) => {
            const isCurrent = track.id === trackList[currentTrackIdx].id;
            const isFav = favorites.includes(track.id);
            
            const trackItem = document.createElement('div');
            trackItem.className = `track-item ${isCurrent ? 'active' : ''} ${isCurrent && isPlaying ? 'playing' : 'paused'} ${isFav ? 'is-fav' : ''}`;
            trackItem.setAttribute('data-id', track.id);
            
            trackItem.innerHTML = `
                <div class="track-item-left">
                    <div class="track-thumbnail-wrapper">
                        <img src="${track.coverUrl}" alt="Thumbnail" class="track-thumbnail">
                        <div class="playing-overlay">
                            <div class="playing-bars">
                                <span></span>
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                        </div>
                    </div>
                    <div class="track-item-details">
                        <span class="track-item-name">${track.title}</span>
                        <span class="track-item-artist">${track.artist}</span>
                    </div>
                </div>
                <div class="track-item-right">
                    <i data-lucide="heart" class="track-item-fav"></i>
                    <span class="track-item-duration">3:00</span>
                </div>
            `;
            
            // Play song immediately on clicking queue item
            trackItem.addEventListener('click', () => {
                const targetIdx = trackList.findIndex(t => t.id === track.id);
                if (targetIdx !== -1) {
                    currentTrackIdx = targetIdx;
                    loadTrack(currentTrackIdx);
                    playTrack();
                }
            });
            
            tracklistContainer.appendChild(trackItem);
        });

        // Load modern Lucide Icons on elements
        lucide.createIcons();
    }

    // Keep active playlist item fully sync'd
    function updateActiveTracklistItem() {
        const items = tracklistContainer.querySelectorAll('.track-item');
        items.forEach(item => {
            const trackId = parseInt(item.getAttribute('data-id'));
            const isCurrent = trackId === trackList[currentTrackIdx].id;
            
            item.classList.remove('active', 'playing', 'paused');
            if (isCurrent) {
                item.classList.add('active');
                if (isPlaying) {
                    item.classList.add('playing');
                } else {
                    item.classList.add('paused');
                }
            }
        });
    }

    // ----------------------------------------------------------------------
    // 6. Playback Audio Transport Controls
    // ----------------------------------------------------------------------
    function playTrack() {
        initAudioContext(); // Setup WebAudio API spectrum analyser on click
        
        isPlaying = true;
        audio.play().then(() => {
            updatePlayIcon();
            vizBarsContainer.classList.add('active');
            updateActiveTracklistItem();
        }).catch(err => {
            console.error("Audio playback error: ", err);
            isPlaying = false;
            updatePlayIcon();
        });
    }

    function pauseTrack() {
        isPlaying = false;
        audio.pause();
        updatePlayIcon();
        vizBarsContainer.classList.remove('active');
        updateActiveTracklistItem();
    }

    function togglePlayPause() {
        if (isPlaying) {
            pauseTrack();
        } else {
            playTrack();
        }
    }

    function updatePlayIcon() {
        if (isPlaying) {
            playIcon.setAttribute('data-lucide', 'pause');
        } else {
            playIcon.setAttribute('data-lucide', 'play');
        }
        lucide.createIcons();
    }

    function prevTrack() {
        if (audio.currentTime > 5) {
            // Restart current track if played past 5 seconds
            audio.currentTime = 0;
        } else {
            // Standard back navigation
            if (shuffleMode) {
                currentTrackIdx = getRandomTrackIndex();
            } else {
                currentTrackIdx = (currentTrackIdx - 1 + trackList.length) % trackList.length;
            }
            loadTrack(currentTrackIdx);
            if (isPlaying) playTrack();
        }
    }

    function nextTrack(isAutoEnd = false) {
        if (isAutoEnd && repeatMode === 'one') {
            // Loop single track
            audio.currentTime = 0;
            playTrack();
            return;
        }

        if (shuffleMode) {
            currentTrackIdx = getRandomTrackIndex();
        } else {
            // Loop behavior on reaching the end of playlist
            if (currentTrackIdx === trackList.length - 1) {
                if (isAutoEnd && repeatMode === 'none') {
                    pauseTrack();
                    audio.currentTime = 0;
                    return;
                }
            }
            currentTrackIdx = (currentTrackIdx + 1) % trackList.length;
        }
        loadTrack(currentTrackIdx);
        if (isPlaying) playTrack();
    }

    function getRandomTrackIndex() {
        if (trackList.length <= 1) return 0;
        let randIdx;
        do {
            randIdx = Math.floor(Math.random() * trackList.length);
        } while (randIdx === currentTrackIdx);
        return randIdx;
    }

    // Toggle Shuffle Mode
    shuffleBtn.addEventListener('click', () => {
        shuffleMode = !shuffleMode;
        shuffleBtn.classList.toggle('active', shuffleMode);
    });

    // Toggle Repeat Modes (none -> all -> one -> none)
    repeatBtn.addEventListener('click', () => {
        if (repeatMode === 'none') {
            repeatMode = 'all';
            repeatBtn.classList.add('active');
            repeatBtn.setAttribute('title', 'Repeat All Mode');
            // Change repeat icon style if needed or add badges, here we just style active
            repeatBtn.innerHTML = '<i data-lucide="repeat"></i>';
        } else if (repeatMode === 'all') {
            repeatMode = 'one';
            repeatBtn.classList.add('active');
            repeatBtn.setAttribute('title', 'Repeat One Mode');
            // Visual badge/style indicating looping single
            repeatBtn.innerHTML = '<i data-lucide="repeat-1"></i>';
        } else {
            repeatMode = 'none';
            repeatBtn.classList.remove('active');
            repeatBtn.setAttribute('title', 'Repeat Off');
            repeatBtn.innerHTML = '<i data-lucide="repeat"></i>';
        }
        lucide.createIcons();
    });

    // ----------------------------------------------------------------------
    // 7. Interactive Timeline Progress Bar Seeking
    // ----------------------------------------------------------------------
    
    // Formatting time strings (MM:SS)
    function formatTime(seconds) {
        if (isNaN(seconds) || seconds === null) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    // Update progress bar UI on playback update
    audio.addEventListener('timeupdate', () => {
        if (audio.duration) {
            const current = audio.currentTime;
            const duration = audio.duration;
            const percentage = (current / duration) * 100;
            
            progressSlider.value = percentage;
            progressFill.style.width = `${percentage}%`;
            currentTimeEl.textContent = formatTime(current);
            totalDurationEl.textContent = formatTime(duration);
        }
    });

    // Update total duration once audio loads metadata
    audio.addEventListener('loadedmetadata', () => {
        totalDurationEl.textContent = formatTime(audio.duration);
    });

    // Handle user manual seeking on range input
    progressSlider.addEventListener('input', () => {
        if (audio.duration) {
            const percentage = progressSlider.value;
            const seekTime = (percentage / 100) * audio.duration;
            
            progressFill.style.width = `${percentage}%`;
            currentTimeEl.textContent = formatTime(seekTime);
        }
    });

    progressSlider.addEventListener('change', () => {
        if (audio.duration) {
            const percentage = progressSlider.value;
            audio.currentTime = (percentage / 100) * audio.duration;
        }
    });

    // Bubble Tooltip seeking indicator
    progressSlider.addEventListener('mousemove', (e) => {
        if (audio.duration) {
            const rect = progressSlider.getBoundingClientRect();
            const posX = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (posX / rect.width) * 100));
            const hoverTime = (percentage / 100) * audio.duration;
            
            progressTooltip.textContent = formatTime(hoverTime);
            progressTooltip.style.left = `${posX}px`;
        }
    });

    // Auto-advance song queue on finish
    audio.addEventListener('ended', () => {
        nextTrack(true);
    });

    // ----------------------------------------------------------------------
    // 8. Volume slider and mute controller
    // ----------------------------------------------------------------------
    function updateVolumeUI() {
        const val = volumeSlider.value;
        volumeFill.style.width = `${val}%`;
        
        // Style Icon dynamically depending on sound levels
        if (isMuted || val == 0) {
            volumeIcon.setAttribute('data-lucide', 'volume-x');
        } else if (val < 30) {
            volumeIcon.setAttribute('data-lucide', 'volume');
        } else if (val < 70) {
            volumeIcon.setAttribute('data-lucide', 'volume-1');
        } else {
            volumeIcon.setAttribute('data-lucide', 'volume-2');
        }
        lucide.createIcons();
    }

    volumeSlider.addEventListener('input', () => {
        const val = volumeSlider.value;
        audio.volume = val / 100;
        isMuted = val == 0;
        updateVolumeUI();
    });

    muteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        if (isMuted) {
            preMuteVolume = audio.volume;
            audio.volume = 0;
            volumeSlider.value = 0;
        } else {
            audio.volume = preMuteVolume;
            volumeSlider.value = preMuteVolume * 100;
        }
        updateVolumeUI();
    });

    // ----------------------------------------------------------------------
    // 9. Premium Favorites Local Storage Persistence
    // ----------------------------------------------------------------------
    function saveFavorites() {
        localStorage.setItem('aethera_favorites', JSON.stringify(favorites));
        renderPlaylist();
    }

    favoriteToggle.addEventListener('click', () => {
        const activeTrack = trackList[currentTrackIdx];
        const favIdx = favorites.indexOf(activeTrack.id);
        
        if (favIdx === -1) {
            favorites.push(activeTrack.id);
            favoriteToggle.classList.add('active');
        } else {
            favorites.splice(favIdx, 1);
            favoriteToggle.classList.remove('active');
        }
        
        saveFavorites();
    });

    // Sidebar navigation toggling filters
    navFavorites.addEventListener('click', (e) => {
        e.preventDefault();
        showFavoritesOnly = !showFavoritesOnly;
        
        navFavorites.classList.toggle('active', showFavoritesOnly);
        const discoverTab = document.querySelector('.nav-item:first-child');
        
        if (showFavoritesOnly) {
            discoverTab.classList.remove('active');
        } else {
            discoverTab.classList.add('active');
        }
        
        renderPlaylist();
    });

    document.querySelector('.nav-item:first-child').addEventListener('click', (e) => {
        e.preventDefault();
        showFavoritesOnly = false;
        navFavorites.classList.remove('active');
        e.currentTarget.classList.add('active');
        renderPlaylist();
    });

    // ----------------------------------------------------------------------
    // 10. Web Audio API Canvas spectrum analyzer visualizer
    // ----------------------------------------------------------------------
    function initAudioContext() {
        if (audioContextInitialized) return;

        try {
            // Polyfill standard WebAudio Context
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            
            // Create Audio Analyser Node
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256; // 128 spectrum frequency bins
            
            // Link raw HTML Audio tag source
            sourceNode = audioCtx.createMediaElementSource(audio);
            
            // Route node streams: Source -> Analyser -> Output speakers
            sourceNode.connect(analyser);
            analyser.connect(audioCtx.destination);
            
            audioContextInitialized = true;
            visualizerStatusEl.textContent = "HiFi Rendering Engine Active";
            
            // Initialize visualizer render loop
            if (visualizerEnabled) {
                renderVisualizer();
            }
        } catch (e) {
            console.error("Web Audio API could not initialize.", e);
            visualizerStatusEl.textContent = "Standard Audio Fallback";
        }
    }

    // Toggle Visualizer Overlay
    toggleVisualizerBtn.addEventListener('click', () => {
        visualizerEnabled = !visualizerEnabled;
        toggleVisualizerBtn.classList.toggle('active', visualizerEnabled);
        
        if (visualizerEnabled) {
            visualizerCanvas.classList.add('active');
            if (audioContextInitialized) {
                renderVisualizer();
            }
        } else {
            visualizerCanvas.classList.remove('active');
            cancelAnimationFrame(animationFrameId);
            const ctx = visualizerCanvas.getContext('2d');
            ctx.clearRect(0, 0, visualizerCanvas.width, visualizerCanvas.height);
        }
    });

    // Start Visualizer active on load
    visualizerCanvas.classList.add('active');
    toggleVisualizerBtn.classList.add('active');

    // Spectrum Animation Loop
    function renderVisualizer() {
        if (!visualizerEnabled || !audioContextInitialized) return;
        
        const ctx = visualizerCanvas.getContext('2d');
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        // Dynamically adjust high-definition canvas pixel ratios
        const resizeCanvas = () => {
            const rect = visualizerCanvas.getBoundingClientRect();
            if (visualizerCanvas.width !== rect.width || visualizerCanvas.height !== rect.height) {
                visualizerCanvas.width = rect.width;
                visualizerCanvas.height = rect.height;
            }
        };

        function draw() {
            animationFrameId = requestAnimationFrame(draw);
            resizeCanvas();
            
            const width = visualizerCanvas.width;
            const height = visualizerCanvas.height;
            
            // Fetch frequency amplitudes
            analyser.getByteFrequencyData(dataArray);
            
            ctx.clearRect(0, 0, width, height);

            // Fetch dynamic primary and secondary gradients from system theme Variables
            const color1 = getComputedStyle(document.documentElement).getPropertyValue('--bg-accent-1').trim();
            const color2 = getComputedStyle(document.documentElement).getPropertyValue('--bg-accent-2').trim();
            
            // Render styled circular spectrum or bar chart.
            // Let's paint glowing, curved neon bars on bottom and top!
            const barWidth = (width / bufferLength) * 1.5;
            let barHeight;
            let x = 0;
            
            // Circular / Overlay ambient glow style rendering
            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * (height * 0.45);
                
                // Neon glow styling
                const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
                gradient.addColorStop(0, color1);
                gradient.addColorStop(1, color2);
                
                ctx.fillStyle = gradient;
                
                // Add high premium neon shadows
                ctx.shadowBlur = 10;
                ctx.shadowColor = color2;
                
                // Draw rounded bottom frequency bars
                ctx.beginPath();
                ctx.roundRect(x, height - barHeight, barWidth - 4, barHeight, [6, 6, 0, 0]);
                ctx.fill();
                
                // Reflective upper mirror visualizer (symmetric touch)
                ctx.globalAlpha = 0.15;
                ctx.shadowBlur = 0;
                ctx.beginPath();
                ctx.roundRect(x, 0, barWidth - 4, barHeight * 0.5, [0, 0, 4, 4]);
                ctx.fill();
                ctx.globalAlpha = 1.0;
                
                x += barWidth;
            }
        }
        
        draw();
    }

    // Keyboard controls support
    window.addEventListener('keydown', (e) => {
        if (document.activeElement.tagName === 'INPUT') return; // Ignore if searching
        
        if (e.code === 'Space') {
            e.preventDefault();
            togglePlayPause();
        } else if (e.code === 'ArrowRight') {
            nextTrack();
        } else if (e.code === 'ArrowLeft') {
            prevTrack();
        }
    });

    // Instantly filter as user types inside the search box
    searchInput.addEventListener('input', () => {
        renderPlaylist();
    });

    // ----------------------------------------------------------------------
    // 11. Core Event Listeners
    // ----------------------------------------------------------------------
    playBtn.addEventListener('click', togglePlayPause);
    prevBtn.addEventListener('click', prevTrack);
    nextBtn.addEventListener('click', nextTrack);

    // Initial setup
    initPlayer();
});
