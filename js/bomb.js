class Bomb {
    constructor(game, owner, gridX, gridY, power) {
        this.game = game;
        this.owner = owner;
        this.gridX = gridX;
        this.gridY = gridY;
        this.power = power;
        
        const ts = game.map.tileSize;
        this.x = gridX * ts;
        this.y = gridY * ts;
        this.width = ts;
        this.height = ts;
        
        // Eğer bombFuse alınmışsa süre 1 saniyeye düşer ki çok daha hızlı patlasın
        this.timer = owner.activeEffects && owner.activeEffects.bombFuse > 0 ? 1.0 : 2.5; 
        this.hasExploded = false;
        
        this.pulse = 0; // for breathing animation
    }
    
    update(dt) {
        if (this.hasExploded) return;
        
        this.timer -= dt;
        this.pulse += dt * 5;
        
        if (this.timer <= 0) {
            this.explode();
        }
    }
    
    explode() {
        if (this.hasExploded) return;
        this.hasExploded = true;
        this.owner.activeBombs--;
        
        // Ses efektini oynat
        if (Assets.has('audioBomb')) {
            const sfx = Assets.get('audioBomb').cloneNode();
            sfx.volume = this.game.settings ? this.game.settings.bombVolume : 0.6;
            sfx.play().catch(e => console.warn("Ses oynatılamadı:", e));
        }
        
        const ts = this.game.map.tileSize;
        
        // Find which tiles are affected by explosion
        const explosions = [];
        explosions.push({x: this.gridX, y: this.gridY}); // Center
        
        const explodeDir = (dx, dy) => {
            for (let i = 1; i <= this.power; i++) {
                const nx = this.gridX + dx * i;
                const ny = this.gridY + dy * i;
                
                // Out of bounds
                if (nx < 0 || nx >= this.game.map.cols || ny < 0 || ny >= this.game.map.rows) break;
                
                // Solid wall blocks explosion
                if (this.game.map.grid[ny][nx] === 1) break;
                
                // Empty space allows explosion to continue
                explosions.push({x: nx, y: ny});
                
                // Destructible wall gets destroyed and stops explosion further
                if (this.game.map.grid[ny][nx] === 2) {
                    this.game.map.grid[ny][nx] = 0; // Destroy wooden crate
                    
                    // Rastgele (yüksek şansla - 65%) kutulardan Sevap Point güçlendiricileri çıkar
                    if (Math.random() < 0.65) {
                        this.spawnPowerup(nx, ny);
                    } else {
                        // Bonus score for destroying a crate without getting a powerup
                        this.owner.addScore(5);
                    }
                    break;
                }
                
                // Chain reaction with other bombs
                const otherBomb = this.game.bombs.find(b => !b.hasExploded && b.gridX === nx && b.gridY === ny);
                if (otherBomb) {
                    setTimeout(() => otherBomb.explode(), 100); // slight delay chain reaction
                    break; // stop spreading past bomb
                }
            }
        };
        
        explodeDir(1, 0);
        explodeDir(-1, 0);
        explodeDir(0, 1);
        explodeDir(0, -1);
        
        // Add visual effects
        this.game.explosions = this.game.explosions || [];
        for (let p of explosions) {
            this.game.explosions.push({
                x: p.x * ts, y: p.y * ts, time: 0.5, maxTime: 0.5
            });
            
            // Check entities death
            this.checkEntityInteraction(p.x, p.y);
        }
        
        // Remove from game
        this.game.bombs = this.game.bombs.filter(b => b !== this);
    }
    
    spawnPowerup(gx, gy) {
        const types = ['speed', 'bombCount', 'bombPower', 'score', 'bombFuse'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.game.powerups.push(new Powerup(this.game, gx, gy, type));
    }
    
    checkEntityInteraction(gx, gy) {
        const ts = this.game.map.tileSize;
        const hitboxOverlap = (ent) => {
            const pad = 2; // Reduced padding to make hits more consistent
            return !(ent.x + ent.width - pad <= gx * ts ||
                     ent.x + pad >= gx * ts + ts ||
                     ent.y + ent.height - pad <= gy * ts ||
                     ent.y + pad >= gy * ts + ts);
        };
        
        // Players
        this.game.players.forEach(p => {
            if (hitboxOverlap(p)) {
                if (p.hp === 1 && p.invulnerableTimer <= 0 && p !== this.owner) {
                    this.owner.addScore(200);
                }
                p.die();
            }
        });
        
        // Enemies
        this.game.enemies.forEach(e => {
            if (hitboxOverlap(e)) {
                if (e.hp === 1 && e.invulnerableTimer <= 0) {
                    const p1 = this.game.players.find(p => p.colorId === 1);
                    if (p1) p1.addScore(200);
                }
                e.die();
            }
        });
    }
    
    draw(ctx) {
        // Draw Ramadan food bomb (Pide / Bowl of Soup)
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        
        const scale = 1 + Math.sin(this.pulse) * 0.1;
        
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        
        if (Assets.has('bomb')) {
            const img = Assets.get('bomb');
            ctx.drawImage(img, -this.width/2, -this.height/2, this.width, this.height);
            
            // Eğer patlamak üzereyse ufak bir kırmızı tin ekleyelim
            if (this.timer < 1) {
                ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
                ctx.beginPath();
                ctx.arc(0, 0, 18, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
            return;
        }

        // Draw a plate
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw soup / food inside
        ctx.fillStyle = '#d97706'; // Lentil soup color
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        
        // Steam detailing
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-4, -15);
        ctx.bezierCurveTo(-8, -20, 0, -25, -4, -30);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(4, -12);
        ctx.bezierCurveTo(8, -18, 0, -22, 4, -28);
        ctx.stroke();
        
        // Timer warning (flashes faster at the end)
        if (this.timer < 1) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.5)'; // red tint
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}
