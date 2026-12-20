# PianoFall

Кроссплатформенный аналог Synthesia на **Electron + TypeScript + React + Canvas 2D** для **macOS, Windows и Linux**.

## Возможности

- **Динамическая клавиатура** с калибровкой первой и последней клавиши (подстраивается под 49 / 61 / 76 / 88 клавиш) и 60/120 FPS Canvas 2D рендером.
- **5 визуальных стилей пианино** (*Ночная студия*, *Synthesia Классика*, *Концертный рояль*, *Неон Киберпанк*, *Светлая студия*).
- **Живые сэмплированные рояли** (*Steinway Concert Grand*, *Classic Acoustic Grand*, *Stage Bright Grand*, *Yamaha CP-80*, *Wurlitzer EP200*, *Камерный Felt Piano*) + реверберация концертного зала.
- **Маршрутизация вывода как в Synthesia** — можно выводить звук одновременно или раздельно на встроенный рояль, цифровое пианино (например, **Roland FP-10**), **IAC Driver** (Logic Pro / GarageBand / Pianoteq / Ableton) и любые MIDI-порты.
- **Полноценный метроном** — 3 звука клика, Tap Tempo, размеры `2/4`, `3/4`, `4/4`, `6/8`, световые доли и отсчёт перед стартом.
- **Мультиязычность** — English, Русский, Татарча (с автоопределением системного языка и fallback на English).
- **Обновления через GitHub Releases** — встроенная проверка обновлений (`electron-updater` + GitHub Releases).

## Запуск в режиме разработки

```bash
npm install
npm run dev
```

## Сборка и выпуск релиза на GitHub

```bash
npm run dist:mac    # .dmg для Apple Silicon (arm64) и Intel (x64)
npm run dist:win    # .exe установщик (NSIS)
npm run dist:linux  # .AppImage
```

Для автоматической кроссплатформенной сборки и публикации **GitHub Release** (`.dmg`, `.exe`, `.AppImage` + файлы автообновления) достаточно обновить версию в `package.json` и запушить тег:

```bash
git tag v0.1.0
git push origin v0.1.0
```
