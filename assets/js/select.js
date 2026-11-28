// Власні випадні списки ІМІ замість системних.
// Нативний <select> лишається джерелом значення (форми, обробники change, доступність через кнопку-combobox),
// а користувач бачить кнопку й список у стилі сайту. Нові <select> на сторінці підхоплюються автоматично.

const NATIVE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
const NATIVE_IDX = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
let uid = 0, open = null;

function optionsOf(sel) {
  const out = [];
  [...sel.children].forEach((ch) => {
    if (ch.tagName === "OPTGROUP") { out.push({ group: ch.label }); [...ch.children].forEach((o) => out.push({ o })); }
    else if (ch.tagName === "OPTION") out.push({ o: ch });
  });
  return out;
}

function enhance(sel) {
  if (sel.dataset.dd || sel.multiple || sel.size > 1) return;
  sel.dataset.dd = "1";
  let wrap = sel.parentElement;
  if (!wrap.classList.contains("select")) { wrap = document.createElement("span"); wrap.className = "select"; sel.before(wrap); wrap.append(sel); }
  wrap.classList.add("dd");
  const id = sel.id || `dd-${++uid}`;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "dd-btn"; btn.id = `${id}-dd`;
  btn.setAttribute("role", "combobox"); btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
  const lab = sel.id ? document.querySelector(`label[for="${CSS.escape(sel.id)}"]`) : null;
  if (lab) { lab.htmlFor = btn.id; lab.id ||= `${btn.id}-l`; btn.setAttribute("aria-labelledby", `${lab.id} ${btn.id}`); }
  else if (sel.getAttribute("aria-label")) btn.setAttribute("aria-label", sel.getAttribute("aria-label"));
  btn.innerHTML = `<span class="dd-v"></span>`;
  sel.after(btn);
  sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true"); sel.classList.add("dd-native");
  const sync = () => { const o = sel.options[sel.selectedIndex]; btn.querySelector(".dd-v").textContent = o ? o.textContent : ""; btn.disabled = sel.disabled; };
  Object.defineProperty(sel, "value", { configurable: true, get() { return NATIVE.get.call(this); }, set(v) { NATIVE.set.call(this, v); sync(); } });
  Object.defineProperty(sel, "selectedIndex", { configurable: true, get() { return NATIVE_IDX.get.call(this); }, set(v) { NATIVE_IDX.set.call(this, v); sync(); } });
  sel.addEventListener("change", sync);
  sync();
  btn.addEventListener("click", () => (open?.sel === sel ? close(true) : show(sel, btn)));
  btn.addEventListener("keydown", (e) => {
    if (open?.sel !== sel) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(sel, btn); }
      return;
    }
    keys(e);
  });
}

