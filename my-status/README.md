# My Status

A personal clone of Herdr's shipped `workspace-status` mod (v0.1.13), kept for the [my-orca](../my-orca/) layout. It draws the status row in two parts, chosen by `props.part`:

- `part: "commands"` — the command status of the focused terminal.
- `part: "machine"` — the machine's status.

The change from the shipped mod: the commands part also polls the focused branch's pull request every 60 seconds and shows its state.

## Install

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/munza/herdr-mods/tree/main/my-status
```

Place one block per part in the status row.
