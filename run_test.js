const fs = require('fs');
const http = require('http');
const path = require('path');

const dir = path.join(__dirname, '.');

const server = http.createServer((req, res) => {
    let filePath = path.join(dir, req.url === '/' ? 'index.html' : req.url);
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end(JSON.stringify(err));
            return;
        }
        res.writeHead(200);
        res.end(data);
    });
});
server.listen(8080, () => {
    console.log("Server running on 8080");
});