function show(sel, btn) {
  close(false);
  const pop = document.createElement("div");
  pop.className = "dd-pop" + (btn.closest(".select.dark") ? " dark" : "");
  pop.setAttribute("role", "listbox"); pop.id = `${btn.id}-list`;
  const items = optionsOf(sel);
  pop.innerHTML = items.map((it, i) => it.group != null
    ? `<div class="dd-g" role="presentation">${esc(it.group)}</div>`
    : `<div class="dd-o${it.o.disabled ? " off" : ""}" role="option" id="${pop.id}-${i}" data-i="${i}" aria-selected="${it.o.selected}"${it.o.disabled ? ' aria-disabled="true"' : ""}>${esc(it.o.textContent)}</div>`).join("");
  document.body.append(pop);
  btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-controls", pop.id);
  btn.closest(".select").classList.add("open");
  open = { sel, btn, pop, items, act: null };
  place();
  const cur = pop.querySelector('[aria-selected="true"]') || pop.querySelector(".dd-o:not(.off)");
  activate(cur, true);
  pop.addEventListener("pointerdown", (e) => e.preventDefault());
  pop.addEventListener("click", (e) => { const o = e.target.closest(".dd-o:not(.off)"); if (o) pick(o); });
  pop.addEventListener("pointermove", (e) => { const o = e.target.closest(".dd-o:not(.off)"); if (o && o !== open?.act) activate(o, false); });
}
function place() {
  if (!open) return;
  const { btn, pop } = open, r = btn.getBoundingClientRect(), vh = innerHeight, vw = innerWidth;
  const below = vh - r.bottom - 12, above = r.top - 12, up = below < 220 && above > below;
  const maxH = Math.max(160, Math.min(380, up ? above : below));
  pop.style.maxHeight = maxH + "px";
  const w = Math.max(r.width, 220);
  pop.style.minWidth = w + "px";
  const left = Math.min(Math.max(8, r.left), vw - Math.min(vw - 16, pop.offsetWidth || w) - 8);
  pop.style.left = left + "px";
  pop.style.top = (up ? r.top - 8 - Math.min(maxH, pop.scrollHeight) : r.bottom + 8) + "px";
}
function activate(o, scroll) {
  if (!open || !o) return;
  open.act?.classList.remove("act");
  open.act = o; o.classList.add("act");
  open.btn.setAttribute("aria-activedescendant", o.id);
  if (scroll) o.scrollIntoView({ block: "nearest" });
}
function move(d) {
  const all = [...open.pop.querySelectorAll(".dd-o:not(.off)")];
  let i = all.indexOf(open.act) + d;
  if (d === Infinity) i = all.length - 1; if (d === -Infinity) i = 0;
  activate(all[Math.max(0, Math.min(all.length - 1, i))], true);
}
let typed = "", typedT;
function keys(e) {
  const k = e.key;
  if (k === "ArrowDown") { e.preventDefault(); move(1); }
  else if (k === "ArrowUp") { e.preventDefault(); move(-1); }
  else if (k === "Home") { e.preventDefault(); move(-Infinity); }
  else if (k === "End") { e.preventDefault(); move(Infinity); }
  else if (k === "PageDown") { e.preventDefault(); move(8); }
  else if (k === "PageUp") { e.preventDefault(); move(-8); }
  else if (k === "Enter" || k === " ") { e.preventDefault(); if (open.act) pick(open.act); }
  else if (k === "Escape") { e.preventDefault(); close(true); }
  else if (k === "Tab") close(false);
  else if (k.length === 1) {
    clearTimeout(typedT); typed += k.toLowerCase(); typedT = setTimeout(() => { typed = ""; }, 600);
    const o = [...open.pop.querySelectorAll(".dd-o:not(.off)")].find((x) => x.textContent.toLowerCase().startsWith(typed));
    if (o) activate(o, true);
  }
}
function pick(o) {
  const { sel, items } = open, it = items[+o.dataset.i];
  close(true);
  if (!it.o.selected) {
    NATIVE.set.call(sel, it.o.value);
    sel.dispatchEvent(new Event("input", { bubbles: true }));
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
function close(focus) {
  if (!open) return;
  const { btn, pop } = open;
  pop.remove();
  btn.setAttribute("aria-expanded", "false"); btn.removeAttribute("aria-activedescendant"); btn.removeAttribute("aria-controls");
  btn.closest(".select")?.classList.remove("open");
  open = null;
  if (focus && btn.isConnected) btn.focus();
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

document.addEventListener("pointerdown", (e) => { if (open && !e.target.closest(".dd-pop") && !open.btn.contains(e.target)) close(false); });
addEventListener("resize", () => close(false));
addEventListener("scroll", (e) => { if (open && !(e.target instanceof Element && e.target.closest?.(".dd-pop"))) place(); }, true);

export function enhanceAll(root = document) { root.querySelectorAll("select").forEach(enhance); }
if (typeof document !== "undefined") {
  const run = () => enhanceAll();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.tagName === "SELECT") enhance(n); else if (n.querySelector) n.querySelectorAll("select").forEach(enhance); } })
    .observe(document.documentElement, { childList: true, subtree: true });
}
