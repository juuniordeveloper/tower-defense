# Kor Kalesi

3D volcano tower defense for desktop and mobile browsers, with an Android project ready for Google Play. Built with Three.js; every model, texture and sound is generated in code.

## Run

```
npm install
npm run dev        # http://localhost:8123
npm run build      # dist/ , works on any static host
npm test           # rules and models
npm run balance -- uyum 1 25 .8   # bot plays the campaign and reports the balance
```

## Structure

| Folder | What lives there |
| --- | --- |
| `src/config` | All numbers: enemies, weapons, paths, levels, tower upgrades, theme. Start here to rebalance or add content |
| `src/core` | Game rules. No graphics, no browser; runs in Node for tests and the balance bot |
| `src/render` | Three.js scene, models, effects, camera, thumbnails |
| `src/ui`, `src/audio` | Interface and sound |
| `src/platform` | Storage, input and Android specific behaviour |
| `src/assets`, `public`, `resources` | Fonts, web icons, source images for icons and splash |
| `android` | Native Android project (Capacitor) |
| `tools` | Tests, balance bot, icon generator, artifact build |

### Add an enemy
1. Add its entry in `src/config/enemies.js` and give it a level in `src/config/levels.js`.
2. Add its model in `src/render/models/creatures.js` under the same key.
3. `npm test` checks that it has a model, a weakness and that it appears in the game.

Weapons work the same way with `src/config/weapons.js` and `src/render/models/weapons.js`.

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
