# Foundry — College Lost & Found

Use Node.js 24 with npm. Open a terminal in the extracted Foundry folder.

    npm ci
    npm run dev

Open http://localhost:3000 in a browser. Stop the server with Ctrl+C.

## Production and tests

    npm test
    npm run build
    npm start

## Project guide

- app/page.js is the main page. app/details.js, app/forms.js and app/item.js hold the report view, the forms and the cards. app/samples.js has the sample listings.
- app/styles.css and public/ contain the styling, illustration, photos and font.
- app/items/ and app/account/ contain the API routes for reports and accounts.
- app/events/ tells every open page about changes, so lists update without a refresh.
- lib/db.mjs reads and writes the JSON database. It is created automatically in data/db.json. Set FOUNDRY_DATA_DIR to choose a different writable directory.
- lib/store.mjs holds the rules for accounts, reports and responses. lib/matches.mjs suggests lost and found reports that may be the same item.

## How an item gets returned

1. Someone reports an item as Lost or Found. Open reports of the other type with the same category and similar details are suggested to them.
2. Another user responds with "I found this" or "This is mine".
3. The reporter accepts or declines. Accepting shares the reporter's contact with that person only.
4. The reporter marks the item returned, and it moves to the Returned tab. A wrong match can be reopened.

## Limits

Sign-in is for demos only. Any values work and passwords are neither checked nor saved, so anyone who types another user's email or username gets into that account. Add real authentication, such as campus sign-in, before collecting student information.

Run a single Node.js server process with persistent disk. The JSON database and live updates do not work across several servers, and ephemeral hosting can lose reports. Set COOKIE_SECURE=true on HTTPS. Back up the data directory. The sample listings appear while there are no reports.
