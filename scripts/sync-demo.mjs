// Copies the browser demo built in the Termic repo (`npm run demo:build`,
// output dist-demo/) into public/demo/, served at termic.dev/demo/.
//
//   TERMIC_DIR=../termic node scripts/sync-demo.mjs
//
// The demo is the real Termic frontend with mocked IPC, so it follows the app
// on every rebuild; nothing in here describes the UI.
import fs from "node:fs";
import path from "node:path";

const src = path.resolve(process.env.TERMIC_DIR ?? "../termic", "dist-demo");
const dst = path.resolve(import.meta.dirname, "../public/demo");
if (!fs.existsSync(path.join(src, "demo.html"))) {
  console.error(`no demo build at ${src}: run \`npm run demo:build\` in the Termic repo first`);
  process.exit(1);
}
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
fs.renameSync(path.join(dst, "demo.html"), path.join(dst, "index.html"));
const count = fs.readdirSync(path.join(dst, "assets")).length;
console.log(`demo synced: ${count} assets -> public/demo/`);
