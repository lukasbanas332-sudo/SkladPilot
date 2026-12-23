# SkladPilot — warehouse exception management

**Version 0.13.4 · Portfolio prototype · Čeština / English**

[Try the demo in English](https://lukasbanas332-sudo.github.io/SkladPilot/?lang=en) · [Vyzkoušet česky](https://lukasbanas332-sudo.github.io/SkladPilot/?lang=cs) · [Download the complete source ZIP](https://github.com/lukasbanas332-sudo/SkladPilot/raw/refs/heads/main/SkladPilot-0.13.4-source.zip)

I built SkladPilot with AI assistance, inspired by my experience picking orders in an Austrian warehouse. When goods arrived damaged or with less remaining shelf life than expected, we needed to identify the problem, keep the goods separate and arrange a resolution. The app turns that workflow into a prioritised queue.

## Try the demo without signing in

1. Choose **English** or **Čeština** at the top of the page. On smaller screens the buttons read **EN** and **CS**.
2. Select **Try the demo** to inspect an order with 5 damaged units out of 20. Review the suggested next step and edit the message to the customer.
3. Switch languages. The order stays selected and your own edits remain intact. Automatic templates follow the interface language.
4. Choose **Shelf life below minimum**. The supplier delivered goods dated 23 November 2026 when the agreed minimum was 1 January 2027. Review the draft pickup request.
5. Find **OBJ-1042** and enter a fictional delivery address. Save the change and watch the number of records needing attention drop.

The demo runs in your browser with ten fictional records. It has no account, server connection, file uploads or outbound messages. Refreshing resets the records. You can share a link in either language. Product names, contacts and user-entered text stay in their original language.

## Run the full application locally

Extract [SkladPilot-0.13.4-source.zip](SkladPilot-0.13.4-source.zip) and open the folder containing `START.txt`. The local application adds a Node.js server, SQLite, permissions, an audit log, a product catalogue and delivery-note recognition. The OCR model reads Czech documents. A person reviews the extracted values before saving. Messages use editable templates and are never sent automatically.

Use Node.js 24 to run the server. Python 3 is only needed to rebuild the standalone HTML files.

```sh
cd skladpilot
node server.mjs
```

Open [the local app](http://127.0.0.1:8787/) and create separate local passwords. The server listens only on the local computer. GitHub Pages hosts the static demo. The full and offline editions remember your language when browser storage is available.

## Rebuild and verify

Run these commands in the extracted `skladpilot/` directory.

```sh
python build.py
node test.mjs
node ui-smoke.mjs
node articles-test.mjs
node server-test.mjs
node scan-test.mjs
node language-test.mjs
```

All six suites passed on Node.js 24.24.0. They cover CSV mapping and validation, priorities, expiry rules, duplicate review, draft retention, SQLite, permissions, audit history, delivery-note parsing and switching languages during editing. OCR accuracy and production security require separate evaluation.

## Project files

- [index.html](index.html) runs the interactive demo. The same file is in the archive under `SkladPilot-demo/index.html`.
- [SkladPilot.html](SkladPilot.html) is the standalone offline edition.
- The [source archive](SkladPilot-0.13.4-source.zip) includes the complete application, both HTML builds, fictional CSV files, a sample delivery note and startup instructions.
- Inside the archive, `skladpilot/dist/` contains the readable UI, translations and rule engine. The server and tests are in `skladpilot/`. Third-party OCR and PDF components include their notices and licences in `skladpilot/vendor/`.

The root-level modules from version 0.1 remain for comparison. The current demo is self-contained. Use the versioned source archive to work on the latest code. The archive excludes personal credentials, local accounts, real customer records and the working database.
