# Kor Kalesi

3D volcano tower defense for desktop and mobile browsers, with an Android project ready for Google Play. Built with Three.js; every model, texture and sound is generated in code.

One tower, one life. Every run starts from scratch, goes as far as it can and tries to beat the record. Every 3 levels the player picks one of three cards (32 cards, 2 or 3 levels each, one reroll per card), and every weapon splits into two paths at level 3. Playable in Turkish, English, Spanish, French, Russian and Simplified Chinese.

## Run

```
npm install
npm run dev        # http://localhost:8123
npm run build      # dist/ , works on any static host
npm test           # rules, models and translations
npm run balance -- uyum 5 40 .8   # bot plays 5 runs and reports where each one ends
```

The source also runs without a build: GitHub Pages serves the `main` branch as it is and Three.js comes from a CDN through the import map in `index.html`. Keep its version equal to the installed one (`npm test` checks this).

## Structure

| Folder | What lives there |
| --- | --- |
| `src/config` | All numbers: enemies, weapons and their paths, cards, levels, tower upgrades, theme. Start here to rebalance or add content |
| `src/core` | Game rules. No graphics, no browser; runs in Node for tests and the balance bot |
| `src/render` | Three.js scene, models, effects, camera, thumbnails |
| `src/ui`, `src/audio` | Interface and sound |
| `src/i18n` | One dictionary per language. Every text in the game lives here |
| `src/platform` | Storage, input and Android specific behaviour |
| `src/assets`, `public`, `resources` | Fonts, web icons, source images for icons and splash |
| `android` | Native Android project (Capacitor) |
| `tools` | Tests, balance bot, icon generator, Chinese font subset, artifact build. `npm run dev`, then open `/tools/models.html?set=enemies` to see the models up close |

### Add an enemy
1. Add its entry in `src/config/enemies.js` and give it a level in `src/config/levels.js`.
2. Add its model in `src/render/models/creatures.js` under the same key.
3. Add its name and note to every file in `src/i18n`.
4. `npm test` checks that it has a model, a weakness, texts in all languages and that it appears in the game.

Weapons work the same way with `src/config/weapons.js` and `src/render/models/weapons.js`, cards with `src/config/cards.js` and `src/render/models/emblems.js`.

### Add a language
Copy `src/i18n/en.js`, translate it and register it in `src/i18n/index.js`. After changing Chinese texts run `tools/fonts-zh.py`, which keeps only the characters the game uses.

### Fonts
Vollkorn SC, Fira Sans Condensed, Noto Serif SC and Noto Sans SC, all under the SIL Open Font License (texts in `src/assets/fonts`).

## Android / Google Play

```
npm run android:sync   # build the web game and copy it into android/
npm run android:open   # open in Android Studio
npm run icons          # rebuild icons and splash from resources/ (Windows)
```

The first time you open it, Android Studio asks to install Android SDK Platform 37 and downloads Gradle 9.8. Accept both.

Before the first release:
1. Settle the app id (`com.juuniordeveloper.towerdefense` in `capacitor.config.json` and `android/app/build.gradle`). It can never change after the first upload.
2. For every upload raise `versionCode` in `android/app/build.gradle`.
3. Android Studio > Build > Generate Signed App Bundle. Keep the keystore outside this repository and back it up.
4. Upload the `.aab` in Play Console and add the store texts, screenshots and privacy form. The game collects no data and stores progress only on the device.
