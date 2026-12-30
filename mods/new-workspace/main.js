// New workspace: pick the folder, what to start in it and, for a git repository, a new worktree.
// It runs git on this computer only, and only `worktree add` changes anything.
import { View, div } from "gpui-kit";
import { h_flex, v_flex, Button, Input, InputState } from "gpui-base";
import { appHome, checking, closeOverlay, exec, focused, home, knownAgents, notify, panes, pickFolder, props, readTextFile, run, spaces, theme, writeTextFile } from "herdr";

const STORE = () => `${appHome()}/data/new-workspace.json`;
const RECENTS = 6;
const short = (folder) => (folder.startsWith(home()) ? "~" + folder.slice(home().length) : folder);
const base = (folder) => folder.replace(/\/+$/, "").split("/").pop() || folder;
const git = (folder, args) => exec("git", ["-C", folder, ...args], { timeout: 30000 });

export default class NewWorkspace extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    const f = focused();
    const space = spaces().find((s) => s.id === f?.space) ?? spaces().find((s) => s.active);
    const here = space?.machine ? null : f?.cwd || panes().find((p) => p.focused)?.cwd || space?.folder;
    this.folder = here || home();
    // From a card (orbit-cards): its workspace name, base branch and a branch name to start with.
    const from = props() ?? {};
    this.hint = from.hint ?? "";
    this.base = from.base ?? "";
    this.wanted = from.branch ?? "";
    this.known = {};
    this.recent = [];
    this.agents = [];
    this.pick = "shell";
    this.worktree = Boolean(this.wanted);
    this.repo = null;
    this.error = null;
    this.busy = false;
    this.branch = InputState.new({ placeholder: "Branch name, for example fix/login" });
    if (this.wanted) this.branch.set_value(this.wanted);
    this.branch.on("submit", (_e, cx) => this.create(cx));
    this.branch.on("change", (_e, cx) => { this.error = null; cx.notify(); });
    if (checking()) return;
    cx.spawn(async (cx) => {
      const saved = await this.load();
      this.recent = saved.recent ?? [];
      this.pick = saved.pick ?? "shell";
      this.known = saved.known ?? {};
      // The folder used for this workspace before, else an open one with its name.
      if (this.hint) {
        const match = this.known[this.hint] ?? [...this.recent, ...spaces().filter((s) => !s.machine).map((s) => s.folder)]
          .find((f) => f && base(f).toLowerCase() === this.hint.toLowerCase());
        if (match) this.choose(match, cx);
      }
      this.agents = await knownAgents().then((all) => all.filter((a) => a.installed)).catch(() => []);
      cx.notify();
    });
    this.inspect(cx);
  }

  async load() {
    try { return JSON.parse((await readTextFile(STORE())) ?? "{}"); } catch { return {}; }
  }

  async save() {
    const before = await readTextFile(STORE());
    const recent = [this.folder, ...this.recent.filter((f) => f !== this.folder)].slice(0, RECENTS);
    const known = this.hint ? { ...this.known, [this.hint]: this.folder } : this.known;
    await writeTextFile(STORE(), JSON.stringify({ recent, pick: this.pick, known }) + "\n", before);
  }

  // Is the chosen folder inside a git repository? Only then is a worktree offered.
  inspect(cx) {
    const folder = this.folder;
    this.repo = null;
    cx.spawn(async (cx) => {
      const r = await git(folder, ["rev-parse", "--show-toplevel"]).catch(() => null);
      if (folder !== this.folder) return;
      this.repo = r?.code === 0 ? r.stdout.trim() : null;
      if (!this.repo && !this.wanted) this.worktree = false;
      cx.notify();
    });
  }

  choose(folder, cx) {
    this.folder = folder;
    this.error = null;
    this.inspect(cx);
    cx.notify();
  }

  browse(cx) {
    cx.spawn(async (cx) => {
      const folder = await pickFolder({ prompt: "Use this folder" });
      if (folder) this.choose(folder, cx);
    });
  }

  folders() {
    const open = spaces().filter((s) => !s.machine && s.folder).map((s) => s.folder);
    return [...new Set([this.folder, ...this.recent, ...open])].filter((f) => f !== home()).slice(0, RECENTS);
  }

  async addWorktree() {
    const branch = this.branch.value().trim();
    if (!branch) throw new Error("Type a branch name for the worktree.");
    if ((await git(this.repo, ["check-ref-format", "--branch", branch])).code !== 0) throw new Error(`"${branch}" is not a valid branch name.`);
    const target = `${this.repo}-${branch.replace(/[^A-Za-z0-9._-]+/g, "-")}`;
    const exists = (await git(this.repo, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`])).code === 0;
    const r = await git(this.repo, exists ? ["worktree", "add", target, branch] : ["worktree", "add", "-b", branch, target, ...(await this.from())]);
    if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().slice(0, 300));
    return target;
  }

  // The commit a new branch starts at: the card's base branch, here or on origin, else where the repo is.
  async from() {
    if (!this.base) return [];
    for (const ref of [`refs/heads/${this.base}`, `refs/remotes/origin/${this.base}`]) {
      if ((await git(this.repo, ["rev-parse", "--verify", "--quiet", ref])).code === 0) return [ref];
    }
    throw new Error(`The base branch "${this.base}" is not in this repository. Fetch it first.`);
  }

  create(cx) {
    if (this.busy) return;
    this.busy = true;
    this.error = null;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        if (this.worktree && !this.repo) throw new Error("This folder is not a git repository. Choose the card's repository, or turn New worktree off.");
        const folder = this.worktree ? await this.addWorktree() : this.folder;
        const agent = this.agents.find((a) => a.name === this.pick);
        await this.save().catch(() => {});
        run("space.new", { folder, name: base(folder), machine: null, ...(agent ? { argv: agent.run } : {}) });
        closeOverlay(props().overlay);
      } catch (error) {
        this.error = String(error?.message ?? error);
        this.busy = false;
        notify({ title: "Could not create the workspace", body: this.error, level: "error" });
        cx.notify();
      }
    });
  }

  render(cx) {
    const t = theme();
    const muted = t.muted ?? t.dim;
    const line = t.border ?? t.input;
    const lit = t.selected ?? t.hover;
    const label = (text) => div().text_size(12).font_semibold().text_color(muted).child(text);
    const chip = (id, text, on, act) => Button.new(id).h(28).px(10).rounded(6).border_1()
      .border_color(on ? t.accent : line).text_size(13).text_color(t.foreground)
      .when(on, (el) => el.bg(lit))
      .hover((s) => s.bg(lit))
      .on_click((_e, cx) => act(cx))
      .child(text);
    const row = (folder, i) => Button.new(`folder-${i}`).w_full().h(30).px(10).rounded(6).items_center().justify_start()
      .when(folder === this.folder, (el) => el.bg(lit))
      .hover((s) => s.bg(lit))
      .on_click((_e, cx) => this.choose(folder, cx))
      .child(div().truncate().text_size(13).text_color(t.foreground).child(short(folder)));
    return v_flex().id("new-workspace").track_focus(this.handle).w_full().p(16).gap(12)
      .on_key_down((ev, cx) => {
        if (ev.key === "escape") closeOverlay(props().overlay);
        else if (ev.key === "enter") this.create(cx);
        else return;
        cx.stop_propagation();
      })
      .child(div().text_size(16).font_semibold().text_color(t.foreground).child("New workspace"))
      .when(Boolean(this.hint), (el) => el.child(div().text_size(12).text_color(muted).child(`For a card in "${this.hint}"${this.base ? `, from ${this.base}` : ""}. Check the folder.`)))
      .child(v_flex().gap(4)
        .child(label("Folder"))
        .children(this.folders().map(row))
        .child(h_flex().child(chip("browse", "Choose folder…", false, (cx) => this.browse(cx)))))
      .child(v_flex().gap(6)
        .child(label("Start"))
        .child(h_flex().flex_wrap().gap(6)
          .child(chip("shell", "Empty shell", !this.agents.some((a) => a.name === this.pick), (cx) => { this.pick = "shell"; cx.notify(); }))
          .children(this.agents.map((a, i) => chip(`agent-${i}`, a.name, this.pick === a.name, (cx) => { this.pick = a.name; cx.notify(); })))))
      .when(Boolean(this.repo) || this.worktree, (el) => el.child(v_flex().gap(6)
        .child(label("Git"))
        .child(h_flex().child(chip("worktree", "New worktree", this.worktree, (cx) => {
          this.worktree = !this.worktree;
          if (this.worktree) this.branch.focus();
          cx.notify();
        })))
        .when(this.worktree, (el) => el.child(Input.new(this.branch).h(32).px(8).rounded(6).border_1().border_color(line).text_color(t.foreground)))))
      .when(Boolean(this.error), (el) => el.child(div().text_size(12).text_color(t.ansi1).child(this.error)))
      .child(h_flex().justify_end().gap(8)
        .child(chip("cancel", "Cancel", false, () => closeOverlay(props().overlay)))
        .child(chip("create", this.busy ? "Creating…" : "Create", true, (cx) => this.create(cx))));
  }
}
