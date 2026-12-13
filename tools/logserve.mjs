// tiny debug sink: the page (with ?dbg on localhost) requests /<message>; each one is printed here
import http from 'node:http';
const port = +process.argv[2] || 4174;
http.createServer((req, res) => { console.log(new Date().toISOString().slice(11, 19), decodeURIComponent(req.url.slice(1)).slice(0, 400)); res.writeHead(204, { 'Access-Control-Allow-Origin': '*' }); res.end(); }).listen(port, () => console.log('log sink on ' + port));
