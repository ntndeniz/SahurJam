class Powerup {
    constructor(game, gridX, gridY, type) {
        this.game = game;
        this.type = type;
        
        const ts = game.map.tileSize;
        this.width = 30;
        this.height = 30;
        
        this.x = gridX * ts + (ts - this.width) / 2;
        this.y = gridY * ts + (ts - this.height) / 2;
        
        this.wobble = Math.random() * Math.PI * 2;
    }
    
    update(dt) {
        this.wobble += dt * 3;
    }
    
    draw(ctx) {
        const cy = this.y + this.height/2 + Math.sin(this.wobble) * 4;
        const cx = this.x + this.width/2;
        
        ctx.save();
        ctx.translate(cx, cy);
        
        let assetName = '';
        if (this.type === 'speed') assetName = 'powerupSpeed';
        else if (this.type === 'bombCount') assetName = 'powerupBombCount';
        else if (this.type === 'bombPower') assetName = 'powerupBombPower';
        else if (this.type === 'bombFuse') assetName = 'powerupBombFuse';
        else if (this.type === 'score') assetName = 'powerupScore';
        
        if (Assets.has(assetName)) {
            const img = Assets.get(assetName);
            // Standart boyutta çiz
            ctx.drawImage(img, -this.width/2, -this.height/2, this.width, this.height);
            ctx.restore();
            return;
        }

        // --- FALLBACK CANVAS ÇİZİMİ ---
        // Çok belirgin olması için arka plana parlak bir zemin
        
        if (this.type === 'speed') ctx.fillStyle = '#3b82f6'; // Mavi
        else if (this.type === 'bombCount') ctx.fillStyle = '#10b981'; // Yeşil
        else if (this.type === 'bombPower') ctx.fillStyle = '#ef4444'; // Kırmızı
        else if (this.type === 'bombFuse') ctx.fillStyle = '#a855f7'; // Mor
        else if (this.type === 'score') ctx.fillStyle = '#eab308'; // Sarı
        
        // Zemin halkası
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        
        ctx.shadowBlur = 0; // reset
        
        // İçerisindeki büyük ikon / yazı
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 20px sans-serif'; // Daha büyük font
        
        if (this.type === 'speed') ctx.fillText('⚡', 0, 2);
        else if (this.type === 'bombCount') ctx.fillText('+1', 0, 2);
        else if (this.type === 'bombPower') ctx.fillText('🔥', 0, 2);
        else if (this.type === 'bombFuse') ctx.fillText('⏳', 0, 2);
        else if (this.type === 'score') ctx.fillText('⭐', 0, 2);
        
        // Vurgu efekti (Parlak nokta)
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(-8, -8, 4, 0, Math.PI*2);
        ctx.fill();

        ctx.restore();
    }
}
