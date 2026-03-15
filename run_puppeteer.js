const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
    let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end();
            return;
        }
        res.writeHead(200);
        res.end(data);
    });
});

server.listen(8083, async () => {
    try {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();
        
        page.on('console', msg => console.log('PAGE LOG:', msg.text()));
        page.on('pageerror', err => console.log('PAGE ERROR:', err.toString()));
        page.on('requestfailed', request => {
            console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText);
        });
        
        await page.goto('http://localhost:8083/index.html', { waitUntil: 'load' });
        console.log('Page loaded');
        await new Promise(r => setTimeout(r, 2000));
        
        await browser.close();
        server.close();
        process.exit(0);
    } catch(e) {
        console.error("SCRIPT EXCEPTION:", e);
        server.close();
        process.exit(1);
    }
});
