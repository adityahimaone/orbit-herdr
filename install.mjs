#!/usr/bin/env node
// node install.mjs            back up, copy the kit, merge the keys, switch to the layout
// node install.mjs --dry-run  say what would change
// node install.mjs --remove   take the kit out again and give the keys back
// HERDR_APP_HOME picks another home than ~/.config/herdr-app.
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = process.env.HERDR_APP_HOME || join(homedir(), ".config", "herdr-app");
const flags = new Set(process.argv.slice(2));
const dry = flags.has("--dry-run"), remove = flags.has("--remove");
const unknown = [...flags].find(f => !["--dry-run", "--remove"].includes(f));
const stop = why => { console.error(`Stopped: ${why}`); process.exit(1); };
if (unknown) stop(`unknown option ${unknown}`);
if (!existsSync(app)) stop(`${app} does not exist. Open Herdr once first.`);

const mark = join(app, "data", "orbit-herdr.json"); // which paths are ours
const files = ["layouts/orbit.json", "themes/fase.json", "backgrounds/sky.png",
  ...readdirSync(join(here, "mods")).map(m => `mods/${m}`)];
const read = path => JSON.parse(readFileSync(path, "utf8"));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const herdr = (...args) => execFileSync("herdr-app", args, { encoding: "utf8", timeout: 120000, env: { ...process.env, HERDR_APP_HOME: app } });
const ours = existsSync(mark) ? read(mark).files : [];

// macOS notifications. Settings > Alerts has the same switch; a choice made after installing stays.
function alerts(back) {
  const path = join(app, "settings.json");
  const all = existsSync(path) ? read(path) : {};
  const before = existsSync(mark) ? read(mark).notifications : undefined;
  if (back) {
    if (before === undefined || all.notifications !== "system") return;
    if (before === null) delete all.notifications; else all.notifications = before;
  } else {
    if (before !== undefined || all.notifications === "system") return;
    if (!dry) writeFileSync(mark, JSON.stringify({ ...read(mark), notifications: all.notifications ?? null }, null, 2) + "\n");
    all.notifications = "system";
  }
  if (!dry) writeFileSync(path, JSON.stringify(all, null, 2) + "\n");
  console.log(`Notifications ${dry ? "to set" : "set"}: ${all.notifications ?? "Herdr's default"}`);
}

// A check that is slow (Herdr is still reloading what was just copied) is tried once more. A mod
// that cannot be checked is named at the end; it never leaves the install half done.
function checkMods(mods) {
  const unchecked = [];
  for (const f of mods) {
    let error;
    for (let tries = 0; tries < 2; tries++) {
      try { herdr("check", join(app, f)); error = null; break; }
      catch (e) { error = e; if (e.code !== "ETIMEDOUT") break; }
    }
    if (!error) { console.log(`Check passed: ${f}`); continue; }
    const why = error.code === "ETIMEDOUT" ? "no answer in 2 minutes" : String(error.stderr || error.message).trim().split("\n")[0];
    console.log(`Check NOT passed: ${f}: ${why}`);
    unchecked.push(f);
  }
  if (unchecked.length) {
    console.log(`Not checked or failed: ${unchecked.join(", ")}`);
    process.exitCode = 1;
  }
}

function backup() {
  const to = `${app}-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}`;
  cpSync(app, to, { recursive: true, filter: p => { const s = lstatSync(p); return s.isFile() || s.isDirectory() || s.isSymbolicLink(); }, verbatimSymlinks: true });
  console.log(`Backup: ${to}`);
}

// A key you changed yourself stays yours, and is reported.
function keys(back) {
  const path = join(app, "keys.json");
  const all = existsSync(path) ? read(path) : {};
  const changed = [], kept = [];
  for (const [section, wanted] of Object.entries(read(join(here, "keys.json")))) {
    const now = (all[section] ??= {});
    const at = section === "global" ? "" : `${section}: `;
    for (const [key, { from, to }] of Object.entries(wanted)) {
      const [want, old] = back ? [from, to] : [to, from];
      const is = now[key] ?? null;
      if (same(is, want)) continue;
      if (!same(is, old) && !(is === null && !back)) { kept.push(`${at}${key}: ${JSON.stringify(is)}`); continue; }
      if (want === null) delete now[key]; else now[key] = want;
      changed.push(at + key);
    }
    if (!Object.keys(now).length) delete all[section];
  }
  if (!dry && changed.length) writeFileSync(path, JSON.stringify(all, null, 2) + "\n");
  console.log(`Keys ${dry ? "to change" : "changed"}: ${changed.join(", ") || "none"}`);
  if (kept.length) console.log(`Keys left as you set them:\n  ${kept.join("\n  ")}`);
}

if (remove) {
  if (!ours.length) stop("the kit is not installed here.");
  if (!dry) { backup(); herdr("do", "layout.switch", '{"name":"main"}'); }
  keys(true);
  alerts(true);
  for (const f of ours) { console.log(`Remove ${f}`); if (!dry) rmSync(join(app, f), { recursive: true, force: true }); }
  if (!dry) rmSync(mark, { force: true });
} else {
  const taken = files.filter(f => existsSync(join(app, f)) && !ours.includes(f));
  if (taken.length) stop(`these already exist and are not from this kit: ${taken.join(", ")}`);
  if (!dry) backup();
  for (const f of files) {
    console.log(`${dry ? "Would copy" : "Copy"} ${f}`);
    if (dry) continue;
    mkdirSync(dirname(join(app, f)), { recursive: true });
    if (ours.includes(f)) rmSync(join(app, f), { recursive: true, force: true });
    cpSync(join(here, f), join(app, f), { recursive: true });
  }
  if (!dry) { mkdirSync(dirname(mark), { recursive: true }); writeFileSync(mark, JSON.stringify({ ...(existsSync(mark) ? read(mark) : {}), files: [...new Set([...ours, ...files])] }, null, 2) + "\n"); }
  if (!dry) checkMods(files.filter(f => f.startsWith("mods/")));
  keys(false);
  alerts(false);
  if (!dry) { herdr("do", "layout.switch", '{"name":"orbit"}'); console.log(herdr("status").match(/"errors": \[[^]*?\]/)?.[0] ?? "status has no errors field"); }
}
