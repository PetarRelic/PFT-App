// E2E-22: stands in for world.openfoodfacts.org (BAR-3): every product is unknown, so the label photo path runs.
import { createServer } from 'node:http';

const PORT = Number(process.env.OFF_STUB_PORT ?? 8090);

createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  response.writeHead(404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ status: 0, status_verbose: 'product not found' }));
}).listen(PORT);
