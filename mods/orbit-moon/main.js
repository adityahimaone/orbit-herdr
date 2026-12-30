// The moon under the sidebar. Its phase is the most urgent agent; a click goes there.
// Static pictures only: it draws again when an agent's state changes, never on a timer.
import { View, div, image } from "gpui-kit";
import { agents, nextCommand, run, theme } from "herdr";

const order = ["blocked", "done", "working"];
const words = {
  blocked: n => `${n} ${n === 1 ? "needs" : "need"} you`,
  done: n => `${n} finished`,
  working: n => `${n} working`,
  idle: () => "All quiet",
};

// Longest waiting first. From one of them, the next one.
function goTo(state) {
  const list = agents().filter(a => a.status === state).sort((a, b) => (a.since ?? 0) - (b.since ?? 0));
  const next = list[(list.findIndex(a => a.focused) + 1) % list.length];
  if (next) run("agent.focus", { terminal: next.address });
}

const urgent = () => order.find(s => agents().some(a => a.status === s)) ?? "idle";

export default class OrbitMoon extends View {
  init(_props, cx) {
    cx.spawn(async () => { for (;;) if (await nextCommand() === "next") goTo(urgent()); });
  }

  render(cx) {
    const t = theme(), all = agents();
    const state = urgent();
    const count = all.filter(a => a.status === state).length;
    const color = { blocked: t.blocked, done: t.done, working: t.accent }[state] ?? t.dim;
    const moon = div().id("moon").relative().size_full().overflow_hidden()
      .on_size_change((size, cx) => {
        const narrow = size.width < 160;
        if (narrow !== this.narrow) { this.narrow = narrow; cx.notify(); }
      })
      .when(state !== "idle", el => el.cursor_pointer()
        .on_click(() => goTo(state)));
    // On the rail: the moon alone, with the count under it.
    if (this.narrow) return moon.flex().flex_col().items_center().justify_end().pb(8).gap(2)
      .tooltip(words[state](count))
      .child(image(`mods/orbit-moon/rail-${state}.png`).w(36).h(36))
      .when(state !== "idle", el => el.child(div().text_size(12).font_semibold().text_color(color).child(String(count))));
    return moon
      .child(image(`mods/orbit-moon/${state}.png`).w(268).h(260))
      .child(div().absolute().left(12).bottom(12).px(8).py(3).rounded(6).bg(t.chrome).text_size(12.5).font_semibold().text_color(color)
        .child(words[state](count)));
  }
}
