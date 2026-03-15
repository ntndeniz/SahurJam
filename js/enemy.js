class Enemy extends Player {
    constructor(game, x, y) {
        super(game, x, y, true);
        
        // AI specific
        this.aiTimer = 0;
        this.targetDirection = {dx: 0, dy: 0};
        this.baseSpeed = 90 + Math.random() * 20; 
        this.speed = this.baseSpeed;
        this.state = 'wander'; // wander or flee
    }

    getTileCoords() {
        const ts = this.game.map.tileSize;
        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        return { gridX: Math.floor(cx / ts), gridY: Math.floor(cy / ts) };
    }

    isTileDangerous(gx, gy, extraBomb = null) {
        let allBombs = [...this.game.bombs];
        if (extraBomb) allBombs.push(extraBomb); // simulated bomb
        
        for (let b of allBombs) {
            if (b.hasExploded && b !== extraBomb) continue;
            // A bomb hits linearly up, down, left, right
            if (b.gridX === gx) {
                let dist = Math.abs(b.gridY - gy);
                if (dist <= b.power) {
                    // Check if a solid wall blocks the explosion path
                    let blocked = false;
                    let minY = Math.min(b.gridY, gy);
                    let maxY = Math.max(b.gridY, gy);
                    for(let y = minY + 1; y < maxY; y++) {
                        if (this.game.map.grid[y] && this.game.map.grid[y][gx] >= 1) blocked = true;
                    }
                    if (!blocked) return true;
                }
            }
            if (b.gridY === gy) {
                let dist = Math.abs(b.gridX - gx);
                if (dist <= b.power) {
                    let blocked = false;
                    let minX = Math.min(b.gridX, gx);
                    let maxX = Math.max(b.gridX, gx);
                    for(let x = minX + 1; x < maxX; x++) {
                        if (this.game.map.grid[gy] && this.game.map.grid[gy][x] >= 1) blocked = true;
                    }
                    if (!blocked) return true;
                }
            }
        }
        return false;
    }

    getValidMoves() {
        const {gridX: gx, gridY: gy} = this.getTileCoords();
        const dirs = [
            {dx: 0, dy: -1}, {dx: 0, dy: 1}, {dx: -1, dy: 0}, {dx: 1, dy: 0}
        ];
        let valid = [];
        
        // Check grid placement and treat bombs as solid obstacles for bot movement
        for (let d of dirs) {
            let nx = gx + d.dx;
            let ny = gy + d.dy;
            if (ny >= 0 && ny < this.game.map.rows && nx >= 0 && nx < this.game.map.cols) {
                if (this.game.map.grid[ny][nx] === 0) { // empty floor
                    const hasBomb = this.game.bombs.some(b => b.gridX === nx && b.gridY === ny && !b.hasExploded);
                    if (!hasBomb) {
                        valid.push({d: d, nx: nx, ny: ny});
                    }
                }
            }
        }
        return valid;
    }

    update(dt) {
        this.aiTimer -= dt;
        this.updateTimers(dt); // Decrement damage timers and powerup timers
        
        const {gridX: gx, gridY: gy} = this.getTileCoords();
        const inDanger = this.isTileDangerous(gx, gy);
        
        // Determine if we need to decide on a new action
        let shouldThink = this.aiTimer <= 0;
        
        if (inDanger && this.state !== 'flee') {
            this.state = 'flee';
            shouldThink = true; // rethink immediately to flee
        } else if (!inDanger && this.state === 'flee') {
            this.state = 'wander';
            shouldThink = true; // rethink immediately because we are safe now
        }

        if (shouldThink) {
            this.chooseNewAction(gx, gy, inDanger);
            if (inDanger) {
                this.aiTimer = 0.2; // Rethink fast while running away
            } else {
                this.aiTimer = 0.5 + Math.random() * 1.5;
            }
        }
        
        let dx = this.targetDirection.dx * this.speed * dt;
        let dy = this.targetDirection.dy * this.speed * dt;
        
        this.isMoving = (dx !== 0 || dy !== 0);
        if (this.isMoving) {
            this.walkFrame += dt * 10;
        } else {
            this.walkFrame = 0;
        }
        
        const prevX = this.x;
        const prevY = this.y;
        
        this.move(dx, dy);
        
        // If the bot tries to move but stays completely still, it's stuck on a corner or crate.
        if (this.isMoving && Math.abs(this.x - prevX) < 0.1 && Math.abs(this.y - prevY) < 0.1) {
            this.aiTimer = 0; // Force to choose a new target direction
        }
    }
    
    hasEscapeRoute(startX, startY, simBomb) {
        // Flood fill to find a safe tile AT LEAST 2 STEPS AWAY from the bomb blast
        // It provides a much better safety buffer than just standing at the edge of the explosion.
        let queue = [{x: startX, y: startY, depth: 0}];
        let visited = new Set();
        visited.add(`${startX},${startY}`);
        
        while(queue.length > 0) {
            let curr = queue.shift();
            
            // If we found a safe tile that is a bit further away from the danger
            if (!this.isTileDangerous(curr.x, curr.y, simBomb)) {
                // To be truly safe, ensure we are not right next to the bomb placement
                let distToBomb = Math.abs(curr.x - simBomb.gridX) + Math.abs(curr.y - simBomb.gridY);
                if (distToBomb >= 2) return true;
                // If we can't get 2 tiles away, but we found a safe spot, we might still be okay if we hide behind a wall.
                let blocked = false;
                // Simple LoS check
                if (curr.x === simBomb.gridX) {
                    let minY = Math.min(curr.y, simBomb.gridY);
                    let maxY = Math.max(curr.y, simBomb.gridY);
                    for(let y = minY + 1; y < maxY; y++) {
                        if (this.game.map.grid[y] && this.game.map.grid[y][curr.x] >= 1) blocked = true;
                    }
                } else if (curr.y === simBomb.gridY) {
                    let minX = Math.min(curr.x, simBomb.gridX);
                    let maxX = Math.max(curr.x, simBomb.gridX);
                    for(let x = minX + 1; x < maxX; x++) {
                        if (this.game.map.grid[curr.y] && this.game.map.grid[curr.y][x] >= 1) blocked = true;
                    }
                } else {
                    blocked = true; // Diagonal is inherently blocked/safe from cross explosion
                }
                if (blocked) return true;
            }
            
            // Search deep enough to guarantee a corner (usually 6-7 depth)
            if (curr.depth > 7) continue; 
            
            const dirs = [{dx: 0, dy: -1}, {dx: 0, dy: 1}, {dx: -1, dy: 0}, {dx: 1, dy: 0}];
            for (let d of dirs) {
                let nx = curr.x + d.dx;
                let ny = curr.y + d.dy;
                
                if (ny >= 0 && ny < this.game.map.rows && nx >= 0 && nx < this.game.map.cols) {
                    if (this.game.map.grid[ny][nx] === 0) { // Walkable
                        if (simBomb.gridX === nx && simBomb.gridY === ny) continue;
                        const hasBomb = this.game.bombs.some(b => b.gridX === nx && b.gridY === ny && !b.hasExploded);
                        
                        let key = `${nx},${ny}`;
                        if (!hasBomb && !visited.has(key)) {
                            visited.add(key);
                            queue.push({x: nx, y: ny, depth: curr.depth + 1});
                        }
                    }
                }
            }
        }
        return false; // Trapped!
    }

    findPathToSafety(startX, startY) {
        // BFS to find the shortest path to a safe tile, returning the FIRST direction to take
        let queue = [{x: startX, y: startY, path: []}];
        let visited = new Set();
        visited.add(`${startX},${startY}`);
        
        while(queue.length > 0) {
            let curr = queue.shift();
            
            if (!this.isTileDangerous(curr.x, curr.y)) {
                if (curr.path.length > 0) {
                    return curr.path[0]; // Return the first move required to reach safety
                }
                return null; // Already safe
            }
            
            if (curr.path.length > 10) continue; // Give up if escape is too far
            
            const dirs = [{dx: 0, dy: -1}, {dx: 0, dy: 1}, {dx: -1, dy: 0}, {dx: 1, dy: 0}];
            for (let d of dirs) {
                let nx = curr.x + d.dx;
                let ny = curr.y + d.dy;
                
                if (ny >= 0 && ny < this.game.map.rows && nx >= 0 && nx < this.game.map.cols) {
                    if (this.game.map.grid[ny][nx] === 0) {
                        const hasBomb = this.game.bombs.some(b => b.gridX === nx && b.gridY === ny && !b.hasExploded);
                        
                        let key = `${nx},${ny}`;
                        if (!hasBomb && !visited.has(key)) {
                            visited.add(key);
                            queue.push({x: nx, y: ny, path: [...curr.path, d]});
                        }
                    }
                }
            }
        }
        return null;
    }

    chooseNewAction(gx, gy, inDanger) {
        const moves = this.getValidMoves();
        
        if (inDanger) {
            let escapeVector = this.findPathToSafety(gx, gy);
            
            if (escapeVector) {
                this.setDirection(escapeVector);
            } else {
                // Trapped or route blocked dynamically! Move randomly to try to survive or avoid epicenter.
                if (moves.length > 0) {
                    let move = moves.find(m => m.d.dx === this.targetDirection.dx && m.d.dy === this.targetDirection.dy);
                    if (!move) move = moves[Math.floor(Math.random() * moves.length)];
                    this.setDirection(move.d);
                }
            }
        } else {
            // Wander state (Safe to act)
            // Extra safety: do not drop a bomb if we are already in the danger zone of another bomb, it makes escaping both too hard.
            let currentlySafe = !this.isTileDangerous(gx, gy);
            
            if (currentlySafe && this.activeBombs < this.bombCount && Math.random() < 0.6) { // Reduced drop chance to be more calculated
                // Evaluate if there is a target (wooden crate or player) near us to bomb
                let canPlant = false;
                
                // 1. Near crate
                const lookDirs = [ {dx:1, dy:0}, {dx:-1, dy:0}, {dx:0, dy:1}, {dx:0, dy:-1} ];
                for(let d of lookDirs) {
                    let lx = gx + d.dx;
                    let ly = gy + d.dy;
                    if (lx >= 0 && lx < this.game.map.cols && ly >= 0 && ly < this.game.map.rows) {
                        if (this.game.map.grid[ly][lx] === 2) {
                            canPlant = true; break;
                        }
                    }
                }
                
                // 2. Near player
                if (!canPlant) {
                    for (let p of this.game.players) {
                        const ts = this.game.map.tileSize;
                        let px = Math.floor((p.x + p.width/2)/ts);
                        let py = Math.floor((p.y + p.height/2)/ts);
                        
                        let dist = Math.abs(gx - px) + Math.abs(gy - py);
                        if (dist > 0 && dist <= 2) canPlant = true; // close!
                    }
                }
                
                // Check if planting here traps the bot
                if (canPlant && moves.length > 0) { 
                    let simulatedBomb = { gridX: gx, gridY: gy, power: this.bombPower, hasExploded: false };
                    if (this.hasEscapeRoute(gx, gy, simulatedBomb)) {
                        this.placeBomb();
                        this.state = 'flee';
                        this.aiTimer = 0; // Hemen kaçmaya başla
                        
                        // Hemen güvenli yöne dön
                        let escapeVector = this.findPathToSafety(gx, gy);
                        if (escapeVector) this.setDirection(escapeVector);
                        return;
                    }
                }
            }
            
            // Eğer vaktinden önce tehlike oluşursa kaçma moduna geç
            if (inDanger) {
                this.state = 'flee';
                this.aiTimer = 0;
            }
            
            // Just wander neutrally or hunt
            if (moves.length > 0) {
                const ts = this.game.map.tileSize;
                let closestPlayer = this.game.players.sort((a,b) => {
                     let da = Math.abs(a.x - this.x) + Math.abs(a.y - this.y);
                     let db = Math.abs(b.x - this.x) + Math.abs(b.y - this.y);
                     return da - db;
                })[0];
                 
                if (closestPlayer) {
                    let tx = Math.floor((closestPlayer.x + closestPlayer.width/2)/ts);
                    let ty = Math.floor((closestPlayer.y + closestPlayer.height/2)/ts);
                      
                    moves.sort((a,b) => {
                        let distA = Math.abs(a.nx - tx) + Math.abs(a.ny - ty);
                        let distB = Math.abs(b.nx - tx) + Math.abs(b.ny - ty);
                        return distA - distB;
                    });
                      
                    // %70 ihtimalle oyuncuya en çok yaklaşacağı yönü seç (Çok daha agresif)
                    if (Math.random() < 0.7) {
                        this.setDirection(moves[0].d);
                    } else {
                        // Keep current direction if valid so they walk in straight lines more often
                        let currentValid = moves.find(m => m.d.dx === this.targetDirection.dx && m.d.dy === this.targetDirection.dy);
                        if (currentValid && Math.random() < 0.6) { 
                            this.setDirection(currentValid.d);
                        } else {
                            let pick = moves[Math.floor(Math.random() * moves.length)];
                            this.setDirection(pick.d);
                        }
                    }
                } else {
                    let pick = moves[Math.floor(Math.random() * moves.length)];
                    this.setDirection(pick.d);
                }
            } else {
                this.setDirection({dx: 0, dy: 0});
            }
        }
    }
    
    setDirection(d) {
        this.targetDirection = d;
        if (d.dx < 0) this.direction = 'left';
        else if (d.dx > 0) this.direction = 'right';
        else if (d.dy < 0) this.direction = 'up';
        else if (d.dy > 0) this.direction = 'down';
    }

    draw(ctx) {
        if (this.invulnerableTimer > 0) {
            if (Math.floor(this.invulnerableTimer * 10) % 2 === 0) return; 
        }
        
        super.draw(ctx);
        // Draw an evil "bot" antenna or something to distinguish
        ctx.save();
        let bounceY = this.isMoving ? Math.abs(Math.sin(this.walkFrame))*3 : 0;
        ctx.translate(this.x + this.width/2, this.y + this.height/2 - bounceY);
        
        ctx.fillStyle = '#ef4444'; // Red glowing eyes
        ctx.beginPath();
        if (this.direction === 'down') {
            ctx.arc(-4, -10, 2, 0, Math.PI*2);
            ctx.arc(4, -10, 2, 0, Math.PI*2);
        } else if (this.direction === 'left') {
            ctx.arc(-8, -10, 2, 0, Math.PI*2);
        } else if (this.direction === 'right') {
            ctx.arc(8, -10, 2, 0, Math.PI*2);
        }
        ctx.fill();
        
        ctx.restore();
    }
}
