# orbit-herdr

My window for [Herdr](https://herdr.dev): workspaces and their agents in the sidebar, Power Tools' panels, a new-workspace dialog, keys like cmux, and a moon that shows whether an agent needs me.

![The window](docs/shots/1-window.png)

## Install

Needs Herdr 0.1.21 on macOS, open, and Node.

```sh
node install.mjs --dry-run   # what would change
node install.mjs             # back up, install, switch to the layout
node install.mjs --remove    # take it out and give the keys back
```

A key you changed yourself is left alone and listed. In `settings.json` only `notifications` changes, to `system` (macOS notifications); `--remove` puts it back.

If the window breaks, `Ctrl+Alt+Shift+Escape` returns to Herdr's default.

## Keys

| Key | Action |
| --- | --- |
| `Cmd+1` to `9` | Workspace |
| `Ctrl+1` to `9` | Tab |
| `Cmd+P` | Agents, tabs and files, by workspace; waiting agents first |
| `Cmd+Shift+U` | Agent that has waited longest, then the next |
| `Cmd+W` | Close the pane; the last one closes the tab |
| `Cmd+Shift+W` | Close the workspace |
| `Ctrl+Cmd+[`, `]` | Previous, next workspace |
| `Cmd+R`, `Cmd+Shift+R` | Rename tab, workspace |
| `Cmd+Option+B` | Right panel |
| `Ctrl+Shift+H J K L` | Resize the pane |
| `Cmd+Shift+O` | Open the folder in an editor |
| `Ctrl+Cmd+O` | Orbit cards |
| `Cmd+N` | New workspace: folder, agent, worktree |
| `Cmd+O` | Go to file |
| `Cmd+Shift+F` | Search the project |
| `Cmd+Shift+E`, `Ctrl+Cmd+G` | File editor, Git panel |
| `Ctrl+Cmd+U` | Agent usage |
| `Alt+Q` | Quick actions |
| `Ctrl+Shift+M` | Machine stats |
| `Cmd+Shift+H` | Hide names, for screen sharing |
| `Cmd+Shift+Left`, `Right` | Back, forward |
| `Ctrl+Cmd+M`, `P` | Spotify player, play or pause |

## What is in it

| Path | From | Changed |
| --- | --- | --- |
| `mods/orbit-moon`, `mods/new-workspace`, `mods/orbit-cards`, `themes/fase.json`, `backgrounds`, `art` | Own work | |
| `mods/spaces-sidebar` | herdr-powertools 25d54f0 | Status circle with the workspace number; lettered tiles on the folded rail; New space opens the dialog; New folder button moved to the right-click menu |
| `mods/go-to` | herdr-powertools 25d54f0 | Grouped per workspace; finds files (`match.js`, `ops.js`, `sh.js` copied from `go-to-file`) |
| `mods/agent-usage` | herdr-powertools 25d54f0 | Nothing on the folded rail until there is a reading |
| `mods/side-names` | herdr-powertools 25d54f0 | New space opens the dialog |
| `mods/git-panel` | herdr-powertools 25d54f0 | Commit message writer off (`write.js`) |
| `mods/open-with` | herdr-kanso 5eaef55 | No |
| Every other mod | herdr-powertools 25d54f0 | No |
| `layouts/orbit.json` | herdr-powertools' layout, itself from Herdr's `main` | Database panel and holiday extras out; moon added; theme |

Database Explorer is the one feature left out.

## Agent usage and accounts

Claude, Codex, agy and the other agents are in one widget. Its online quota checks are off, so it runs none of those CLIs until you turn a check on in Power Tools Settings. Claude's limits need the status line helper set up from the same page. Issues uses the `gh` sign-in you already have.

Test files of the copied mods are left out. [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) and [herdr-kanso](https://github.com/jlopezlira/herdr-kanso) are Apache 2.0; see `licenses/`.

To take an update, compare the new version with the commit above, copy what is wanted, and repeat the changes in this table.

## Orbit cards

The status bar shows how many Orbit cards need me; clicking it lists them with what is running and waiting for review. A card's **Open as workspace** fills the New workspace dialog with its repository folder (remembered per Orbit workspace) and a new branch from the card's base branch. It only reads from Orbit, through `orbit-link call`, so the agent token stays in orbit-link's store and the mod never sees it. It reads every 2 minutes while the window is visible.

Set up once:

1. In Orbit, MCP hub > Agents: add an agent for Herdr with the `orbit` connection.
2. In MCP hub > Rules, let it run `orbit/kanban_boards`, `orbit/kanban_cards` and `orbit/kanban_card` without approval.
3. On the Mac, save its four values: `orbit-link set ORBIT_MCP_URL`, then `ORBIT_MCP_TOKEN`, `ORBIT_MCP_ACCESS_ID`, `ORBIT_MCP_ACCESS_SECRET`. Type them there, never in a chat.

On each board, choose what agents may see; a board set to none does not show up.

## Rules

- No secrets, private settings or office data here.
- A new mod is read before it goes in: what it runs, reads and sends.
- No mod of my own sends code to an AI provider or types into an agent. The Git panel's writer stays off.
