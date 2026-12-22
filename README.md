# SkladPilot

[**Open the live demo**](https://lukasbanas332-sudo.github.io/SkladPilot/) · Try all eight sample orders without signing in or uploading a file.

**A browser-based order checker for warehouse teams.** Import a CSV, find orders that need attention and prepare a customer message for review. The Czech interface opens with eight fictional orders.

I built this prototype with AI assistance, drawing on my experience picking orders in a warehouse. When a shipment has a problem, staff need to explain what happened without promising a refund or a delivery date they haven’t confirmed.

## Try the demo

For an offline copy, open [SkladPilot.html](./SkladPilot.html) on GitHub, choose **Download raw file** and open the downloaded file in your browser. The demo runs offline without an account or installation.

1. Select **OBJ-1041**. Five of the twenty units are damaged. The Czech message draft includes both quantities and leaves the resolution open.
2. Select **OBJ-1042**. The delivery address is missing. Choose **Zobrazit a opravit údaje** (view and edit), enter a fictional address under **Doručovací adresa**, then choose **Uložit a znovu zkontrolovat** (save and recheck).
3. The **Vyžaduje pozornost** counter drops from four to three. Choose **Export kontroly** to download the results or **Obnovit ukázku** to reset the demo.

## What the prototype checks

| Check | Example |
| --- | --- |
| Order details | Missing ID, customer or address, repeated ID, malformed email |
| Quantities | Non-positive total, damaged units greater than the order total |
| Dispatch | Invalid status or date, overdue order that has not shipped |

The app reads UTF-8 CSV files up to 5 MiB and 5,000 orders, with commas or semicolons as separators. **Stáhnout ukázkové CSV** downloads a sample with the required columns.

## Data and limits

The app processes records locally in browser memory. Reloading clears all edits. The export includes orders and findings. Copy any edited message separately before changing the selection.

Version 0.1 uses deterministic checks and editable message templates. It has no live AI integration and sends no emails. It cannot verify delivery addresses, mailbox ownership or carrier information.

## Development

The app uses HTML, CSS and JavaScript modules with no external dependencies. [core.mjs](./core.mjs) contains CSV parsing, validation, message templates and export. [app.mjs](./app.mjs) handles browser interaction.

Run the checks with a recent version of Node.js.

```sh
node test.mjs
```

To work on the source, serve the repository directory over HTTP and open [the local app](http://127.0.0.1:8080/).

```sh
python -m http.server 8080 --bind 127.0.0.1
```

After editing the source, run `node build.mjs` to regenerate the standalone demo.
