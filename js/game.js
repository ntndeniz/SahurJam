class Game {
    constructor() {
        console.log("Game constructor started");
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;

        this.lastTime = 0;
        this.dt = 0;

        this.isRunning = false;

        // Game Entities
        this.mode = '1p'; // '1p' or '2p'
        this.players = [];
        this.enemies = [];
        this.bombs = [];
        this.explosions = [];
        this.powerups = [];

        this.menuMusic = null;
        this.menuMusicStarted = false;

        // Web Audio API for low-latency SFX
        this.audioCtx = null;
        this.soundBuffers = {};

        // Audio Settings
        this.settings = {
            musicVolume: 0.5,
            gameMusicVolume: 0.5,
            bombVolume: 0.7,
            eatVolume: 0.8,
            theme: 'day' // 'day' (mod1) or 'night' (mod2)
        };

        this.gameMusic = null;

        this.bindEvents();
        this.state = 'menu'; // 'menu', 'playing', 'gameover'

        // UI Elements
        this.overlay = document.getElementById('overlay');
        this.overlayTitle = document.getElementById('overlay-title');
        this.overlayText = document.getElementById('overlay-text');
        this.bindEvents();
    }

    bindEvents() {
        // Overlay (Game Over)
        document.getElementById('restart-btn').addEventListener('click', () => {
            document.getElementById('overlay').classList.add('hidden');
            this.showMenuScreen('main');
            document.getElementById('main-menu').classList.remove('hidden');
            if (this.gameMusic) {
                this.gameMusic.pause();
                this.gameMusic.currentTime = 0;
            }
        });

        document.getElementById('play-again-btn').addEventListener('click', () => {
            document.getElementById('overlay').classList.add('hidden');
            this.start();
        });

        // --- Ana Menü Navigasyonu ---

        // 1. Ekran: Başlat / Ayarlar
        document.getElementById('btn-play-trigger').addEventListener('click', () => {
            this.showMenuScreen('mode');
        });

        document.getElementById('btn-rules-trigger').addEventListener('click', () => {
            this.showMenuScreen('rules');
        });

        document.getElementById('btn-settings-trigger').addEventListener('click', () => {
            this.showMenuScreen('settings');
        });

        // 2. Ekran: Mod Seçimi
        document.getElementById('btn-1p').addEventListener('click', () => {
            this.mode = '1p';
            this.showMenuScreen('names');
        });

        document.getElementById('btn-2p').addEventListener('click', () => {
            this.mode = '2p';
            this.showMenuScreen('names');
        });

        document.getElementById('btn-mode-back').addEventListener('click', () => {
            this.showMenuScreen('main');
        });

        // 3. Ekran: İsim Girişi
        document.getElementById('btn-names-back').addEventListener('click', () => {
            this.showMenuScreen('mode');
        });

        document.getElementById('btn-start-game').addEventListener('click', () => {
            this.start();
        });

        // Diğer: Ayarlar Geri
        document.getElementById('btn-settings-back').addEventListener('click', () => {
            this.showMenuScreen('main');
        });

        // Ses Ayarları Dinleyicileri
        document.getElementById('volume-music').addEventListener('input', (e) => {
            this.settings.musicVolume = parseFloat(e.target.value);
            if (this.menuMusic) {
                this.menuMusic.volume = this.settings.musicVolume;
            }
        });

        document.getElementById('volume-game-music').addEventListener('input', (e) => {
            this.settings.gameMusicVolume = parseFloat(e.target.value);
            if (this.gameMusic) {
                this.gameMusic.volume = this.settings.gameMusicVolume;
            }
        });

        document.getElementById('volume-bomb').addEventListener('input', (e) => {
            this.settings.bombVolume = parseFloat(e.target.value);
        });

        document.getElementById('volume-eat').addEventListener('input', (e) => {
            this.settings.eatVolume = parseFloat(e.target.value);
        });

        document.getElementById('theme-select').addEventListener('change', (e) => {
            this.setTheme(e.target.value);
        });

        document.getElementById('btn-rules-back').addEventListener('click', () => {
            this.showMenuScreen('main');
        });

        // Autoplay engelini aşmak için ilk tıklandığında veya yüklendiğinde müziği başlat
        const startMenuMusic = () => {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }

            if (!this.menuMusicStarted) {
                if (!this.menuMusic) {
                    this.menuMusic = new Audio("assets/açılışş.mp3");
                    this.menuMusic.loop = true;
                    this.menuMusic.volume = 0.5;
                }
                this.menuMusic.play()
                    .then(() => {
                        this.menuMusicStarted = true;
                    })
                    .catch(e => {
                        console.log("Müzik otomatik başlatılamadı, etkileşim bekleniyor...");
                    });
            }
        };

        // Hem hemen dene, hem de etkileşim bekle
        startMenuMusic();
        document.addEventListener('click', startMenuMusic, { once: true });
        document.addEventListener('keydown', startMenuMusic, { once: true });
        document.addEventListener('pointerdown', startMenuMusic, { once: true });

        // Ana menüdeki tüm butonlara tıklama sesi ekle
        document.getElementById('main-menu').addEventListener('mousedown', (e) => {
            const btn = e.target.closest('.game-btn, .back-link');
            if (btn) {
                this.playLowLatencySound("assets/buton.mp3", 0.6);
            }
        });

        // Klavye Kontrolleri
        window.addEventListener('keydown', (e) => {
            this.players.forEach(p => p.handleKey(e, true));
        });
        window.addEventListener('keyup', (e) => {
            this.players.forEach(p => p.handleKey(e, false));
        });
    }

    showMenuScreen(screenName) {
        // Tüm ekranları gizle
        const screens = document.querySelectorAll('.menu-screen');
        screens.forEach(s => s.classList.add('hidden'));

        // Menüdeyken HUD'u gizle
        const hud = document.getElementById('hud-left');
        if (hud) hud.classList.add('hidden');

        // Hedef ekranı göster
        const target = document.getElementById(`menu-screen-${screenName}`);
        if (target) {
            target.classList.remove('hidden');

            // Eğer isim giriş ekranıysa mod'a göre inputları ayarla
            if (screenName === 'names') {
                const p2Group = document.getElementById('input-group-p2');
                p2Group.style.display = (this.mode === '2p') ? 'flex' : 'none';
            }
        }
    }

    playLowLatencySound(path, volume = 0.7) {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        const playBuffer = (buffer) => {
            const source = this.audioCtx.createBufferSource();
            const gainNode = this.audioCtx.createGain();
            source.buffer = buffer;
            gainNode.gain.value = volume;
            source.connect(gainNode);
            gainNode.connect(this.audioCtx.destination);
            source.start(0);
        };

        // Eğer daha önce yüklenmişse buffer'dan çal
        if (this.soundBuffers[path]) {
            playBuffer(this.soundBuffers[path]);
            return;
        }

        // Değilse yükle ve çal
        fetch(path)
            .then(response => response.arrayBuffer())
            .then(data => this.audioCtx.decodeAudioData(data))
            .then(buffer => {
                this.soundBuffers[path] = buffer;
                playBuffer(buffer);
            })
            .catch(e => console.warn("Düşük gecikmeli ses çalma hatası:", e));
    }

    start() {
        console.log("Game.start called with mode:", this.mode);

        // Menü müziğini durdur
        if (this.menuMusic) {
            this.menuMusic.pause();
            this.menuMusic.currentTime = 0;
        }

        // Oyun müziğini başlat
        if (!this.gameMusic) {
            this.gameMusic = new Audio("assets/genel.mp3");
            this.gameMusic.loop = true;
        }
        this.gameMusic.volume = this.settings.gameMusicVolume;
        this.gameMusic.play().catch(e => console.log("Oyun müziği başlatılamadı:", e));

        // Isimleri al
        this.p1Name = document.getElementById('p1-name-input').value.trim() || (this.mode === '1p' ? "Davulcu" : "Oyuncu 1");
        this.p2Name = document.getElementById('p2-name-input').value.trim() || "Oyuncu 2";

        document.getElementById('main-menu').classList.add('hidden');
        this.showMenuScreen('main');

        Assets.load(() => {
            console.log("Assets loaded, initializing level");
            this.initLevel();
        });
    }

    initLevel() {
        this.isRunning = false;
        this.enemies = [];
        this.explosions = [];
        this.players = [];
        this.bombs = [];
        this.powerups = [];

        // Sol HUD'u görünür yap
        const hud = document.getElementById('hud-left');
        if (hud) hud.classList.remove('hidden');
        
        const overlay = document.getElementById('overlay');
        if (overlay) overlay.classList.add('hidden');

        // Initialize Map
        this.map = new GameMap(this);
        this.map.generate();

        // Player 1 at top-left
        const p1Controls = {
            up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], bomb: ['Space']
        };
        this.players.push(new Player(this, 0, 0, false, p1Controls, 1));

        if (this.mode === '2p') {
            // Player 2 at bottom-right
            const p2Controls = {
                up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], bomb: ['Enter']
            };
            this.players.push(new Player(this, this.map.cols - 1, this.map.rows - 1, false, p2Controls, 2));

        } else {
            // 1P mode: Add 3 enemies at the other corners
            this.enemies.push(new Enemy(this, this.map.cols - 2, 1, 0));
            this.enemies.push(new Enemy(this, 1, this.map.rows - 2, 1));
            this.enemies.push(new Enemy(this, this.map.cols - 2, this.map.rows - 2, 2));
        }

        this.lastTime = performance.now();
        this.isRunning = true;
        this.state = 'playing';
        this.updateHUD();
        requestAnimationFrame((time) => this.loop(time));
    }

    loop(time) {
        if (!this.isRunning) return;
        this.dt = (time - this.lastTime) / 1000;
        if (this.dt > 0.1) this.dt = 0.1;
        this.lastTime = time;
        this.update(this.dt);
        this.draw();
        requestAnimationFrame((time) => this.loop(time));
    }

    update(dt) {
        if (!this.isRunning) return;

        this.players.forEach(p => p.update(dt));
        this.enemies.forEach(e => e.update(dt));
        this.bombs.forEach(b => b.update(dt));
        this.powerups.forEach(p => p.update(dt));

        // Skor Galibiyet Şartı
        this.players.forEach(p => {
            if (p.score >= 2000 && this.state === 'playing') {
                const name = p.colorId === 1 ? (this.p1Name || "Davulcu") : (this.p2Name || "Oyuncu 2");
                this.gameOver(`Muhteşem! ${name} 2000 Sevap puanına ulaştı ve iftarı hak etti!`, true);
            }
        });

        // Update explosions
        if (this.explosions) {
            for (let i = this.explosions.length - 1; i >= 0; i--) {
                this.explosions[i].time -= dt;
                if (this.explosions[i].time <= 0) {
                    this.explosions.splice(i, 1);
                }
            }
        }
        this.updateHUD();
    }

    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        if (this.map) this.map.draw(this.ctx);
        this.powerups.forEach(p => p.draw(this.ctx));
        this.bombs.forEach(b => b.draw(this.ctx));
        this.players.forEach(p => p.draw(this.ctx));
        this.enemies.forEach(e => e.draw(this.ctx));

        // Draw explosions
        if (this.explosions) {
            this.ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
            this.ctx.shadowColor = '#facc15';
            this.ctx.shadowBlur = 15;
            for (let ex of this.explosions) {
                const ts = this.map.tileSize;
                const progress = 1 - (ex.time / ex.maxTime);
                const size = ts * (0.5 + Math.sin(progress * Math.PI) * 0.5);
                this.ctx.save();
                this.ctx.translate(ex.x + ts / 2, ex.y + ts / 2);
                this.ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const angle = (i * Math.PI) / 4;
                    const r = i % 2 === 0 ? size : size / 2;
                    this.ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
                }
                this.ctx.closePath();
                this.ctx.fill();
                this.ctx.restore();
            }
            this.ctx.shadowBlur = 0;
        }

        this.bombs = this.bombs.filter(e => !e.toDelete);
        this.powerups = this.powerups.filter(e => !e.toDelete);

        // Check game over
        if (this.state === 'playing') {
            const isP1Alive = this.players.some(p => p.colorId === 1 && p.hp > 0);
            if (this.mode === '2p') {
                const isP2Alive = this.players.some(p => p.colorId === 2 && p.hp > 0);
                if (!isP1Alive && !isP2Alive) {
                    this.gameOver("Berabere! İkiniz de iftarı kaçırdınız.", false);
                } else if (!isP1Alive) {
                    this.gameOver(`${this.p2Name || "Oyuncu 2"} Kazandı!`, true);
                } else if (!isP2Alive) {
                    this.gameOver(`${this.p1Name || "Davulcu"} Kazandı!`, true);
                }
            } else {
                if (!isP1Alive) {
                    this.gameOver("Olamaz! Davulcu iftarı kaçırdı.", false);
                } else if (this.enemies.length === 0) {
                     this.gameOver(`${this.p1Name || "Davulcu"} Kazandı! Tüm rakipler elendi.`, true);
                }
            }
        }
    }

    updateHUD() {
        if (this.state !== 'playing' && this.state !== 'gameover') return;
        const hudLeft = document.getElementById('hud-left');
        if (hudLeft) hudLeft.classList.remove('hidden');

        // P1
        const hudP1 = document.getElementById('hud-p1');
        if (hudP1) hudP1.classList.remove('hidden');

        const p1 = this.players.find(p => p.colorId === 1);
        const nameP1 = document.getElementById('hud-name-p1');
        const scoreP1 = document.getElementById('hud-score-p1');
        const heartsP1 = document.getElementById('hearts-p1');
        if (nameP1) nameP1.innerText = this.p1Name || "Davulcu";
        if (p1) {
            if (scoreP1) scoreP1.innerText = `Sevap: ${p1.score}`;
            this.updateHearts(heartsP1, p1.hp);
        } else {
            this.updateHearts(heartsP1, 0);
        }

        // P2
        const hudP2 = document.getElementById('hud-p2');
        if (this.mode === '2p') {
            if (hudP2) hudP2.classList.remove('hidden');
            const p2 = this.players.find(p => p.colorId === 2);
            const nameP2 = document.getElementById('hud-name-p2');
            const scoreP2 = document.getElementById('hud-score-p2');
            const heartsP2 = document.getElementById('hearts-p2');
            if (nameP2) nameP2.innerText = this.p2Name || "Oyuncu 2";
            if (p2) {
                if (scoreP2) scoreP2.innerText = `Sevap: ${p2.score}`;
                this.updateHearts(heartsP2, p2.hp);
            } else {
                this.updateHearts(heartsP2, 0);
            }
        } else if (hudP2) hudP2.classList.add('hidden');

        // Enemies
        for (let i = 0; i < 3; i++) {
            const e = this.enemies.find(en => en.botIndex === i);
            const hudE = document.getElementById(`hud-e${i}`);
            const heartsE = document.getElementById(`hearts-e${i}`);
            const scoreE = document.getElementById(`hud-score-e${i}`);

            if (this.mode === '1p') {
                if (hudE) hudE.classList.remove('hidden');
                if (e) {
                    if (scoreE) scoreE.innerText = `Sevap: ${e.score}`;
                    this.updateHearts(heartsE, e.hp);
                } else {
                    this.updateHearts(heartsE, 0);
                }
            } else if (hudE) hudE.classList.add('hidden');
        }
    }

    updateHearts(container, hp) {
        if (!container) return;
        container.innerHTML = '';
        const max = 3;
        for (let i = 0; i < max; i++) {
            const span = document.createElement('span');
            span.className = 'heart' + (i >= hp ? ' lost' : '');
            span.innerText = '❤️';
            container.appendChild(span);
        }
    }

    gameOver(msg, isVictory = false) {
        if (this.state === 'gameover') return;
        this.isRunning = false;
        this.state = 'gameover';
        this.updateHUD();

        if (this.gameMusic) {
            this.gameMusic.pause();
            this.gameMusic.currentTime = 0;
        }

        const soundKey = isVictory ? 'audioWin' : 'audioGameOver';
        if (Assets.has(soundKey)) {
            const overSfx = Assets.get(soundKey).cloneNode();
            overSfx.volume = this.settings.bombVolume;
            overSfx.play().catch(e => { });
        }

        document.getElementById('overlay').classList.remove('hidden');
        const hud = document.getElementById('hud-left');
        if (hud) hud.classList.add('hidden');
        document.getElementById('overlay-title').textContent = isVictory ? "Tebrikler!" : "Oyun Bitti";

        let finalText = msg || "Kaybettin!";
        const p1 = this.players.find(p => p.colorId === 1);
        if (p1) finalText += `\n\nToplanan Sevap Puanı: ${p1.score}`;
        document.getElementById('overlay-text').innerText = finalText;
    }

    triggerPowerupEffect(player, type) {
        let elementId = '';
        if (player.isEnemy) {
            elementId = `hud-e${player.botIndex}`;
        } else {
            elementId = `hud-p${player.colorId}`;
        }

        const el = document.getElementById(elementId);
        if (!el) return;

        const className = `effect-${type}`;
        el.classList.add(className);

        // Önceki zamanlayıcı varsa temizle (aynı özellikten üst üste alınırsa süre sıfırlansın)
        if (el._puTimers && el._puTimers[type]) {
            clearTimeout(el._puTimers[type]);
        }
        if (!el._puTimers) el._puTimers = {};

        const duration = type === 'score' ? 1500 : 10000; // Skor için 1.5sn, diğerleri için 10sn

        el._puTimers[type] = setTimeout(() => {
            el.classList.remove(className);
            delete el._puTimers[type];
        }, duration);
    }

    setTheme(themeName) {
        this.settings.theme = themeName;
        const bgUrl = themeName === 'night' ? 'assets/mod2.png' : 'assets/mod1.png';
        document.body.style.backgroundImage = `url('${bgUrl}')`;
    }
}

window.onload = () => {
    window.gameInstance = new Game();
};
