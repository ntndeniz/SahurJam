const puppeteer = require('puppeteer');
(async () => {
    try {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();
        
        // Expose a function to capture logs
        page.on('console', msg => console.log('LOG:', msg.text()));
        page.on('pageerror', err => console.log('ERROR:', err.toString()));
        
        await page.goto('file:///Users/deniz/Desktop/adsız klasör 2/RamazanBombIt/index.html', { waitUntil: 'load' });
        
        console.log("WAITING...");
        
        // Wait 2 secs
        await new Promise(r => setTimeout(r, 2000));
        
        await page.click('#btn-1p');
        console.log("CLICKED 1P");
        
        await new Promise(r => setTimeout(r, 5000));
        
        await browser.close();
    } catch(e) {
        console.error(e);
    }
})();
