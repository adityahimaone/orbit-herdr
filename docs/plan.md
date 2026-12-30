# Herdr harness for adit: plan

Status: approved by adit 2026-12-30 (steps 0 to 3).

## 1. Recommendation

**Use Power Tools as the base, keep 4 of its 19 features, and add your own look.** Do not use skillshare as the base.

| | Power Tools | skillshare |
| --- | --- | --- |
| What it is | A full workspace: sidebar, Git, diff, editor, search and more | Herdr's default window with one extra panel for syncing skills |
| Useful for you | Sidebar with agents under each space, Git graph, diff review, Go To | Little: Orbit already has a skills library, and the panel needs the skillshare program |
| Parts | Separate mods, easy to remove | One mod |
| License | Apache 2.0 | MIT |

## 2. Keep, remove, improve

### Keep

| Feature | Why |
| --- | --- |
| Spaces Sidebar | One list: workspaces with their agents, as in cmux. Folders too |
| Git Panel | Commit graph, branches, stage, commit, push by click |
| Git Diff | Side by side, changed words marked, notes on lines |
| Go To (`Cmd+P`) | Waiting agents first |

### Remove

| Feature | Why |
| --- | --- |
| Agent Usage | Largest part (13,000 lines). Can call `agy`, which answers 403 for you. Can come back later without `agy` |
| File Editor, File Explorer, Project Search, Go to File | You chose Zed. Herdr's own Files panel stays |
| Issues, Database Explorer | Orbit and other tools cover these |
| Machine Stats | Orbit shows your devices |
| Agents Sidebar | Its list is already under each space |
| Quick Actions, Back and Forward, Equalize Panes, Power Tools Settings | Not needed to start; easy to add one by one |
| Hide Names, Spotify Mini, holiday mascots | Not needed |
| Docker and DDEV search | Off by a switch, so it does not scan your folders |
| Commit message writer in Git Panel | Turned off, so a diff is never sent to an AI provider from here. Its "Set up writer" button is still visible and does nothing |

Result: 5 mods and about 15,900 lines, instead of 24 mods and about 67,200.

### Improve

| Change | What you get |
| --- | --- |
| Numbered circles | The number for `Cmd+1` to `9` shows the status: solid amber needs you, green finished, blue working |
| Moon | Dithered moon under the sidebar. Its phase and color follow the most urgent agent. A click goes there |
| Theme `fase` | Near-black and Orbit blue, amber only for "needs you" |
| `Cmd+Shift+U` | Goes to the agent that has waited longest; again for the next one |
| cmux keys | See section 4 |

## 3. Look

Real screenshots, sample data: `shots/1-window.png`, `2-git-panel.png`, `3-go-to.png`, `4-moon-states.png`.

The pictures together are under 20 KB and do not move. I first put a picture behind the whole window; that used about 60 MB more memory and clearly more processor time in my test, so I kept only the moon and a strip of sky behind the tabs. With that, memory is the same as plain Herdr (275 MB against 273 MB) and processor use is close (80% against 76%). The test machine has no graphics card, so only the comparison counts, not the numbers.

The moon can be switched off in Settings, Look.

## 4. Keys, like cmux

Unchanged because Herdr and cmux already agree: `Cmd+N`, `Cmd+T`, `Cmd+P`, `Cmd+Shift+P`, `Cmd+B`, `Cmd+D`, `Cmd+Shift+D`, `Cmd+Option+arrows`, `Cmd+Shift+Enter`, `Cmd+Shift+[` and `]`, `Cmd+F`, `Cmd+,`.

| Key | Action |
| --- | --- |
| `Cmd+1` to `9` | Workspace 1 to 9 |
| `Ctrl+1` to `9` | Tab 1 to 9 |
| `Cmd+W` | Close the focused pane; the last one closes the tab |
| `Cmd+Shift+W` | Close the workspace |
| `Ctrl+Cmd+[`, `]` | Previous, next workspace |
| `Cmd+R`, `Cmd+Shift+R` | Rename tab, rename workspace |
| `Cmd+Option+B` | Right panel (Files, Git) |
| `Ctrl+Shift+H J K L` | Resize the pane |
| `Cmd+Shift+U` | Next agent that needs you |

Your `~/.config/cmux/cmux.json` has 70 shortcuts. I compare them with this list during the install.

## 5. Install steps on the Mac

| Step | What happens | Done when |
| --- | --- | --- |
| 0. Backup | Copy `~/.config/herdr-app` to a dated folder | The copy lists the same files |
| 1. Kit | Copy layout `orbit`, theme `fase`, sky picture and 5 mods; switch to `orbit` | `herdr-app check` passes for each mod, `status` has no errors, screenshot matches |
| 2. Keys | Merge section 4 into your `keys.json`, keeping your own changes | Every key works |
| 3. Editor | Add the `open-with` mod for Zed (`Cmd+Shift+O`) | It opens the repo in Zed |
| 4. Try it | Use it two or three days | You tell me what annoys you |

Undo: `Cmd+Shift+L` switches to another layout, `Ctrl+Alt+Shift+Escape` always returns to Herdr's default, and the backup restores the rest.

## 6. Checked and not checked

Checked in the cloud: all 5 mods pass `herdr-app check`, the layout loads without errors, and `Cmd+1`, `Cmd+5`, `Cmd+3`, `Cmd+P`, `Cmd+R`, `Cmd+Shift+R` and `Cmd+Shift+U` do what they say.

Not checked:

- Anything on macOS, including battery use.
- The remaining keys in section 4.
- Committing, pushing or reviewing a real change with the Git panel.
- Every line of the kept code. I searched it for programs and network use; it runs `git` and other local programs, and pushes only when you click.

Power Tools changes often. The kit is a fixed copy (25d54f0), so updates come only when we take them on purpose.

## 7. Your decision

Install steps 0 to 3 on the Mac? Recommended: yes.
