// E2E-28: stands in for api.anthropic.com, so the journey needs no key and costs nothing. Every text gets the answer to AIL-a.
import { createServer } from 'node:http';

const PORT = Number(process.env.ANTHROPIC_STUB_PORT ?? 8091);

const FOODS = [
  { name: 'Jaja', grams: 100, amount_source: 'ESTIMATED', kcal: 143, protein_g: 12.6, fat_g: 9.5, carbs_g: 0.7, fiber_g: 0, group: 'EGGS', allergens: ['EGGS'] },
  { name: 'Beli hleb', grams: 30, amount_source: 'ESTIMATED', kcal: 265, protein_g: 9, fat_g: 3.2, carbs_g: 49, fiber_g: 2.7, group: 'GRAINS', allergens: ['GLUTEN'] },
];

const ANSWER = {
  id: 'msg_stub',
  type: 'message',
  role: 'assistant',
  model: 'claude-haiku-5-5',
  stop_reason: 'end_turn',
  stop_sequence: null,
  content: [{ type: 'text', text: JSON.stringify({ foods: FOODS }) }],
  usage: { input_tokens: 200, output_tokens: 150, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
};

createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  request.resume();
  request.on('end', () => response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(ANSWER)));
}).listen(PORT);
