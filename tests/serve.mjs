// Local dev server: serves site/ exactly as the host (Vercel) does. PORT=8080 by default.
import { serve } from './lib/browser.mjs';
const { server, origin } = await serve(Number(process.env.PORT || 8080));
console.log(`Quanta is running at ${origin}/  (app: ${origin}/play/)`);
process.on('SIGINT', () => { server.close(); process.exit(0); });
