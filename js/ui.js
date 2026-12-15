// Small helpers for building the settings panel and buttons.

// Band colors: WordPlay's color 0 to 3 use the shared band slots 1, 2, 3,
// and 5 (yellow, red, blue, and green), set with data-color like CueCard.
export function bandOf(color) {
  return ["1", "2", "3", "5"][color] || "1";
}

// h("button", { class: "btn", onclick: fn }, "Label") makes an element.
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

// A titled group of settings.
export function section(title, ...children) {
  return h("section", { class: "panel-section" }, h("h3", {}, title), ...children);
}

// A row of buttons where one is picked (like Easy / Medium / Hard).
export function segmented(label, options, current, onPick) {
  return h(
    "div",
    { class: "field" },
    h("span", { class: "field-label" }, label),
    h(
      "div",
      { class: "chips", role: "group", "aria-label": label },
      options.map(([value, text]) =>
        h(
          "button",
          {
            class: "chip",
            "aria-pressed": String(value) === String(current) ? "true" : "false",
            onclick: () => onPick(value),
          },
          text
        )
      )
    )
  );
}

// Several buttons where any number can be on (like syllables 1, 2, 3, 4+).
export function multi(label, options, currentList, onChange) {
  const set = new Set(currentList.map(String));
  return h(
    "div",
    { class: "field" },
    h("span", { class: "field-label" }, label),
    h(
      "div",
      { class: "chips", role: "group", "aria-label": label },
      options.map(([value, text]) =>
        h(
          "button",
          {
            class: "chip",
            "aria-pressed": set.has(String(value)) ? "true" : "false",
            onclick: () => {
              if (set.has(String(value))) set.delete(String(value));
              else set.add(String(value));
              onChange([...set].sort());
            },
          },
          text
        )
      )
    )
  );
}

// An on/off switch.
export function toggle(label, on, onChange, hint = "") {
  return h(
    "label",
    { class: "toggle" },
    h("input", { type: "checkbox", checked: on, onchange: (e) => onChange(e.target.checked) }),
    h("span", { class: "toggle-track", "aria-hidden": "true" }),
    h("span", { class: "toggle-text" }, label, hint ? h("small", {}, hint) : null)
  );
}

// A drop-down menu. An option can also be a group:
// { group: "Starters", options: [[value, text], ...] }
export function selectField(label, options, current, onChange) {
  const option = ([value, text]) => h("option", { value, selected: String(value) === String(current) }, text);
  return h(
    "label",
    { class: "field" },
    h("span", { class: "field-label" }, label),
    h(
      "select",
      { onchange: (e) => onChange(e.target.value) },
      options.map((o) => (o.group ? h("optgroup", { label: o.group }, o.options.map(option)) : option(o)))
    )
  );
}

// A short message that pops up and fades (like "Link copied").
// Pass an action (like undo) to add an "Undo" button; those messages stay
// up a little longer so there's time to press it.
export function toast(message, action) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = h("div", { class: "toast", role: "status", "aria-live": "polite" });
    document.body.append(t);
  }
  t.textContent = message;
  if (action) t.append(h("button", { class: "toast-btn", type: "button", onclick: action }, "Undo"));
  t.classList.toggle("has-action", Boolean(action));
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show", "has-action"), action ? 5000 : 2200);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: copy through a hidden text box
    const ta = h("textarea", { style: "position:fixed;opacity:0" });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

// Plays a quick "deal in" animation on a card.
export function deal(node) {
  node.classList.remove("deal");
  void node.offsetWidth; // restart the animation
  node.classList.add("deal");
}
