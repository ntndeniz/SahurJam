// Asset yöneticisi
// Kendi görsellerini eklemek istersen buradaki yolları (src) değiştirebilirsin.
// Görseller yüklenemezse veya boş bırakılırsa oyun otomatik olarak kod ile çizim (Canvas API) yapmaya devam eder.

const Assets = {
    // Kendi assetlerini buraya girebilirsin. Örn: "assets/benim_karakterim.png"
    paths: {
        player: "assets/mavi.png",       // Oyuncu görseli (Mavi)
        player2: "assets/yeşil.png",     // Oyuncu 2 görseli (Yeşil)
        enemyRed: "assets/kırmızı.png",  // Bot görseli (Kırmızı)
        enemyPurple: "assets/mor.png",   // Bot görseli (Mor)
        bomb: "assets/bomba-Photoroom.png",         // Bomba (Yemek) görseli
        powerupScore: "assets/kitap-Photoroom.png", 
        powerupSpeed: "assets/su-Photoroom.png", 
        powerupBombCount: "assets/pide-Photoroom.png", 
        powerupBombPower: "assets/hurma-Photoroom.png",  
        powerupBombFuse: "assets/Zeytin-Photoroom.png",
        audioBomb: "assets/bmmmbbb.mp3",
        audioEat: "assets/yemeek.mp3",
        audioMenu: "assets/açılışş.mp3",
        audioClick: "assets/buton.mp3",
        audioGame: "assets/genel.mp3",
        audioGameOver: "assets/freesound_community-game-over-arcade-6435.mp3",
        audioWin: "assets/freesound_community-goodresult-82807.mp3"
    },
    
    images: {},
    isLoaded: false,
    
    load: function(callback) {
        let loadedCount = 0;
        const keys = Object.keys(this.paths);
        const total = keys.length;
        
        if (total === 0) {
            this.isLoaded = true;
            if (callback) callback();
            return;
        }

        const checkDone = () => {
            loadedCount++;
            if (loadedCount === total) {
                this.isLoaded = true;
                if (callback) callback();
            }
        };

        keys.forEach(key => {
            const path = this.paths[key];
            if (path !== "") {
                const isAudio = path.endsWith('.mp3') || path.endsWith('.wav');
                
                if (isAudio) {
                    const audio = new Audio();
                    audio.src = path;
                    audio.oncanplaythrough = () => {
                        this.images[key] = audio; // Sesleri de 'images' içinde tutabiliriz ya da genel bir storage
                        checkDone();
                    };
                    audio.onerror = () => {
                        console.warn(`Ses yüklenemedi: ${path}`);
                        checkDone();
                    };
                } else {
                    const img = new Image();
                    img.src = path;
                    img.onload = () => {
                        this.images[key] = img;
                        checkDone();
                    };
                    img.onerror = () => {
                        console.warn(`Görsel yüklenemedi: ${path}. Varsayılan çizim kullanılacak.`);
                        checkDone();
                    };
                }
            } else {
                checkDone();
            }
        });
    },

    // Herhangi bir yere çizdirirken bu fonksiyonu çağırabiliriz
    // Örnek: if (Assets.has('player')) ctx.drawImage(Assets.get('player'), x, y);
    has: function(key) {
        return this.images[key] !== undefined;
    },

    get: function(key) {
        return this.images[key];
    }
};
