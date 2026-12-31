# Hexhearth

A browser table for fifth-edition fantasy: one Dungeon Master, up to six players. No packages to install and no database.

## Put it on Render

1. Create a GitHub repository and upload everything in this folder.
2. In Render choose **New**, then **Web Service**, and pick the repository.
3. Runtime **Node**, build command `true`, start command `node server.js`. The free plan works.
4. Open the address Render gives you, choose **Run a table**, set the date and send the invitation.

`render.yaml` holds the same settings if you prefer **New**, then **Blueprint**.

## Run it on your computer

You need Node 18 or newer. Run `node server.js`, then open http://localhost:3000. `npm test` plays a short seven-person session.

## Keeping your campaign

On the free plan the server sleeps after 15 quiet minutes and forgets its files. Hexhearth covers this in two ways:

- The Dungeon Master's browser keeps a full backup and restores the table when they reopen it. Always reopen it from the same browser, under **Your tables**.
- Each player's browser keeps a copy of their own heroes, so someone who joined after the last backup can bring theirs back.

After each session, open the table menu and choose **Download save** for a copy you control. For permanent storage, use a paid Render plan with a disk and set `DATA_DIR` to its mount path (see `render.yaml`).

## How it fits together

| File | What it does |
| --- | --- |
| `server.js` | Tables, seats, live updates, invitations, saving |
| `public/js/engine.js` | Every action and who may see what |
| `public/js/rules.js` | Character, dice and spell math |
| `public/js/maps.js` | Landscapes, generators, movement, line of sight |
| `public/js/content.js`, `story.js` | Ready-made heroes, the starter adventure, story import |
| `public/js/paint.js`, `board.js`, `dice.js`, `avatar.js`, `sound.js` | Drawing and sound |
| `public/js/moments.js` | Big moments, invitations, the Dungeon Master's first steps, players' own copies |
| `public/js/app.js`, `panels.js`, `play.js`, `forge.js`, `builder.js`, `sheet.js`, `home.js`, `importer.js` | The interface |
| `public/data/` | Creatures, spells, classes, gear |

## Credits

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Icons by Lorc, Delapouite and contributors at https://game-icons.net, CC BY 3.0. PDF reading by PDF.js, Apache License 2.0.

## The world, session plans and the journal

`public/js/lore.js` holds the rules for them (shared by the server and the browser, including what a player may see) and `public/js/world.js` draws them. Everything is part of the table's save. Saves made before these parts existed still open. `npm test` runs both test files.
