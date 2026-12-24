// Serves the static export in out/ (run `npm run build` first).
import { serve } from "./lib/serve.mjs";
const { url } = await serve("out", Number(process.env.PORT ?? 4600));
console.log(`serving out/ at ${url}`);
