/**
 * test/helpers/mock-dom.mjs
 *
 * Lightweight zero-dependency DOM, Shadow DOM, Event, and Browser API harness
 * for running ShadowClaw Draw Web Component and browser-API tests in Node.js.
 */

import { FakeCanvasContext2D } from "./fake-canvas-context.mjs";

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

function decodeHtmlEntities(str) {
  return String(str)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function camelToKebab(str) {
  return str.replace(/([A-Z])/g, "-$1").toLowerCase();
}

function kebabToCamel(str) {
  return str.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

export class MockEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = Boolean(init.bubbles);
    this.composed = Boolean(init.composed);
    this.cancelable = init.cancelable !== false;
    this.defaultPrevented = false;
    this.cancelBubble = false;
    this._stopImmediate = false;
    this.target = null;
    this.currentTarget = null;
    this.timeStamp = init.timeStamp ?? Date.now();
    for (const [k, v] of Object.entries(init)) {
      if (!(k in this)) {
        this[k] = v;
      }
    }
  }

  preventDefault() {
    if (this.cancelable) {
      this.defaultPrevented = true;
    }
  }

  stopPropagation() {
    this.cancelBubble = true;
  }

  stopImmediatePropagation() {
    this.cancelBubble = true;
    this._stopImmediate = true;
  }
}

export class MockCustomEvent extends MockEvent {
  constructor(type, init = {}) {
    super(type, init);
    this.detail = init.detail !== undefined ? init.detail : null;
  }
}

class MockClassList {
  constructor(el) {
    this._el = el;
  }

  _tokens() {
    const raw = this._el._attrs.get("class") || "";
    return raw.trim() ? raw.trim().split(/\s+/) : [];
  }

  _save(tokens) {
    if (tokens.length === 0) {
      this._el._attrs.delete("class");
    } else {
      this._el._attrs.set("class", tokens.join(" "));
    }
  }

  contains(cls) {
    return this._tokens().includes(cls);
  }

  add(...classes) {
    const set = new Set(this._tokens());
    for (const c of classes) {
      if (c) set.add(c);
    }
    this._save([...set]);
  }

  remove(...classes) {
    const removeSet = new Set(classes);
    this._save(this._tokens().filter((t) => !removeSet.has(t)));
  }

  toggle(cls, force) {
    const has = this.contains(cls);
    const shouldAdd = force !== undefined ? Boolean(force) : !has;
    if (shouldAdd && !has) this.add(cls);
    else if (!shouldAdd && has) this.remove(cls);
    return shouldAdd;
  }

  replace(oldCls, newCls) {
    if (!this.contains(oldCls)) return false;
    this.remove(oldCls);
    this.add(newCls);
    return true;
  }

  toString() {
    return this._el._attrs.get("class") || "";
  }
}

function createMockStyle(el) {
  const props = new Map();
  const target = {
    setProperty(name, value) {
      if (value == null || value === "") props.delete(String(name));
      else props.set(String(name), String(value));
    },
    getPropertyValue(name) {
      return props.get(String(name)) || "";
    },
    removeProperty(name) {
      const prev = props.get(String(name)) || "";
      props.delete(String(name));
      return prev;
    },
    get cssText() {
      return [...props.entries()].map(([k, v]) => `${k}: ${v}`).join("; ");
    },
    set cssText(val) {
      props.clear();
      for (const part of String(val || "").split(";")) {
        const idx = part.indexOf(":");
        if (idx > 0) {
          props.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
        }
      }
    },
  };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (typeof prop === "symbol") return undefined;
      return props.get(camelToKebab(prop)) || props.get(prop) || "";
    },
    set(t, prop, value) {
      if (prop === "cssText") {
        t.cssText = value;
        return true;
      }
      if (typeof prop === "string") {
        const key = camelToKebab(prop);
        if (value == null || value === "") props.delete(key);
        else props.set(key, String(value));
        if (el) el._attrs.set("style", t.cssText);
      }
      return true;
    },
  });
}

