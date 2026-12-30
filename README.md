# orbit-herdr

My window for [Herdr](https://herdr.dev): one list of workspaces with their agents, a Git panel, keys like cmux, and a moon that shows whether an agent needs me.

![The window](docs/shots/1-window.png)

## Install

Needs Herdr 0.1.21 on macOS, open, and Node.

```sh
node install.mjs --dry-run   # what would change
node install.mjs             # back up, install, switch to the layout
node install.mjs --remove    # take it out and give the keys back
```

A key you changed yourself is left alone and listed. Nothing in `settings.json` changes.

If the window breaks, `Ctrl+Alt+Shift+Escape` returns to Herdr's default.

## Keys

| Key | Action |
| --- | --- |
| `Cmd+1` to `9` | Workspace |
| `Ctrl+1` to `9` | Tab |
| `Cmd+P` | Go to; waiting agents first |
| `Cmd+Shift+U` | Agent that has waited longest, then the next |
| `Cmd+W` | Close the pane; the last one closes the tab |
| `Cmd+Shift+W` | Close the workspace |
| `Ctrl+Cmd+[`, `]` | Previous, next workspace |
| `Cmd+R`, `Cmd+Shift+R` | Rename tab, workspace |
| `Cmd+Option+B` | Right panel |
| `Ctrl+Shift+H J K L` | Resize the pane |
| `Cmd+Shift+O` | Open the folder in an editor |

## What is in it

| Path | From | Changed |
| --- | --- | --- |
| `mods/orbit-moon`, `themes/fase.json`, `backgrounds`, `art` | Own work | |
| `mods/spaces-sidebar` | herdr-powertools 25d54f0 | Status circle with the workspace number (`marks.js`, `main.js`) |
| `mods/git-panel` | herdr-powertools 25d54f0 | Commit message writer off (`write.js`) |
| `mods/git-diff`, `mods/go-to` | herdr-powertools 25d54f0 | No |
| `mods/open-with` | herdr-kanso 5eaef55 | No |
| `layouts/orbit.json` | herdr-powertools' layout, itself from Herdr's `main` | Trimmed; moon added |

Test files of the copied mods are left out. [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) and [herdr-kanso](https://github.com/jlopezlira/herdr-kanso) are Apache 2.0; see `licenses/`.

To take an update, compare the new version with the commit above, copy what is wanted, and repeat the changes in this table.

## Rules

- No secrets, private settings or office data here.
- A new mod is read before it goes in: what it runs, reads and sends.
- No mod sends code to an AI provider or types into an agent.
