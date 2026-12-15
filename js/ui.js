// Small helpers for building the settings panel and buttons.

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
      { class: "seg", role: "group", "aria-label": label },
      options.map(([value, text]) =>
        h(
          "button",
          {
            class: "seg-btn" + (String(value) === String(current) ? " on" : ""),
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
      { class: "seg", role: "group", "aria-label": label },
      options.map(([value, text]) =>
        h(
          "button",
          {
            class: "seg-btn" + (set.has(String(value)) ? " on" : ""),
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

export function selectField(label, options, current, onChange) {
  return h(
    "label",
    { class: "field" },
    h("span", { class: "field-label" }, label),
    h(
      "select",
      { onchange: (e) => onChange(e.target.value) },
      options.map(([value, text]) =>
        h("option", { value, selected: String(value) === String(current) }, text)
      )
    )
  );
}

// A short message that pops up and fades (like "Copied!").
export function toast(message) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = h("div", { class: "toast", role: "status", "aria-live": "polite" });
    document.body.append(t);
  }
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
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
