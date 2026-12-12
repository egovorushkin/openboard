const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

class Element {
  constructor() { this.children = []; this.attributes = {}; this.listeners = {}; this.dataset = {}; this.style = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  cloneNode() { return new Element(); }
  getBoundingClientRect() { return { left: 10, top: 20, width: 200, height: 100 }; }
  remove() { this.removed = true; }
  setPointerCapture(id) { this.captured = id; }
  hasPointerCapture(id) { return this.captured === id; }
  releasePointerCapture() { this.captured = null; }
}

const elements = Object.fromEntries(
  ["#projects", "#tasks", "#heading", "#work", "#error", "#project-form", "#task-form"]
    .map(id => [id, new Element()])
);
const project = { id: "p", name: "Project", key: "P" };
const lanes = [{ id: "a", name: "To Do" }, { id: "b", name: "Custom" }];
const tasks = [
  { id: "1", lane_id: "a", title: "<unsafe>", number: 1 },
  { id: "2", lane_id: "b", title: "Second", number: 2 },
];
let moveError = false;
let lastMove;
let preview;
let dropTarget;
const documentListeners = {};
const context = vm.createContext({
  window: { __TAURI__: { core: { invoke: async (command, args) => {
    if (command === "projects") return [project];
    if (command === "lanes") return lanes;
    if (command === "tasks") return tasks;
    if (command === "data_version") return 1;
    if (command === "move_task") {
      if (moveError) throw new Error("Cannot move");
      lastMove = args;
      const task = tasks.find(item => item.id === args.taskId);
      task.lane_id = args.laneId;
      return task;
    }
    throw new Error(`Unexpected command: ${command}`);
  } } } },
  document: {
    body: { append: element => { preview = element; } },
    addEventListener: (name, callback) => { documentListeners[name] = callback; },
    querySelector: id => elements[id],
    querySelectorAll: () => [],
    createElement: () => new Element(),
    elementFromPoint: () => dropTarget,
  },
  setInterval: () => {},
});

(async () => {
  vm.runInContext(readFileSync(join(__dirname, "../ui/main.js"), "utf8"), context);
  await new Promise(resolve => setImmediate(resolve));
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  const [first, second] = elements["#tasks"].children;
  assert.equal(first.children[0].textContent, "To Do  1");
  assert.equal(first.children[1].children[1].textContent, "<unsafe>");
  assert.equal(second.children[0].textContent, "Custom  1");
  assert.equal(second.children[1].children[1].textContent, "Second");
  const move = first.children[1].children[3];
  assert.equal(move.attributes["aria-label"], "Move P-1 to lane");
  move.value = "b";
  move.listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks[0].lane_id, "b");
  const updated = elements["#tasks"].children[1];
  assert.equal(updated.children[0].textContent, "Custom  2");
  const retry = updated.children[1].children[3];
  moveError = true;
  retry.value = "a";
  retry.listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(retry.value, "b");
  assert.match(elements["#error"].textContent, /Cannot move/);
  assert.equal(tasks[0].lane_id, "b");
  moveError = false;
  const row = updated.children[1];
  row.listeners.pointerdown({
    button: 0, pointerId: 1, clientX: 30, clientY: 40,
    target: { closest: () => null }, preventDefault() {},
  });
  row.listeners.pointermove({ pointerId: 1, clientX: 90, clientY: 100 });
  assert.equal(preview.style.width, "200px");
  assert.equal(preview.style.height, "100px");
  assert.equal(preview.style.left, "70px");
  assert.equal(preview.style.top, "80px");
  row.listeners.pointercancel({ pointerId: 1 });
  assert.equal(preview.removed, true);
  assert.equal(tasks[0].lane_id, "b");
  row.listeners.pointerdown({
    button: 0, pointerId: 2, clientX: 30, clientY: 40,
    target: { closest: () => null }, preventDefault() {},
  });
  row.listeners.pointermove({ pointerId: 2, clientX: 90, clientY: 100 });
  dropTarget = { closest: selector => selector === ".lane" ? elements["#tasks"].children[0] : null };
  row.listeners.pointerup({ pointerId: 2, clientX: 90, clientY: 100 });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(preview.removed, true);
  assert.equal(tasks[0].lane_id, "a");
  assert.equal(lastMove.index, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
