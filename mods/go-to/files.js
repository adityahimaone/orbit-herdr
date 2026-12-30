// Orbit: the files of the open workspaces on this computer, listed the way Go to File lists them.
import { home, panes } from "herdr";
import * as match from "./match.js";
import * as ops from "./ops.js";

const ACTIVE = 8, OTHER = 4, IDLE = 5;

// Where a workspace's files are: its own folder, else where its shown tab's first terminal is.
export function folderOf(space) {
  const tab = space.tabs.find(t => t.active) ?? space.tabs[0];
  return space.folder || panes().find(p => p.tab === tab?.id && p.cwd)?.cwd || "";
}

export class Files {
  constructor() {
    this.lists = new Map(); // space id -> { root, paths, ix, recent } or "loading" / "failed"
    this.busy = false;
  }

  // One listing at a time, the shown workspace first. The home folder is never listed.
  load(spaces, everything, cx) {
    if (this.busy) return;
    const local = spaces.filter(s => !s.machine).sort((a, b) => Number(b.active) - Number(a.active));
    const next = (everything ? local : local.filter(s => s.active))
      .find(s => !this.lists.has(s.id) && folderOf(s) && folderOf(s) !== home());
    if (!next) return;
    this.busy = true;
    this.lists.set(next.id, "loading");
    cx.spawn(async cx => {
      const got = await ops.list(folderOf(next), null).catch(error => ({ error: String(error?.message ?? error) }));
      this.lists.set(next.id, got.error ? "failed" : {
        root: got.root, ix: match.index(got.paths), paths: got.paths,
        project: ops.key(got.root, null),
      });
      this.busy = false;
      this.load(spaces, everything, cx);
      cx.notify();
    });
  }

  // The rows of one workspace for what is typed. `seen`: folders already listed under another one.
  of(space, query, seen) {
    const list = this.lists.get(space.id);
    if (!list || typeof list === "string" || seen.has(list.root)) return [];
    seen.add(list.root);
    const terms = match.parse(query).terms;
    const recent = ops.recent(list.project);
    let paths;
    if (terms.length) {
      const found = match.rank(list.ix, terms, space.active ? ACTIVE : OTHER, new Set(recent));
      paths = found.rows.map(i => list.paths[i]);
    } else {
      if (!space.active) return [];
      const rest = list.paths.filter(p => !p.startsWith(".") && !recent.includes(p));
      paths = [...recent, ...rest].slice(0, IDLE);
    }
    return paths.map(path => ({ path, root: list.root, project: list.project }));
  }
}
