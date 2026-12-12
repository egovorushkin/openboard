const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

class Element {
  constructor() { this.children = []; this.attributes = {}; this.listeners = {}; this.dataset = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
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
    querySelector: id => elements[id],
    querySelectorAll: () => [],
    createElement: () => new Element(),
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
  updated.children[1].listeners.dragstart({ dataTransfer: { setData() {} } });
  elements["#tasks"].children[0].listeners.drop({
    preventDefault() {},
    target: { closest: () => null },
  });
  updated.children[1].listeners.dragend();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks[0].lane_id, "a");
  assert.equal(lastMove.index, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
