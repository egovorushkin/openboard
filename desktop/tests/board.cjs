const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

class Element {
  constructor() { this.children = []; this.attributes = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener() {}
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
const context = vm.createContext({
  window: { __TAURI__: { core: { invoke: async command => {
    if (command === "projects") return [project];
    if (command === "lanes") return lanes;
    if (command === "tasks") return tasks;
    if (command === "data_version") return 1;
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
})().catch(error => { console.error(error); process.exitCode = 1; });