function createMockDataset(el) {
  return new Proxy(
    {},
    {
      get(_, prop) {
        if (typeof prop !== "string") return undefined;
        const val = el._attrs.get(`data-${camelToKebab(prop)}`);
        return val === undefined ? undefined : val;
      },
      set(_, prop, value) {
        if (typeof prop === "string") {
          el._attrs.set(`data-${camelToKebab(prop)}`, String(value));
        }
        return true;
      },
      deleteProperty(_, prop) {
        if (typeof prop === "string") {
          el._attrs.delete(`data-${camelToKebab(prop)}`);
        }
        return true;
      },
      ownKeys() {
        const keys = [];
        for (const k of el._attrs.keys()) {
          if (k.startsWith("data-")) {
            keys.push(kebabToCamel(k.slice(5)));
          }
        }
        return keys;
      },
      getOwnPropertyDescriptor(_, prop) {
        if (typeof prop === "string") {
          const val = el._attrs.get(`data-${camelToKebab(prop)}`);
          if (val !== undefined) {
            return { enumerable: true, configurable: true, value: val };
          }
        }
        return undefined;
      },
    },
  );
}

function enhanceCanvasContext(ctx) {
  if (ctx._enhanced) return ctx;
  ctx._enhanced = true;
  if (!ctx.beginPath) ctx.beginPath = () => ctx.calls.push({ op: "beginPath" });
  if (!ctx.closePath) ctx.closePath = () => ctx.calls.push({ op: "closePath" });
  if (!ctx.moveTo)
    ctx.moveTo = (x, y) => ctx.calls.push({ op: "moveTo", x, y });
  if (!ctx.lineTo)
    ctx.lineTo = (x, y) => ctx.calls.push({ op: "lineTo", x, y });
  if (!ctx.arc)
    ctx.arc = (x, y, r, sa, ea) =>
      ctx.calls.push({ op: "arc", x, y, r, sa, ea });
  if (!ctx.rect)
    ctx.rect = (x, y, w, h) => ctx.calls.push({ op: "rect", x, y, w, h });
  if (!ctx.stroke) ctx.stroke = () => ctx.calls.push({ op: "stroke" });
  if (!ctx.fill) ctx.fill = () => ctx.calls.push({ op: "fill" });
  if (!ctx.setTransform)
    ctx.setTransform = (...args) =>
      ctx.calls.push({ op: "setTransform", args });
  if (!ctx.resetTransform)
    ctx.resetTransform = () => ctx.calls.push({ op: "resetTransform" });
  if (!ctx.fillText)
    ctx.fillText = (text, x, y) =>
      ctx.calls.push({ op: "fillText", text, x, y });
  if (!ctx.measureText)
    ctx.measureText = (text) => ({ width: String(text || "").length * 8 });
  if (!ctx.createImageData)
    ctx.createImageData = (w, h) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
    });
  return ctx;
}

