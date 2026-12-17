# HiveBuilds

An open directory of projects built on Hive. Browse and filter the latest 100
`hivebuilds_silva` operations from HAFSQL, bookmark entries on your device, or
submit a project through Hive Keychain. Listing a project does not constitute
verification or endorsement.

## Local development

Serve the repository as static files (ES modules need HTTP):

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/>. No build step, package install, or environment
variables are needed. The paths also work under the GitHub Pages subdirectory.
For data-layer tests use Node.js 22.12+:

```sh
node --test tests/*.test.mjs
```

## Structure

- `src/directory.js`: on-chain records, validation and filtering.
- `src/app.js`: UI, saved list, image gallery, theme and keyboard controls.
- `src/keychain.js`: Keychain login and explicit posting confirmation.
- `src/icons.js` and `src/style.css`: outline icons and responsive layouts.
- `sw.js`: removes only the old HiveBuilds cache and retires its service worker.

The username, theme, layout, and bookmarks are local browser preferences.
Bookmarks refer to entries in the loaded feed, not to an account on Hive.
No private key is requested. Publishing uses Posting authority; approved
submissions are public and permanent. Use a mock extension for testing.

Approved image hosts in `src/directory.js` must also be listed in the Content
Security Policy in `index.html`. If a logo is missing or unavailable, the
directory uses a category icon. Manrope is bundled under the
[SIL Open Font License](assets/manrope-OFL.txt).
