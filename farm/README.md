# Farm Maintenance (offline web app)

Maintenance register for the phone: parts with sub-parts, photos, checks with intervals, a log of every check,
rounds (daily to yearly checklists), spares stock and stocktake, faults, and Google Drive backup.

- Everything is stored on the phone (IndexedDB) and works with no signal (service worker in `sw.js`).
- No farm data is in this folder. Load a starter list or backup file from inside the app (Sync & backup → Load a file).
  A `farm-starter.json` placed next to `index.html` (ignored by git) is picked up by "Load the farm starter list".
- Optional private extras next to `index.html` (ignored by git): `support.html` + `dm-data.js` (Dairymaster help).
- Google Drive sync needs your own OAuth Web client ID with this site's origin; it uses the `drive.file` scope only.
- Bump `VERSION` in `sw.js` on every release.
