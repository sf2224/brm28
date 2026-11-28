// Модальні вікна на основі <dialog>: фокус, Escape, повернення фокусу.
import { h, esc, I, ICON } from "./core.js";

export function openDialog(title, body, opts = {}) {
  const prevFocus = document.activeElement;
  const d = h("dialog", { class: "dlg" + (opts.wide ? " wide" : ""), "aria-labelledby": "dlg-title" });
  d.innerHTML = `<div class="dlg-h"><h2 id="dlg-title">${esc(title)}</h2><button type="button" class="dlg-x" aria-label="${esc(I.t.close)}">${ICON.close}</button></div><div class="dlg-b"></div>`;
  const b = d.querySelector(".dlg-b");
  typeof body === "string" ? (b.innerHTML = body) : b.append(body);
  document.getElementById("overlay-root").append(d);
  d.querySelector(".dlg-x").addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  d.addEventListener("close", () => { d.remove(); opts.onClose?.(); prevFocus?.focus?.(); });
  d.showModal();
  return d;
}
