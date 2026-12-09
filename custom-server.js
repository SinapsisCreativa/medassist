const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

const port = 3000;
const app = next({ dev: false });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  // Listen on both IPv4 and IPv6
  server.listen(port, '::', () => {
    console.log(`> Server listening on http://[::]:${port} (IPv4 + IPv6)`);
  });
});
