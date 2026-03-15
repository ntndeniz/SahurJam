class GameMap {
    constructor(game) {
        this.game = game;
        this.cols = 16;  // 800 / 50 = 16
        this.rows = 12;  // 600 / 50 = 12
        this.tileSize = 50;
        
        // 0: grass/floor, 1: solid rock (ottoman walls), 2: destructible wood crate
        this.grid = []; 
    }

    generate() {
        for (let y = 0; y < this.rows; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.cols; x++) {
                // Köşeleri (başlangıç noktalarını) oyuncuların hareket edebilmesi için boş bırak
                let isCorner = 
                    (x < 2 && y < 2) || 
                    (x > this.cols-3 && y > this.rows-3) ||
                    (x < 2 && y > this.rows-3) ||
                    (x > this.cols-3 && y < 2);

                if (isCorner) {
                    this.grid[y][x] = 0; // Empty corner space
                } else if (x % 2 === 1 && y % 2 === 1) {
                    this.grid[y][x] = 1; // Solid Rock (ottoman)
                } else if (Math.random() < 0.65) {
                    this.grid[y][x] = 2; // Destructible (wooden crate/food basket)
                } else {
                    this.grid[y][x] = 0; // Empty
                }
            }
        }
    }

    draw(ctx) {
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const px = x * this.tileSize;
                const py = y * this.tileSize;
                const size = this.tileSize;

                // Base floor (Dark bluish tiles for night Ramadan vibe)
                ctx.fillStyle = (x + y) % 2 === 0 ? '#131e30' : '#172438';
                ctx.fillRect(px, py, size, size);

                if (this.grid[y][x] === 1) {
                    // Solid Ottoman wall (Stone grey with some details)
                    ctx.fillStyle = '#475569';
                    ctx.fillRect(px, py, size, size);
                    
                    // Highlight & shadow
                    ctx.fillStyle = '#64748b';
                    ctx.fillRect(px, py, size, size/4); // top edge
                    ctx.fillStyle = '#334155';
                    ctx.fillRect(px, py + size*0.75, size, size/4); // bottom edge
                    
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(px, py, size, size);
                } else if (this.grid[y][x] === 2) {
                    // Ramazan Kolisi (Karton kutu tasarımı)
                    const margin = 2;
                    const bx = px + margin;
                    const by = py + margin;
                    const bSize = size - margin * 2;

                    // 1. Karton Kutu Gövdesi (Koli rengi)
                    ctx.fillStyle = '#cdaa7d'; 
                    ctx.fillRect(bx, by, bSize, bSize);
                    
                    // 2. Koli Bantları / Kurdele (Kırmızı Ramazan kurdelesi)
                    ctx.fillStyle = '#b91c1c'; 
                    // Yatay bant
                    ctx.fillRect(bx, by + bSize * 0.45, bSize, bSize * 0.1);
                    // Dikey bant
                    ctx.fillRect(bx + bSize * 0.45, by, bSize * 0.1, bSize);

                    // 3. Küçük Hilal Sembolü (Ayarlanmış konum)
                    ctx.fillStyle = '#fef08a'; // Altın sarısı/Ay rengi
                    ctx.beginPath();
                    ctx.arc(bx + bSize * 0.7, by + bSize * 0.3, 6, 0.2 * Math.PI, 1.8 * Math.PI);
                    ctx.fill();
                    // Hilale kavis vermek için içini oy
                    ctx.fillStyle = '#cdaa7d'; 
                    ctx.beginPath();
                    ctx.arc(bx + bSize * 0.75, by + bSize * 0.3, 5, 0, Math.PI * 2);
                    ctx.fill();

                    // 4. Koli Kenarları ve Gölgelendirme
                    ctx.strokeStyle = '#8b4513';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(bx, by, bSize, bSize);
                    
                    // Hafif derinlik için sağ ve alt kenar
                    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
                    ctx.beginPath();
                    ctx.moveTo(bx + bSize, by);
                    ctx.lineTo(bx + bSize, by + bSize);
                    ctx.lineTo(bx, by + bSize);
                    ctx.stroke();
                }
            }
        }
    }
}
