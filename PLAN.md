# PLAN

## Kanban board mod (board)

Status: selesai.

- [x] board/mods/board/logic.js, main.js, popup.js, settings.js, mod.json, mod.schema.json, jsconfig.json
- [x] board/tests/board.test.cjs — 11/11 pass
- [x] board/sync.sh, board/README.md, board/RECIPE.md
- [x] Registrasi: sidebar-nav LINKS + board.svg, site/mods.json grup Board, README root, estro/mods/board/RECIPE.md
- [x] herdr-app check board/mods/board — pass (1 warning timer.every, tidak fatal)
- [x] Full suite: 545 tests, 539 pass, 4 fail (semua di better-changes/better-files, mod yang tidak tersentuh; kegagalan lingkungan Windows yang sudah ada), 2 skipped
- [x] node site/build.cjs — 12 halaman, 11 dari README

## Tombol Board di footer sidebar

Status: selesai.

- [x] better-sidebar/mods/better-sidebar/icons/board.svg
- [x] footer.js: tombol "board" setelah notes, run("mod.open", { name: "board" })
- [x] tests/agents.test.cjs: urutan id jadi settings, mod-settings, notes, board, machine + klik board dicek
- [x] README better-sidebar: paragraf Footer menyebut ikon Board
- [x] node --test better-sidebar/tests/*.test.cjs — 79/79 pass
- [x] node site/build.cjs — 12 halaman

Next: tidak ada. Menunggu keputusan maintainer (commit hanya jika diminta).
