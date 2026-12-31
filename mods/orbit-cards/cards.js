// Reads Orbit's kanban through `orbit-link call --app herdr`. There is no token: this computer is
// connected in Orbit (MCP hub > Agents > Connect app) and orbit-link signs each request. Only the
// three read tools below are ever named.
import { exec } from "herdr";

const SERVER = "orbit"; // the id of the "orbit://self" connection in MCP hub
const READ = ["kanban_boards", "kanban_cards", "kanban_card"];
const PATH = 'PATH="$HOME/bin:$HOME/go/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"';
export const GROUPS = [
  ["Needs you", ["waiting_input", "failed"]],
  ["Running", ["in_progress"]],
  ["Review", ["review"]],
];

// Card text may be written by others: it is only ever drawn, with control characters removed.
const plain = (v, max) => String(v ?? "").replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, max);

export class Stop extends Error {}

async function call(tool, args) {
  if (!READ.includes(tool)) throw new Error("not a read tool");
  const r = await exec("sh", ["-c", `${PATH} exec orbit-link call --app herdr "$@"`, "sh", `${SERVER}/${tool}`, JSON.stringify(args)], { timeout: 45000 });
  // 3: the owner has not allowed this tool. Asking again would pile up approval requests.
  if (r.code === 3) throw new Stop(`Orbit asks for approval. In MCP hub > Rules, check the rules for ${SERVER}/kanban_boards, ${SERVER}/kanban_cards and ${SERVER}/kanban_card.`);
  if (r.code === 127) throw new Stop("orbit-link is not installed on this computer.");
  if (r.code !== 0) {
    const why = plain(r.stderr || r.stdout, 400).trim();
    // Nothing changes by asking again until the owner has done something.
    if (/has no connection for/.test(why)) throw new Stop(why);
    // An orbit-link from before `--app` reads it as the tool's name and answers with its usage.
    if (/for example: orbit-link call/.test(why)) throw new Stop("Update orbit-link on this computer: connecting an app needs version 7.");
    throw new Error(why || `orbit-link exited with ${r.code}`);
  }
  return JSON.parse(r.stdout);
}

export async function load() {
  const boards = (await call("kanban_boards", {})).boards.filter((b) => !b.archived && b.open > 0);
  const cards = [];
  let more = false;
  // One after another: a handful of boards, and no burst against the hub.
  for (const b of boards) {
    const got = await call("kanban_cards", { board: b.id });
    more ||= Boolean(got.more);
    for (const c of got.cards) {
      if (GROUPS.some(([, states]) => states.includes(c.status))) cards.push({ id: c.id, title: plain(c.title, 200), status: c.status, priority: c.priority, board: plain(b.name, 60) });
    }
  }
  return { cards, boards: boards.length, more, at: Date.now() };
}

export async function detail(id) {
  const got = await call("kanban_card", { card: id });
  return {
    prompt: plain(got.card.prompt, 4000),
    acceptance: plain(got.card.acceptance, 2000),
    workspace: plain(got.card.workspace, 80),
    base: plain(got.card.base, 200),
    comments: got.comments.slice(-5).map((c) => ({ author: plain(c.author, 60), body: plain(c.body, 1000) })),
  };
}

export const needsYou = (data) => data.cards.filter((c) => GROUPS[0][1].includes(c.status)).length;