function matchesSimpleSelector(el, simple) {
  if (!el || el.nodeType !== 1) return false;
  let rest = simple.trim();
  if (!rest || rest === "*") return true;

  // Handle :not(...)
  const notMatches = [];
  rest = rest.replace(/:not\(([^)]+)\)/g, (_, inner) => {
    notMatches.push(inner.trim());
    return "";
  });

  // Handle :checked / :disabled / :focus
  let wantChecked = false;
  if (rest.includes(":checked")) {
    wantChecked = true;
    rest = rest.replace(/:checked/g, "");
  }
  let wantDisabled = false;
  if (rest.includes(":disabled")) {
    wantDisabled = true;
    rest = rest.replace(/:disabled/g, "");
  }

  // Extract attribute selectors [...]
  const attrChecks = [];
  rest = rest.replace(
    /\[([a-zA-Z0-9_:-]+)(?:([*^$|~]?=)(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g,
    (_, name, op, dq, sq, bare) => {
      const val = dq ?? sq ?? bare;
      attrChecks.push({ name: name.toLowerCase(), op: op || null, val });
      return "";
    },
  );

  // Extract #id and .class
  const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    if (el.id !== idMatch[1]) return false;
    rest = rest.replace(idMatch[0], "");
  }

  const classMatches = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
  for (const m of classMatches) {
    if (!el.classList.contains(m[1])) return false;
    rest = rest.replace(m[0], "");
  }

  const tag = rest.trim().toLowerCase();
  if (tag && tag !== "*" && el.localName !== tag) return false;

  for (const chk of attrChecks) {
    if (!el.hasAttribute(chk.name)) return false;
    if (chk.op) {
      const actual = el.getAttribute(chk.name) ?? "";
      if (chk.op === "=" && actual !== chk.val) return false;
      if (chk.op === "^=" && !actual.startsWith(chk.val)) return false;
      if (chk.op === "$=" && !actual.endsWith(chk.val)) return false;
      if (chk.op === "*=" && !actual.includes(chk.val)) return false;
    }
  }

  if (wantChecked && !el.checked) return false;
  if (wantDisabled && !el.disabled) return false;

  for (const neg of notMatches) {
    if (matchesSimpleSelector(el, neg)) return false;
  }
  return true;
}

function matchesSelector(el, selector) {
  const parts = String(selector || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of parts) {
    const tokens = part.split(/\s*(>)\s*|\s+/).filter(Boolean);
    let idx = tokens.length - 1;
    if (!matchesSimpleSelector(el, tokens[idx])) continue;
    idx--;
    let cur = el.parentElement;
    let ok = true;
    while (idx >= 0) {
      if (tokens[idx] === ">") {
        idx--;
        if (!cur || !matchesSimpleSelector(cur, tokens[idx])) {
          ok = false;
          break;
        }
        cur = cur.parentElement;
        idx--;
      } else {
        while (cur && !matchesSimpleSelector(cur, tokens[idx])) {
          cur = cur.parentElement;
        }
        if (!cur) {
          ok = false;
          break;
        }
        cur = cur.parentElement;
        idx--;
      }
    }
    if (ok) return true;
  }
  return false;
}

function parseAttributes(attrStr) {
  const attrs = [];
  const re =
    /([a-zA-Z0-9_:@-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrStr)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? "";
    attrs.push([name, decodeHtmlEntities(val)]);
  }
  return attrs;
}

function parseHtmlInto(parent, html, ownerDocument) {
  parent.childNodes = [];
  const src = String(html || "");
  const stack = [parent];
  let i = 0;
  const len = src.length;

  while (i < len) {
    const lt = src.indexOf("<", i);
    if (lt === -1) {
      const text = src.slice(i);
      if (text) {
        stack[stack.length - 1].appendChild(
          new MockTextNode(decodeHtmlEntities(text)),
        );
      }
      break;
    }
    if (lt > i) {
      const text = src.slice(i, lt);
      if (text) {
        stack[stack.length - 1].appendChild(
          new MockTextNode(decodeHtmlEntities(text)),
        );
      }
    }
    // Comment
    if (src.startsWith("<!--", lt)) {
      const end = src.indexOf("-->", lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }
    // Closing tag
    if (src[lt + 1] === "/") {
      const gt = src.indexOf(">", lt + 2);
      if (gt === -1) break;
      const closeTag = src
        .slice(lt + 2, gt)
        .trim()
        .toLowerCase();
      for (let s = stack.length - 1; s >= 1; s--) {
        if (stack[s].localName === closeTag) {
          stack.length = s;
          break;
        }
      }
      i = gt + 1;
      continue;
    }
    // Find tag end respecting quoted attributes
    let gt = lt + 1;
    let quote = null;
    while (gt < len) {
      const ch = src[gt];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        break;
      }
      gt++;
    }
    if (gt >= len) break;
    const rawTag = src.slice(lt + 1, gt).trim();
    const selfClosing = rawTag.endsWith("/");
    const cleanTag = selfClosing ? rawTag.slice(0, -1).trim() : rawTag;
    const spaceIdx = cleanTag.search(/\s/);
    const tagName = (
      spaceIdx === -1 ? cleanTag : cleanTag.slice(0, spaceIdx)
    ).toLowerCase();
    const attrStr = spaceIdx === -1 ? "" : cleanTag.slice(spaceIdx + 1);

    if (!tagName || tagName.startsWith("!")) {
      i = gt + 1;
      continue;
    }

    const el = ownerDocument
      ? ownerDocument.createElement(tagName)
      : new MockElement(tagName, ownerDocument);
    for (const [k, v] of parseAttributes(attrStr)) {
      el.setAttribute(k, v);
    }
    stack[stack.length - 1].appendChild(el);

    if (tagName === "style" || tagName === "script") {
      const closeRe = new RegExp(`</${tagName}\\s*>`, "i");
      const rest = src.slice(gt + 1);
      const match = closeRe.exec(rest);
      if (match) {
        el.appendChild(new MockTextNode(rest.slice(0, match.index)));
        i = gt + 1 + match.index + match[0].length;
      } else {
        i = len;
      }
      continue;
    }

    if (!selfClosing && !VOID_TAGS.has(tagName)) {
      stack.push(el);
    }
    i = gt + 1;
  }

  // Sync <select> value from selected <option>
  for (const sel of parent.querySelectorAll("select")) {
    const opts = sel.querySelectorAll("option");
    const chosen = opts.find((o) => o.hasAttribute("selected")) || opts[0];
    if (chosen) {
      sel._value = chosen.getAttribute("value") ?? chosen.textContent;
    }
  }
}

export class MockTextNode {
  constructor(text = "") {
    this.nodeType = 3;
    this.nodeValue = String(text);
    this.parentNode = null;
    this.parentElement = null;
  }

  get textContent() {
    return this.nodeValue;
  }

  set textContent(v) {
    this.nodeValue = String(v ?? "");
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }
}

export class MockElement {
  constructor(tagName = "div", ownerDocument = null) {
    this.nodeType = 1;
    this.localName = String(tagName).toLowerCase();
    this.tagName = this.localName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.parentNode = null;
    this.parentElement = null;
    this.childNodes = [];
    this._attrs = new Map();
    this._listeners = new Map();
    this.classList = new MockClassList(this);
    this.style = createMockStyle(this);
    this.dataset = createMockDataset(this);
    this.shadowRoot = null;
    this._value = "";
    this._checked = false;
    this._files = [];
    this._rect = {
      left: 0,
      top: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
    };
    this._capturedPointers = new Set();
    this.scrollLeft = 0;
    this.scrollTop = 0;
    this.tabIndex = 0;
    this.open = false;

    if (this.localName === "canvas") {
      this._width = 800;
      this._height = 600;
      this._ctx = enhanceCanvasContext(new FakeCanvasContext2D(this));
    }
    if (this.localName === "video") {
      this.videoWidth = 320;
      this.videoHeight = 240;
      this.duration = 1;
      this.currentTime = 0;
      this.muted = true;
      this.playsInline = true;
      this.autoplay = false;
      this.srcObject = null;
      this.readyState = 4;
    }
    if (this.localName === "svg") {
      this.createSVGPoint = () => ({
        x: 0,
        y: 0,
        matrixTransform() {
          return { x: this.x, y: this.y };
        },
      });
      this.getScreenCTM = () => ({
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        e: 0,
        f: 0,
        inverse() {
          return this;
        },
      });
    }
  }

  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur.nodeType === 9) return true;
      cur = cur.parentNode || cur.host || null;
    }
    return false;
  }

  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }

  get firstChild() {
    return this.childNodes[0] || null;
  }

  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] || null;
  }

  get firstElementChild() {
    return this.children[0] || null;
  }

  get id() {
    return this._attrs.get("id") || "";
  }

  set id(v) {
    this.setAttribute("id", v);
  }

  get className() {
    return this._attrs.get("class") || "";
  }

  set className(v) {
    this.setAttribute("class", v);
  }

  get name() {
    return this._attrs.get("name") || "";
  }

  set name(v) {
    this.setAttribute("name", v);
  }

  get type() {
    return this._attrs.get("type") || "";
  }

  set type(v) {
    this.setAttribute("type", v);
  }

  get min() {
    return this._attrs.get("min") || "";
  }

  set min(v) {
    this.setAttribute("min", v);
  }

  get max() {
    return this._attrs.get("max") || "";
  }

  set max(v) {
    this.setAttribute("max", v);
  }

  get step() {
    return this._attrs.get("step") || "";
  }

  set step(v) {
    this.setAttribute("step", v);
  }

  get title() {
    return this._attrs.get("title") || "";
  }

  set title(v) {
    this.setAttribute("title", v);
  }

  get href() {
    return this._attrs.get("href") || "";
  }

  set href(v) {
    this.setAttribute("href", v);
  }

  get download() {
    return this._attrs.get("download") || "";
  }

  set download(v) {
    this.setAttribute("download", v);
  }

  get src() {
    return this._attrs.get("src") || "";
  }

  set src(v) {
    this.setAttribute("src", v);
  }

  get disabled() {
    return this._attrs.has("disabled");
  }

  set disabled(v) {
    if (v) this._attrs.set("disabled", "");
    else this._attrs.delete("disabled");
  }

  get hidden() {
    return this._attrs.has("hidden");
  }

  set hidden(v) {
    if (v) this._attrs.set("hidden", "");
    else this._attrs.delete("hidden");
  }

  get checked() {
    return this._checked;
  }

  set checked(v) {
    this._checked = Boolean(v);
    if (this._checked) this._attrs.set("checked", "");
    else this._attrs.delete("checked");
  }

  get value() {
    if (this.localName === "textarea") {
      return this._value || this.textContent;
    }
    return this._value;
  }

  set value(v) {
    this._value = v == null ? "" : String(v);
    if (this.localName === "textarea") {
      this.textContent = this._value;
    }
  }

  get valueAsNumber() {
    return Number(this._value);
  }

  get files() {
    return this._files;
  }

  set files(v) {
    this._files = v || [];
  }

  get options() {
    return this.querySelectorAll("option");
  }

  get width() {
    return this._width ?? Number(this._attrs.get("width") || 0);
  }

  set width(v) {
    this._width = Number(v);
    this._attrs.set("width", String(v));
  }

  get height() {
    return this._height ?? Number(this._attrs.get("height") || 0);
  }

  set height(v) {
    this._height = Number(v);
    this._attrs.set("height", String(v));
  }

  get clientWidth() {
    return this._rect.width;
  }

  get clientHeight() {
    return this._rect.height;
  }

  get offsetWidth() {
    return this._rect.width;
  }

  get offsetHeight() {
    return this._rect.height;
  }

  get textContent() {
    return this.childNodes.map((n) => n.textContent).join("");
  }

  set textContent(v) {
    this.childNodes = [];
    if (v != null && String(v) !== "") {
      this.appendChild(new MockTextNode(String(v)));
    }
  }

  get innerHTML() {
    return this.childNodes
      .map((n) => {
        if (n.nodeType === 3) return n.nodeValue;
        const attrs = [...n._attrs.entries()]
          .map(([k, val]) => (val === "" ? k : `${k}="${val}"`))
          .join(" ");
        const open = attrs ? `<${n.localName} ${attrs}>` : `<${n.localName}>`;
        if (VOID_TAGS.has(n.localName)) return open;
        return `${open}${n.innerHTML}</${n.localName}>`;
      })
      .join("");
  }

  set innerHTML(html) {
    parseHtmlInto(this, html, this.ownerDocument);
  }

  getAttribute(name) {
    const key = String(name).toLowerCase();
    return this._attrs.has(key) ? this._attrs.get(key) : null;
  }

  setAttribute(name, value) {
    const key = String(name).toLowerCase();
    const val = String(value ?? "");
    const oldValue = this._attrs.has(key) ? this._attrs.get(key) : null;
    this._attrs.set(key, val);
    if (key === "value") this._value = val;
    if (key === "checked") this._checked = true;
    if (key === "style") this.style.cssText = val;
    if (key === "width" && this.localName === "canvas")
      this._width = Number(val);
    if (key === "height" && this.localName === "canvas")
      this._height = Number(val);
    if (
      typeof this.attributeChangedCallback === "function" &&
      oldValue !== val
    ) {
      const observed = this.constructor?.observedAttributes || [];
      if (observed.includes(key)) {
        this.attributeChangedCallback(key, oldValue, val);
      }
    }
  }

  removeAttribute(name) {
    const key = String(name).toLowerCase();
    const oldValue = this._attrs.has(key) ? this._attrs.get(key) : null;
    this._attrs.delete(key);
    if (key === "checked") this._checked = false;
    if (
      typeof this.attributeChangedCallback === "function" &&
      oldValue !== null
    ) {
      const observed = this.constructor?.observedAttributes || [];
      if (observed.includes(key)) {
        this.attributeChangedCallback(key, oldValue, null);
      }
    }
  }

  hasAttribute(name) {
    return this._attrs.has(String(name).toLowerCase());
  }

  toggleAttribute(name, force) {
    const key = String(name).toLowerCase();
    const has = this._attrs.has(key);
    const shouldAdd = force !== undefined ? Boolean(force) : !has;
    if (shouldAdd && !has) this.setAttribute(key, "");
    else if (!shouldAdd && has) this.removeAttribute(key);
    return shouldAdd;
  }

  getAttributeNames() {
    return [...this._attrs.keys()];
  }

  appendChild(node) {
    if (!node) return node;
    if (node.nodeType === 11) {
      for (const ch of [...node.childNodes]) {
        this.appendChild(ch);
      }
      return node;
    }
    if (node.parentNode) {
      node.parentNode.removeChild(node);
    }
    node.parentNode = this;
    node.parentElement = this.nodeType === 1 ? this : null;
    if (this.ownerDocument && !node.ownerDocument) {
      node.ownerDocument = this.ownerDocument;
    }
    this.childNodes.push(node);
    return node;
  }

  append(...nodes) {
    for (const n of nodes) {
      this.appendChild(typeof n === "string" ? new MockTextNode(n) : n);
    }
  }

  prepend(...nodes) {
    for (const n of nodes.reverse()) {
      const node = typeof n === "string" ? new MockTextNode(n) : n;
      this.insertBefore(node, this.childNodes[0] || null);
    }
  }

  insertBefore(node, refNode) {
    if (!refNode) return this.appendChild(node);
    const idx = this.childNodes.indexOf(refNode);
    if (idx === -1) return this.appendChild(node);
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    node.parentElement = this.nodeType === 1 ? this : null;
    this.childNodes.splice(idx, 0, node);
    return node;
  }

  removeChild(node) {
    const idx = this.childNodes.indexOf(node);
    if (idx >= 0) {
      this.childNodes.splice(idx, 1);
      node.parentNode = null;
      node.parentElement = null;
    }
    return node;
  }

  replaceChildren(...nodes) {
    for (const ch of [...this.childNodes]) {
      this.removeChild(ch);
    }
    this.append(...nodes);
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  attachShadow({ mode = "open" } = {}) {
    const sr = new MockShadowRoot(this, this.ownerDocument);
    sr.mode = mode;
    this.shadowRoot = sr;
    return sr;
  }

  getElementById(id) {
    const target = String(id);
    for (const ch of this.children) {
      if (ch.id === target) return ch;
      const found = ch.getElementById(target);
      if (found) return found;
    }
    return null;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  querySelectorAll(selector) {
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (matchesSelector(ch, selector)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }

  matches(selector) {
    return matchesSelector(this, selector);
  }

  closest(selector) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchesSelector(cur, selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  addEventListener(type, fn, opts) {
    if (typeof fn !== "function") return;
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    const list = this._listeners.get(type);
    if (!list.some((item) => item.fn === fn)) {
      list.push({ fn, once: Boolean(opts && opts.once) });
    }
  }

  removeEventListener(type, fn) {
    const list = this._listeners.get(type);
    if (!list) return;
    this._listeners.set(
      type,
      list.filter((item) => item.fn !== fn),
    );
  }

  dispatchEvent(ev) {
    if (!ev.target) ev.target = this;
    let cur = this;
    while (cur) {
      ev.currentTarget = cur;
      const list = cur._listeners?.get(ev.type);
      if (list && list.length) {
        for (const entry of [...list]) {
          if (entry.once) cur.removeEventListener(ev.type, entry.fn);
          entry.fn.call(cur, ev);
          if (ev._stopImmediate) break;
        }
      }
      if (ev.cancelBubble || !ev.bubbles) break;
      if (cur.parentNode) {
        cur = cur.parentNode;
      } else if (cur.host && ev.composed) {
        cur = cur.host;
      } else if (cur.nodeType === 9 && cur.defaultView) {
        cur = cur.defaultView;
      } else {
        cur = null;
      }
    }
    return !ev.defaultPrevented;
  }

  click() {
    if (this.disabled) return;
    if (this.localName === "input" && this.type === "checkbox") {
      this.checked = !this.checked;
      this.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    this.dispatchEvent(
      new MockEvent("click", { bubbles: true, composed: true }),
    );
  }

  focus() {
    if (this.ownerDocument) {
      this.ownerDocument.activeElement = this;
    }
    this.dispatchEvent(new MockEvent("focus", { bubbles: false }));
  }

  select() {}

  blur() {
    if (this.ownerDocument && this.ownerDocument.activeElement === this) {
      this.ownerDocument.activeElement = this.ownerDocument.body;
    }
    this.dispatchEvent(new MockEvent("blur", { bubbles: false }));
  }

  scrollIntoView() {}

  getBoundingClientRect() {
    return { ...this._rect };
  }

  setPointerCapture(id) {
    this._capturedPointers.add(id);
  }

  releasePointerCapture(id) {
    this._capturedPointers.delete(id);
  }

  hasPointerCapture(id) {
    return this._capturedPointers.has(id);
  }

  getContext(type) {
    if (this.localName === "canvas" && type === "2d") {
      return this._ctx;
    }
    return null;
  }

  toDataURL(mime = "image/png") {
    return `data:${mime};base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==`;
  }

  toBlob(cb, mime = "image/png") {
    const bytes = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1,
      0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84,
      120, 156, 99, 0, 1, 0, 0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69,
      78, 68, 174, 66, 96, 130,
    ]);
    cb(new Blob([bytes], { type: mime }));
  }

  captureStream() {
    return {
      getTracks: () => [{ stop() {} }],
      getVideoTracks: () => [{ stop() {} }],
      getAudioTracks: () => [],
      addTrack() {},
    };
  }

  async play() {}
  pause() {}
  load() {}

  async requestPictureInPicture() {
    if (this.ownerDocument) {
      this.ownerDocument.pictureInPictureElement = this;
    }
    return {};
  }

  async requestFullscreen() {
    if (this.ownerDocument) {
      this.ownerDocument.fullscreenElement = this;
      this.ownerDocument.dispatchEvent(
        new MockEvent("fullscreenchange", { bubbles: true }),
      );
    }
  }

  show() {
    this.open = true;
  }
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
  }
}

export class MockShadowRoot extends MockElement {
  constructor(host, ownerDocument) {
    super("#shadow-root", ownerDocument);
    this.nodeType = 11;
    this.host = host;
    this.mode = "open";
  }
}

export class MockDocument {
  constructor(win) {
    this.nodeType = 9;
    this.defaultView = win;
    this._listeners = new Map();
    this.documentElement = new MockElement("html", this);
    this.documentElement.parentNode = this;
    this.head = new MockElement("head", this);
    this.body = new MockElement("body", this);
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.activeElement = this.body;
    this.fullscreenElement = null;
    this.pictureInPictureElement = null;
    this.pictureInPictureEnabled = true;
  }

  createElement(tag) {
    return new MockElement(tag, this);
  }

  createElementNS(_ns, tag) {
    return new MockElement(tag, this);
  }

  createTextNode(text) {
    return new MockTextNode(text);
  }

  createDocumentFragment() {
    const f = new MockElement("#fragment", this);
    f.nodeType = 11;
    return f;
  }

  getElementById(id) {
    return this.documentElement.getElementById(id);
  }

  querySelector(sel) {
    return this.documentElement.querySelector(sel);
  }

  querySelectorAll(sel) {
    return this.documentElement.querySelectorAll(sel);
  }

  addEventListener(type, fn, opts) {
    MockElement.prototype.addEventListener.call(this, type, fn, opts);
  }

  removeEventListener(type, fn) {
    MockElement.prototype.removeEventListener.call(this, type, fn);
  }

  dispatchEvent(ev) {
    return MockElement.prototype.dispatchEvent.call(this, ev);
  }

  async exitFullscreen() {
    this.fullscreenElement = null;
    this.dispatchEvent(new MockEvent("fullscreenchange", { bubbles: true }));
  }

  async exitPictureInPicture() {
    this.pictureInPictureElement = null;
  }
}

export function equipAsMockElement(instance, tagName, ownerDocument) {
  if (typeof instance.attachShadow === "function" && instance._attrs) {
    return instance;
  }
  const base = new MockElement(tagName, ownerDocument);
  // Copy instance fields
  for (const key of Object.keys(base)) {
    if (!(key in instance)) {
      instance[key] = base[key];
    }
  }
  instance._attrs = base._attrs;
  instance._listeners = base._listeners;
  instance.classList = new MockClassList(instance);
  instance.style = createMockStyle(instance);
  instance.dataset = createMockDataset(instance);
  instance.ownerDocument = ownerDocument;
  // Copy MockElement prototype getters/setters & methods that aren't defined on instance
  const proto = MockElement.prototype;
  for (const prop of Object.getOwnPropertyNames(proto)) {
    if (prop === "constructor" || prop in instance) continue;
    const desc = Object.getOwnPropertyDescriptor(proto, prop);
    if (desc) Object.defineProperty(instance, prop, desc);
  }
  return instance;
}

export function installMockDom() {
  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    Event: globalThis.Event,
    CustomEvent: globalThis.CustomEvent,
    ResizeObserver: globalThis.ResizeObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    ImageData: globalThis.ImageData,
    Image: globalThis.Image,
    createImageBitmap: globalThis.createImageBitmap,
    localStorage: globalThis.localStorage,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
  };

  const win = {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    _listeners: new Map(),
    location: {
      href: "https://example.test/main/",
      hash: "",
      pathname: "/main/",
    },
    history: { replaceState() {}, pushState() {} },
    addEventListener(type, fn, opts) {
      MockElement.prototype.addEventListener.call(this, type, fn, opts);
    },
    removeEventListener(type, fn) {
      MockElement.prototype.removeEventListener.call(this, type, fn);
    },
    dispatchEvent(ev) {
      return MockElement.prototype.dispatchEvent.call(this, ev);
    },
    matchMedia() {
      return {
        matches: false,
        addEventListener() {},
        removeEventListener() {},
      };
    },
  };

  const doc = new MockDocument(win);
  win.document = doc;

  const resizeObservers = [];
  class MockResizeObserver {
    constructor(cb) {
      this._cb = cb;
      this._targets = new Set();
      resizeObservers.push(this);
    }
    observe(target) {
      this._targets.add(target);
    }
    unobserve(target) {
      this._targets.delete(target);
    }
    disconnect() {
      this._targets.clear();
    }
    trigger(width = 1280, height = 800) {
      const entries = [...this._targets].map((target) => ({
        target,
        contentRect: { width, height },
      }));
      if (entries.length) this._cb(entries);
    }
  }

  let rafId = 1;
  const rafMap = new Map();
  const mockRaf = (cb) => {
    const id = rafId++;
    rafMap.set(id, cb);
    return id;
  };
  const mockCancelRaf = (id) => {
    rafMap.delete(id);
  };

  class MockImageData {
    constructor(dataOrWidth, widthOrHeight, maybeHeight) {
      if (dataOrWidth instanceof Uint8ClampedArray) {
        this.data = dataOrWidth;
        this.width = widthOrHeight;
        this.height = maybeHeight ?? dataOrWidth.length / (widthOrHeight * 4);
      } else {
        this.width = dataOrWidth;
        this.height = widthOrHeight;
        this.data = new Uint8ClampedArray(this.width * this.height * 4);
      }
    }
  }

  class MockImage {
    constructor() {
      this.width = 64;
      this.height = 64;
      this.naturalWidth = 64;
      this.naturalHeight = 64;
      this.onload = null;
      this.onerror = null;
      this._src = "";
    }
    get src() {
      return this._src;
    }
    set src(v) {
      this._src = String(v || "");
      queueMicrotask(() => {
        if (this._src.includes("FAIL")) {
          if (this.onerror) this.onerror(new Error("Image load failed"));
        } else if (this.onload) {
          this.onload();
        }
      });
    }
  }

  const storageMap = new Map();
  const mockLocalStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(String(k), String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear(),
  };

  let blobCounter = 1;
  const createdUrls = [];
  const revokedUrls = [];

  globalThis.document = doc;
  globalThis.window = win;
  globalThis.Event = MockEvent;
  globalThis.CustomEvent = MockCustomEvent;
  globalThis.ResizeObserver = MockResizeObserver;
  globalThis.requestAnimationFrame = mockRaf;
  globalThis.cancelAnimationFrame = mockCancelRaf;
  globalThis.ImageData = MockImageData;
  globalThis.Image = MockImage;
  globalThis.createImageBitmap = async () => ({
    width: 64,
    height: 64,
    close() {},
  });
  globalThis.localStorage = mockLocalStorage;
  URL.createObjectURL = () => {
    const u = `blob:mock-${blobCounter++}`;
    createdUrls.push(u);
    return u;
  };
  URL.revokeObjectURL = (u) => {
    revokedUrls.push(u);
  };

  return {
    document: doc,
    window: win,
    resizeObservers,
    createdUrls,
    revokedUrls,
    flushRaf(timestamp = 100) {
      const entries = [...rafMap.entries()];
      rafMap.clear();
      for (const [, cb] of entries) {
        cb(timestamp);
      }
    },
    triggerResize(width = 1280, height = 800) {
      for (const ro of resizeObservers) {
        ro.trigger(width, height);
      }
    },
    mount(
      ComponentClass,
      { attrs = {}, props = {}, tagName = "div", parent } = {},
    ) {
      const inst = new ComponentClass();
      equipAsMockElement(inst, tagName, doc);
      if (!inst.shadowRoot) {
        inst.attachShadow({ mode: "open" });
      }
      for (const [k, v] of Object.entries(attrs)) {
        inst.setAttribute(k, v);
      }
      for (const [k, v] of Object.entries(props)) {
        inst[k] = v;
      }
      (parent || doc.body).appendChild(inst);
      if (typeof inst.connectedCallback === "function") {
        inst.connectedCallback();
      }
      return inst;
    },
    cleanup() {
      for (const [k, v] of Object.entries(saved)) {
        if (k === "createObjectURL") URL.createObjectURL = v;
        else if (k === "revokeObjectURL") URL.revokeObjectURL = v;
        else if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    },
  };
}
