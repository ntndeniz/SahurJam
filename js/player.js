class Player {
    constructor(game, x, y, isEnemy = false, controls = null, colorId = 1) {
        this.game = game;
        this.width = 44;
        this.height = 44;
        
        // Center in tile
        const ts = game.map.tileSize;
        this.x = x * ts + (ts - this.width) / 2;
        this.y = y * ts + (ts - this.height) / 2;
        
        this.isEnemy = isEnemy;
        this.colorId = colorId; // 1: Blue, 2: Green, Enemy: Red
        
        this.baseSpeed = 130; 
        this.baseBombCount = 1;
        this.baseBombPower = 1; 
        
        this.speed = this.baseSpeed; 
        this.bombCount = this.baseBombCount;
        this.bombPower = this.baseBombPower; 
        
        this.hp = 3;
        this.maxHp = 3;
        this.score = 0; // Sevap Puanı
        this.invulnerableTimer = 0;
        
        this.activeBombs = 0;
        
        this.activeEffects = {
            speed: 0,
            bombCount: 0,
            bombPower: 0,
            bombFuse: 0
        };
        
        this.keys = {
            up: false, down: false, left: false, right: false, bomb: false
        };

        // Configurable controls (default: Arrow keys + Enter if not provided, but we override it)
        this.controls = controls || {
            up: ['ArrowUp', 'KeyW'],
            down: ['ArrowDown', 'KeyS'],
            left: ['ArrowLeft', 'KeyA'],
            right: ['ArrowRight', 'KeyD'],
            bomb: ['Space', 'Enter']
        };
        
        this.direction = 'down'; // animation direction
        this.walkFrame = 0;      // for leg animation
        this.isMoving = false;
        
        // Let game.js handle events globally to avoid duplicating listeners
    }
    
    handleKey(e, isDown) {
        if (this.controls.up.includes(e.code) || this.controls.up.includes(e.key)) this.keys.up = isDown;
        if (this.controls.down.includes(e.code) || this.controls.down.includes(e.key)) this.keys.down = isDown;
        if (this.controls.left.includes(e.code) || this.controls.left.includes(e.key)) this.keys.left = isDown;
        if (this.controls.right.includes(e.code) || this.controls.right.includes(e.key)) this.keys.right = isDown;
        
        if ((this.controls.bomb.includes(e.code) || this.controls.bomb.includes(e.key)) && isDown && !this.keys.bomb) {
            this.keys.bomb = true;
            this.placeBomb();
        } else if ((this.controls.bomb.includes(e.code) || this.controls.bomb.includes(e.key)) && !isDown) {
            this.keys.bomb = false;
        }
    }
    
    update(dt) {
        let dx = 0;
        let dy = 0;
        
        if (this.keys.up) { dy -= this.speed * dt; this.direction = 'up'; }
        if (this.keys.down) { dy += this.speed * dt; this.direction = 'down'; }
        if (this.keys.left) { dx -= this.speed * dt; this.direction = 'left'; }
        if (this.keys.right) { dx += this.speed * dt; this.direction = 'right'; }
        
        if (dx !== 0 && dy !== 0) {
            // Normalize diagonal movement
            const length = Math.sqrt(dx*dx + dy*dy);
            dx = (dx / length) * (this.speed * dt);
            dy = (dy / length) * (this.speed * dt);
        }
        
        this.isMoving = (dx !== 0 || dy !== 0);
        if (this.isMoving) {
            this.walkFrame += dt * 10; // animation speed
        } else {
            this.walkFrame = 0;
        }
        
        this.updateTimers(dt);
        this.move(dx, dy);
    }
    
    updateTimers(dt) {
        if (this.invulnerableTimer > 0) {
            this.invulnerableTimer -= dt;
            if (this.invulnerableTimer < 0) this.invulnerableTimer = 0;
        }
        
        // Aktif yeteneklerin süresini azalt
        if (this.activeEffects.speed > 0) {
            this.activeEffects.speed -= dt;
            if (this.activeEffects.speed <= 0) this.speed = this.baseSpeed;
        }
        if (this.activeEffects.bombCount > 0) {
            this.activeEffects.bombCount -= dt;
            if (this.activeEffects.bombCount <= 0) this.bombCount = this.baseBombCount;
        }
        if (this.activeEffects.bombPower > 0) {
            this.activeEffects.bombPower -= dt;
            if (this.activeEffects.bombPower <= 0) this.bombPower = this.baseBombPower;
        }
        if (this.activeEffects.bombFuse > 0) {
            this.activeEffects.bombFuse -= dt;
            if (this.activeEffects.bombFuse < 0) this.activeEffects.bombFuse = 0;
        }
    }
    
    move(dx, dy) {
        const threshold = 5; // allow passing if blocked by < 5px
        
        if (dx !== 0 && !this.checkCollision(this.x + dx, this.y)) {
            this.x += dx;
        } else if (dx !== 0) {
            // Corner smoothing vertically
        }
        
        if (dy !== 0 && !this.checkCollision(this.x, this.y + dy)) {
            this.y += dy;
        } else if (dy !== 0) {
            // Corner smoothing horizontally
        }
        
        // Pick up powerups
        this.checkPowerups();
    }
    
    checkCollision(newX, newY) {
        const ts = this.game.map.tileSize;
        const pad = 2; // collision padding
        
        const left = Math.floor((newX + pad) / ts);
        const right = Math.floor((newX + this.width - pad) / ts);
        const top = Math.floor((newY + pad) / ts);
        const bottom = Math.floor((newY + this.height - pad) / ts);
        
        if (left < 0 || right >= this.game.map.cols || top < 0 || bottom >= this.game.map.rows) {
            return true;
        }
        
        for (let y = top; y <= bottom; y++) {
            for (let x = left; x <= right; x++) {
                if (this.game.map.grid[y][x] > 0) {
                    return true;
                }
            }
        }
        
        // Bomb collision check (unless player is standing exactly on the bomb)
        for (let b of this.game.bombs) {
            const bx = b.gridX * ts;
            const by = b.gridY * ts;
            
            // Check box overlap
            if (newX + this.width - pad > bx && newX + pad < bx + ts &&
                newY + this.height - pad > by && newY + pad < by + ts) {
                // If player is already colliding with this bomb at current position, let them walk out
                if (this.x + this.width - pad > bx && this.x + pad < bx + ts &&
                    this.y + this.height - pad > by && this.y + pad < by + ts) {
                    continue; // Skip collision so player isn't stuck inside newly placed bomb
                }
                return true;
            }
        }
        
        return false;
    }
    
    addScore(points) {
        this.score += points;
        
        // UI Animasyonu için
        let scoreElId = null;
        if (!this.isEnemy && this.colorId === 1) scoreElId = 'score-p1';
        else if (!this.isEnemy && this.colorId === 2) scoreElId = 'score-p2';
        else if (this.isEnemy && this.botIndex !== undefined) scoreElId = `score-e${this.botIndex}`;
        
        if (scoreElId) {
            const scoreEl = document.getElementById(scoreElId);
            if (scoreEl) {
                // Sadece class atıp CSS ile ufak bir pop efekti verebiliriz veya direkt geçelim.
                scoreEl.style.color = '#fff';
                if (this._scoreTimeout) clearTimeout(this._scoreTimeout);
                this._scoreTimeout = setTimeout(() => {
                    scoreEl.style.color = 'var(--gold)';
                }, 150);
            }
        }
    }

    checkPowerups() {
        const hitPad = -5; // Easier to collect
        for (let i = this.game.powerups.length - 1; i >= 0; i--) {
            let p = this.game.powerups[i];
            if (this.x < p.x + p.width - hitPad && this.x + this.width > p.x + hitPad &&
                this.y < p.y + p.height - hitPad && this.y + this.height > p.y + hitPad) {
                
                // Ses efektini oynat
                if (Assets.has('audioEat')) {
                    const sfx = Assets.get('audioEat').cloneNode();
                    const sfxVol = this.game.settings ? this.game.settings.eatVolume : 1.0;
                    sfx.volume = sfxVol;
                    sfx.play().catch(e => {});
                }

                // Collect powerup (10 saniye aktiflik süresi)
                const DURATION = 10;
                
                if (p.type === 'speed') {
                    this.speed = this.baseSpeed + 40;
                    this.activeEffects.speed = DURATION;
                    this.game.triggerPowerupEffect(this, 'speed');
                } else if (p.type === 'bombCount') {
                    this.bombCount = this.baseBombCount + 1;
                    this.activeEffects.bombCount = DURATION;
                    this.game.triggerPowerupEffect(this, 'bombCount');
                } else if (p.type === 'bombPower') {
                    this.bombPower = this.baseBombPower + 1;
                    this.activeEffects.bombPower = DURATION;
                    this.game.triggerPowerupEffect(this, 'bombPower');
                } else if (p.type === 'bombFuse') {
                    this.activeEffects.bombFuse = DURATION; 
                    this.game.triggerPowerupEffect(this, 'bombFuse');
                } else if (p.type === 'score') {
                    this.addScore(50);
                    this.game.triggerPowerupEffect(this, 'score');
                }
                
                this.addScore(10);
                this.game.powerups.splice(i, 1);
            }
        }
    }
    
    placeBomb() {
        if (this.activeBombs >= this.bombCount) return;
        
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const ts = this.game.map.tileSize;
        
        const gridX = Math.floor(cx / ts);
        const gridY = Math.floor(cy / ts);
        
        const alreadyBomb = this.game.bombs.some(b => b.gridX === gridX && b.gridY === gridY);
        if (alreadyBomb) return;
        
        this.activeBombs++;
        
        const bomb = new Bomb(this.game, this, gridX, gridY, this.bombPower);
        this.game.bombs.push(bomb);
    }
    
    die() {
        if (this.invulnerableTimer > 0 || this.hp <= 0) return; 
        
        this.hp -= 1; // 1 can gider
        if (this.hp > 0) {
            this.invulnerableTimer = 1.0; 
            if (this.game.updateHUD) this.game.updateHUD(); // HUD'u anında güncelle
            return; 
        }
        
        this.hp = 0;
        if (this.game.updateHUD) this.game.updateHUD(); 
        
        if (this.isEnemy) {
            this.game.enemies = this.game.enemies.filter(e => e !== this);
        } else {
            this.game.players = this.game.players.filter(p => p !== this);
            
            // Eğer 1p moduysa oyun direkt bitsin
            // Eğer 2p moduysa son kalan kazanır veya ikisi de ölürse berabere biter
            if (this.game.players.length === 0 || this.game.mode === '1p') {
                this.game.gameOver();
            } else if (this.game.mode === '2p' && this.game.players.length === 1) {
                // Wait a tiny bit then show game over (win)
                setTimeout(() => this.game.gameOver(), 1000);
            }
        }
    }
    
    draw(ctx) {
        // Hasar yeme halinde yanıp sönme efekti (Blink effect)
        if (this.invulnerableTimer > 0) {
            if (Math.floor(this.invulnerableTimer * 10) % 2 === 0) return; 
        }

        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        
        // Eğer kullanıcı kendi asset'ini eklemişse onu çiz, eklememişse kodla çiz.
        let assetName = '';
        if (this.isEnemy) {
            if (this.botIndex === 0) assetName = 'enemyRed';
            else if (this.botIndex === 1) assetName = 'enemyPurple';
            else assetName = 'player2'; // Alt. green for 3rd bot
        } else {
            assetName = this.colorId === 2 ? 'player2' : 'player';
        }

        if (Assets.has(assetName)) {
            const img = Assets.get(assetName);
            // Karakter yönüne göre basit çevirme vs eklenebilir ama top-down için direkt çizelim
            // Yürüyüş animasyonu için hafif zıplama efekti:
            let bounceY = this.isMoving ? Math.abs(Math.sin(this.walkFrame))*3 : 0;
            ctx.drawImage(img, -this.width/2, -this.height/2 - bounceY, this.width, this.height);
            ctx.restore();
            return;
        }

        // --- KOD İLE ÇİZİM (CANVAS FALLBACK) ---
        // Yürüyüş animasyonu zıplaması
        let bounceY = this.isMoving ? Math.abs(Math.sin(this.walkFrame))*3 : 0;
        ctx.translate(0, -bounceY);

        // Ayaklar (Hareketli)
        ctx.fillStyle = '#1e293b'; // Siyah/Koyu gri ayakkabı
        let legOffset = this.isMoving ? Math.sin(this.walkFrame)*5 : 0;
        
        if (this.direction === 'left' || this.direction === 'right') {
            ctx.fillRect(-5 + legOffset, this.height/2 - 4, 10, 8);
            ctx.fillRect(-5 - legOffset, this.height/2 - 4, 10, 8);
        } else {
            ctx.fillRect(-this.width/3 - 4, this.height/2 - 4 + legOffset, 8, 8);
            ctx.fillRect(this.width/3 - 4, this.height/2 - 4 - legOffset, 8, 8);
        }

        // Body (Yelek - Vest)
        if (this.isEnemy) {
            ctx.fillStyle = '#ef4444'; // Düşman kırmızı
        } else if (this.colorId === 2) {
            ctx.fillStyle = '#10b981'; // Oyuncu 2 yeşil
        } else {
            ctx.fillStyle = '#3b82f6'; // Oyuncu 1 mavi
        }
        
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(-this.width/2+2, -this.height/2+5, this.width-4, this.height-14, 4);
        } else {
            ctx.rect(-this.width/2+2, -this.height/2+5, this.width-4, this.height-14);
        }
        ctx.fill();
        
        // Altın yelek işlemeleri
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(-this.width/2+4, -this.height/2+7, this.width-8, this.height-18);
        
        // Head / Fes
        ctx.fillStyle = '#b91c1c'; // Kırmızı Fes
        ctx.beginPath();
        ctx.arc(0, -this.height/2 + 5, 11, Math.PI, 0); // Hat top
        ctx.fill();
        // Fes Püskülü (Tassel)
        ctx.fillStyle = '#fcd34d'; // Altın püskül
        ctx.beginPath();
        ctx.arc(-2, -this.height/2 + 4, 2, 0, Math.PI*2);
        ctx.fill();
        ctx.fillRect(-3, -this.height/2 + 4, 2, 8);
        
        // Yüz (Ten rengi)
        ctx.fillStyle = '#fcd34d'; 
        ctx.beginPath();
        ctx.arc(0, -this.height/2 + 7, 8, 0, Math.PI);
        ctx.fill();
        
        // Bıyık eklentisi (Osmanlı tarzı)
        if (this.direction === 'down') {
            ctx.fillStyle = '#451a03'; // Koyu kahve bıyık
            ctx.beginPath();
            ctx.arc(0, -this.height/2 + 10, 3, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(-6, -this.height/2 + 9, 12, 2);
        }

        // Drum (Davul) in front based on direction
        ctx.fillStyle = '#fef08a'; // Davul rengi
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 2;
        
        if (this.direction === 'down' || this.direction === 'left' || this.direction === 'right') {
            ctx.beginPath();
            ctx.arc(0, this.height/2 - 4, 13, 0, Math.PI*2);
            ctx.fill();
            ctx.stroke();
            
            // Davul ipleri çizgileri
            ctx.beginPath();
            ctx.moveTo(-9, this.height/2 - 13); ctx.lineTo(9, this.height/2 + 5);
            ctx.moveTo(9, this.height/2 - 13); ctx.lineTo(-9, this.height/2 + 5);
            ctx.stroke();

            // Drumsticks (Tokmak) - Vurma animasyonu
            let stickAngle = this.isMoving ? Math.sin(this.walkFrame * 2) * 5 : 0;
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-12 + stickAngle, 0);
            ctx.lineTo(-4, this.height/2 - 4);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(12 - stickAngle, 0);
            ctx.lineTo(4, this.height/2 - 4);
            ctx.stroke();
        }
        
        // Yetenek efekt haleleri (Aura)
        const activeEffectTypes = Object.entries(this.activeEffects).filter(([key, val]) => val > 0);
        
        if (activeEffectTypes.length > 0) {
            ctx.save();
            // Hafif dönme animasyonu için global saati kullanabiliriz veya walkFrame
            const pulse = Math.sin(this.walkFrame * 1.5) * 3;
            
            activeEffectTypes.forEach(([type, time], index) => {
                let color = '#fff';
                switch(type) {
                    case 'speed': color = '#3b82f6'; break;
                    case 'bombPower': color = '#f97316'; break; // Orange like HUD
                    case 'bombCount': color = '#22c55e'; break; // Green like HUD
                    case 'bombFuse': color = '#a855f7'; break; // Purple like HUD
                }
                
                ctx.shadowBlur = 10 + pulse;
                ctx.shadowColor = color;
                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                
                ctx.beginPath();
                // Birden fazla varsa halkaları genişlet
                const radius = 22 + (index * 4) + pulse;
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.stroke();
            });
            ctx.restore();
        }
        
        ctx.restore();
    }
}
