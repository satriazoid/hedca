# My Status

1. Copy `mods/my-status/` into `~/.config/herdr-app/mods/my-status/`.
2. In the layout's status row, add one block per part:
   `{ "mod": "my-status", "props": { "part": "commands" } }` and `{ "mod": "my-status", "props": { "part": "machine" } }`
3. Check with `herdr-app check mods/my-status`, then reload the layout.
