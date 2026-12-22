// Bundle the existing page into a single file for offline portfolio reviews.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const [page, css, core, ui] = await Promise.all(
  ['index.html', 'style.css', 'core.mjs', 'app.mjs'].map(read)
);

const logic = core.replace(/^export (?=(?:function|const) )/gm, '');
const handlers = ui.replace(/^import \{[^}]+\} from '\.\/core\.mjs';\s*/, '');
assert(!/^(?:export|import) /m.test(logic + handlers), 'Check module dependencies');
assert(!/<\/script/i.test(logic + handlers) && !/<\/style/i.test(css));

const offline = page
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="app.mjs"></script>',
    () => `<script type="module">\n${logic}\n${handlers}</script>`)
  .replace('href="./" class="brand"', 'href="#" class="brand"');
assert(offline.includes('<style>') && offline.includes('<script type="module">'));
await writeFile(new URL('SkladPilot.html', import.meta.url), offline);
