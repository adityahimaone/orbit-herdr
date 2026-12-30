// Orbit cards: the count in the status bar, and the list it opens. Read only.
import { View, div } from "gpui-kit";
import { h_flex, v_flex, Button } from "gpui-base";
import { checking, closeOverlay, openOverlay, props, shared, setShared, theme, window } from "herdr";
import { GROUPS, Stop, detail, load, needsYou } from "./cards.js";

const DATA = "orbit-cards.data";
const branchFor = (title) => "card/" + (title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "") || "task");
const EVERY = 120000; // Orbit's database has a daily read limit, so no faster than this.

export default class OrbitCards extends View {
  init(_props, cx) {
    this.status = props()?.part === "status";
    this.handle = cx.focus_handle();
    if (!this.status) this.handle.focus();
    this.error = null;
    this.stopped = false;
    this.loading = false;
    this.open = null;
    this.body = null;
    if (checking()) return;
    this.refresh(cx);
    if (this.status) cx.timer.every(EVERY, (cx) => { if (window()?.visible !== false && !this.stopped) this.refresh(cx); else cx.notify(); });
    else cx.timer.every(1000, (cx) => cx.notify());
  }

  refresh(cx) {
    if (this.loading) return;
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        setShared(DATA, await load());
        this.error = null;
        this.stopped = false;
      } catch (error) {
        this.error = String(error?.message ?? error);
        this.stopped = error instanceof Stop;
      }
      this.loading = false;
      cx.notify();
    });
  }

  show(card, cx) {
    if (this.open === card.id) { this.open = null; cx.notify(); return; }
    this.open = card.id;
    this.body = null;
    cx.notify();
    cx.spawn(async (cx) => {
      const body = await detail(card.id).catch((error) => ({ error: String(error?.message ?? error) }));
      if (this.open !== card.id) return;
      this.body = body;
      cx.notify();
    });
  }

  // Hands the card to the New workspace dialog. Nothing happens until Create is pressed there.
  openWorkspace(card) {
    const { workspace, base } = this.body;
    closeOverlay(props().overlay);
    openOverlay({ mod: "new-workspace", kind: "dialog", props: { hint: workspace, base, branch: branchFor(card.title) } });
  }

  render() {
    const t = theme();
    const muted = t.muted ?? t.dim;
    const data = shared(DATA);
    const age = data ? Math.max(0, Math.round((Date.now() - data.at) / 60000)) : null;
    const stale = Boolean(this.error) || age > 5;

    if (this.status) {
      const n = data ? needsYou(data) : 0;
      return Button.new("orbit-cards-status").size_full().items_center().justify_center().rounded(6)
        .hover((s) => s.bg(t.hover ?? t.selected))
        .tooltip(this.error ?? (data ? `${n} Orbit cards need you` : "Orbit cards"))
        .on_click(() => openOverlay({ mod: "orbit-cards", kind: "dialog", props: {} }))
        .child(div().text_size(12).text_color(n && !stale ? t.accent : muted)
          .child(!data ? "Orbit –" : `Orbit ${n}${stale ? " (old)" : ""}`));
    }

    const small = (text, color = muted) => div().text_size(12).text_color(color).child(text);
    const block = (title, text) => (text ? v_flex().gap(2).child(small(title)).child(div().text_size(13).text_color(t.foreground).child(text)) : div());
    const row = (card) => v_flex().w_full().gap(6)
      .child(Button.new(`card-${card.id}`).w_full().h(34).px(10).gap(8).rounded(6).items_center().justify_between()
        .when(this.open === card.id, (el) => el.bg(t.selected ?? t.hover))
        .hover((s) => s.bg(t.hover ?? t.selected))
        .on_click((_e, cx) => this.show(card, cx))
        .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(t.foreground).child(card.title))
        .child(small(card.status === "failed" ? "failed" : card.board, card.status === "failed" ? t.ansi1 : muted)))
      .when(this.open === card.id, (el) => el.child(v_flex().px(10).pb(8).gap(8)
        .when(!this.body, (el) => el.child(small("Loading…")))
        .when(Boolean(this.body?.error), (el) => el.child(small(this.body.error, t.ansi1)))
        .when(Boolean(this.body) && !this.body?.error, (el) => el
          .child(block("Task", this.body.prompt))
          .child(block("Done when", this.body.acceptance))
          .child(block("Workspace", this.body.workspace))
          .child(block("Base branch", this.body.base))
          .children(this.body.comments.map((c) => block(c.author, c.body)))
          .child(h_flex().child(Button.new(`open-${card.id}`).h(28).px(10).rounded(6).border_1().border_color(t.accent).text_size(13).text_color(t.foreground)
            .hover((s) => s.bg(t.hover ?? t.selected))
            .on_click(() => this.openWorkspace(card))
            .child("Open as workspace"))))));
    const head = h_flex().items_center().justify_between()
      .child(div().text_size(16).font_semibold().text_color(t.foreground).child("Orbit cards"))
      .child(h_flex().gap(8).items_center()
        .child(small(this.loading ? "Reading…" : age === null ? "" : `Read ${age === 0 ? "just now" : `${age} min ago`}`))
        .child(Button.new("refresh").h(26).px(8).rounded(6).border_1().border_color(t.border ?? t.input).text_size(12).text_color(t.foreground)
          .on_click((_e, cx) => this.refresh(cx)).child("Refresh")));
    const groups = data ? GROUPS.map(([name, states]) => [name, data.cards.filter((c) => states.includes(c.status))]) : [];
    return v_flex().id("orbit-cards").track_focus(this.handle).w_full().h_full().p(16).gap(10)
      .on_key_down((ev, cx) => {
        if (ev.key === "escape") closeOverlay(props().overlay);
        else if (ev.key === "r") this.refresh(cx);
        else return;
        cx.stop_propagation();
      })
      .child(head)
      .when(Boolean(this.error), (el) => el.child(small(data ? `Old data. ${this.error}` : this.error, t.ansi1)))
      .child(v_flex().id("orbit-cards-list").flex_1().min_h(0).overflow_y_scrollbar().gap(14)
        .children(groups.map(([name, cards]) => v_flex().flex_none().gap(2)
          .child(small(`${name} · ${cards.length}`))
          .children(cards.map(row))))
        .when(Boolean(data) && !data.boards, (el) => el.child(small("No board is open to this agent, or none has open cards.")))
        .when(Boolean(data?.more), (el) => el.child(small("A board has more than 200 cards; only 200 were read."))));
  }
}
