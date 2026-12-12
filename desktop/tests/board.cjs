const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

class Element {
  constructor() {
    this.children = []; this.attributes = {}; this.listeners = {}; this.dataset = {};
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.classList = { contains: name => (this.className || "").split(" ").includes(name) };
  }
  get textContent() { return this._textContent ?? this.children.map(child => child.textContent).join(""); }
  set textContent(value) { this._textContent = value; }
  append(...children) { delete this._textContent; this.children.push(...children); }
  replaceChildren(...children) { delete this._textContent; this.children = children; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  contains(element) { return this === element || this.children.some(child => child.contains(element)); }
  cloneNode() { return new Element(); }
  getBoundingClientRect() { return { left: 10, top: 20, bottom: 120, width: 200, height: 100 }; }
  remove() { this.removed = true; }
  showModal() { this.open = true; this.modal = true; }
  show() { this.open = true; this.modal = false; }
  close() { this.open = false; this.modal = false; }
  get firstElementChild() { return this.children[0] || null; }
  click() { this.listeners.click?.(); }
  setPointerCapture(id) { this.captured = id; }
  hasPointerCapture(id) { return this.captured === id; }
  releasePointerCapture() { this.captured = null; }
  focus() { this.focused = true; }
  scrollIntoView(options) { this.scrolled = options; }
}

const elements = Object.fromEntries(
  ["#sidebar", "#sidebar-toggle", "#sidebar-resize", "#sidebar-project", "#new-project-open", "#pins-toggle",
    "#projects", "#tasks", "#heading", "#layout-heading", "#work-heading", "#work", "#view-controls", "#error", "#project-form",
    "#project-name", "#project-key", "#project-icon", "#project-key-preview", "#project-cancel", "#project-create", "#task-create", "#task-form", "#task-title",
    "#pinned", "#pin-list",
    "#home-open", "#home", "#overview", "#project-tabs", "#overview-open", "#board-open",
    "#manage-projects", "#projects-dialog", "#projects-error", "#projects-list", "#projects-actions", "#projects-retry",
    "#projects-close", "#project-editor", "#edit-project-name", "#edit-project-key", "#edit-project-notes", "#edit-project-icon", "#project-edit-cancel",
    "#export-data", "#import-merge", "#import-replace",
    "#edit-theme-mode", "#edit-theme-count", "#edit-theme-intensity", "#edit-theme-grain",
    "#theme-color-1", "#theme-color-2", "#theme-color-3", "#theme-color-label-1", "#theme-color-label-2", "#theme-color-label-3",
    "#task-details", "#details-form", "#details-heading", "#details-error", "#details-title",
    "#details-notes", "#details-notes-preview", "#notes-edit", "#notes-preview", "#details-kind", "#details-priority", "#details-due", "#details-module", "#details-labels", "#details-cancel", "#details-save",
    "#details-archive", "#details-history", "#details-tab", "#history-tab", "#details-expand", "#details-close", "#details-meta", "#history-content", "#archive-open", "#archive-dialog",
    "#archive-heading", "#archive-error", "#archive-list", "#archive-refresh", "#archive-close",
    "#search-open", "#search-dialog", "#search-query", "#search-status", "#search-results", "#search-close",
    "#view-layout", "#app-appearance", "#card-density", "#card-id", "#card-priority", "#card-due", "#card-labels", "#card-module",
    "#filter-kind", "#filter-priority", "#filter-label", "#filter-module",
    "#clear-filters", "#done-window", "#show-backlog", "#filter-summary", "#categories-open", "#categories-dialog",
    "#modules-open", "#labels-open", "#category-page", "#category-page-controls", "#category-add",
    "#categories-heading", "#categories-error", "#categories-list", "#categories-actions", "#categories-retry",
    "#categories-close", "#category-editor", "#category-editor-heading", "#category-name", "#category-color",
    "#category-color-label", "#category-description", "#category-description-label", "#category-cancel"]
    .map(id => [id, new Element()])
);
const defaultTheme = { color: "indigo", icon: "", theme_colors: [], theme_mode: "auto", theme_intensity: 50, theme_grain: 0 };
const project = { id: "p", name: "Project", key: "P", notes: "", archived: false, ...defaultTheme };
const allProjects = [project];
elements["#project-form"].reset = () => {
  for (const id of ["#project-name", "#project-key", "#project-icon"]) elements[id].value = "";
};
elements["#project-name"].value = elements["#project-key"].value = elements["#project-icon"].value = "";
const pins = [];
const labels = [{ id: "label", project_id: "p", name: "Design", color: "blue" }];
const modules = [{ id: "module", project_id: "p", name: "Launch", description: "" }, { id: "other-module", project_id: "p", name: "Later", description: "" }];
const preferences = new Map([
  ["openboard.sidebarVisible", "false"], ["openboard.sidebarWidth", "250"],
  ["openboard.projectsExpanded", "false"], ["openboard.pinsExpanded", "false"]
]);
elements["#pins-toggle"].setAttribute("aria-expanded", "true");
elements["#view-layout"].value = "board";
elements["#app-appearance"].value = "auto";
elements["#card-density"].value = "comfortable";
for (const name of ["id", "labels", "module"]) elements[`#card-${name}`].checked = true;
for (const name of ["priority", "due"]) elements[`#card-${name}`].checked = false;
elements["#done-window"].value = "all";
elements["#show-backlog"].checked = true;
for (const id of ["#filter-kind", "#filter-priority", "#filter-label", "#filter-module"]) elements[id].value = "";
const lanes = [{ id: "a", name: "To Do", status: "todo" }, { id: "b", name: "Custom", status: "doing" }];
const tasks = [
  { id: "1", lane_id: "a", title: "<unsafe>", number: 1, notes: "", kind: "task", priority: "none", due_date: null },
  { id: "2", lane_id: "b", title: "Second", number: 2, notes: "", kind: "task", priority: "none", due_date: null },
];
let moveError = false;
let createError = false;
let laneError = false;
let renameLaneError = false;
let deleteLaneError = false;
let reorderError = false;
let statusError = false;
let detailsError = false;
let historyError = false;
let historyWait;
let archiveError = false;
let archiveListError = false;
let restoreError = false;
let categoryError = false;
let projectError = false;
let projectRefreshError = false;
let projectCreateError = false;
let suggestHandler = async () => "PRO";
let createdProject;
let detailsWait;
let lastDetails;
let lastStatus;
let lastReorder;
let lastDelete;
let lastCreate;
let lastLane;
let lastMove;
let preview;
let dropTarget;
let poll;
let versionCalls = 0;
let searchHandler;
let searchTimer;
let lastExportProject;
let lastImport;
let transferCancelled = false;
let transferError = false;
let clipboardText;
let clipboardError = false;
const documentListeners = {};
const windowListeners = {};
const context = vm.createContext({
  navigator: { clipboard: { writeText: async text => {
    if (clipboardError) throw new Error("Clipboard denied");
    clipboardText = text;
  } } },
  window: { innerWidth: 1200, innerHeight: 800, addEventListener: (name, callback) => { windowListeners[name] = callback; },
    localStorage: { getItem: key => preferences.get(key) ?? null, setItem: (key, value) => preferences.set(key, value) },
    confirm: () => true,
    __TAURI__: { core: { invoke: async (command, args) => {
    if (command === "projects") return allProjects.filter(item => !item.archived);
    if (command === "suggest_project_key") return suggestHandler(args.name);
    if (command === "create_project") {
      if (projectCreateError) throw new Error("Cannot create project");
      createdProject = { ...defaultTheme, id: "created", name: args.name, key: args.key || "AUTO", icon: args.icon, notes: "", archived: false };
      allProjects.push(createdProject);
      return createdProject;
    }
    if (command === "all_projects") {
      if (projectRefreshError) throw new Error("Cannot load projects");
      return allProjects.map(item => ({ ...item }));
    }
    if (["export_data", "export_project", "import_data"].includes(command)) {
      if (transferError) throw new Error("Transfer failed");
      if (transferCancelled) return null;
    }
    if (command === "export_data") return "/chosen/openboard.json";
    if (command === "export_project") {
      lastExportProject = args.projectId;
      return "/chosen/new-openboard.json";
    }
    if (command === "import_data") {
      lastImport = args;
      return { projects: 1, tasks: 2 };
    }
    if (command === "update_project_details") {
      if (projectError) throw new Error("Cannot save project");
      const item = allProjects.find(entry => entry.id === args.original.id);
      Object.assign(item, args.draft);
      return item;
    }
    if (command === "set_project_archived") {
      const item = allProjects.find(entry => entry.id === args.id);
      item.archived = args.archived;
      return item;
    }
    if (command === "move_project") {
      const item = allProjects.find(entry => entry.id === args.id);
      allProjects.splice(allProjects.indexOf(item), 1);
      allProjects.splice(args.index, 0, item);
      return allProjects;
    }
    if (command === "search") return searchHandler(args.query);
    if (command === "lanes") return lanes;
    if (command === "labels") return labels.filter(label => label.project_id === args.projectId);
    if (command === "modules") return modules.filter(module => module.project_id === args.projectId);
    if (command === "pins") return pins.filter(pin => pin.project_id === args.projectId);
    if (command === "pin_item") {
      const item = (args.kind === "task" ? tasks : modules).find(item => item.id === args.itemId);
      if (!item || item.archived_at) throw new Error("Cannot pin item");
      const pin = { id: `pin-${args.itemId}`, kind: args.kind, item_id: args.itemId, project_id: item.project_id || "p" };
      if (!pins.some(existing => existing.id === pin.id)) pins.push(pin);
      return pin;
    }
    if (command === "unpin_item") {
      const index = pins.findIndex(pin => pin.kind === args.kind && pin.item_id === args.itemId);
      if (index >= 0) pins.splice(index, 1);
      return;
    }
    if (command === "move_pin") {
      const index = pins.findIndex(pin => pin.id === args.id);
      pins.splice(args.index, 0, ...pins.splice(index, 1));
      return pins;
    }
    if (command === "create_label" || command === "create_module") {
      if (categoryError || !args.name.trim()) throw new Error("Cannot create category");
      const item = { id: `new-${command}`, project_id: args.projectId, name: args.name.trim(),
        ...(command === "create_label" ? { color: args.color } : { description: args.description }) };
      (command === "create_label" ? labels : modules).push(item);
      return item;
    }
    if (command === "update_label" || command === "update_module") {
      if (categoryError || !args.draft.name.trim()) throw new Error("Cannot update category");
      const list = command === "update_label" ? labels : modules;
      const item = list.find(entry => entry.id === args.original.id);
      Object.assign(item, args.draft);
      return item;
    }
    if (command === "delete_label" || command === "delete_module") {
      if (categoryError) throw new Error("Cannot delete category");
      const list = command === "delete_label" ? labels : modules;
      list.splice(list.findIndex(item => item.id === args.id), 1);
      return;
    }
    if (command === "tasks") return tasks.filter(task => !task.archived_at && (task.project_id || "p") === args.projectId);
    if (command === "archived_tasks") {
      if (archiveListError) throw new Error("Cannot load archive");
      return tasks.filter(task => task.archived_at);
    }
    if (command === "task_history") {
      if (historyWait) await historyWait;
      if (historyError) throw new Error("Cannot load history");
      return [{ field: "title", at: 0, old_value: "<unsafe>", new_value: "Changed" }];
    }
    if (command === "archive_task") {
      if (archiveError) throw new Error("Cannot archive");
      const task = tasks.find(item => item.id === args.taskId);
      task.archived_at = 1;
      const pinIndex = pins.findIndex(pin => pin.kind === "task" && pin.item_id === task.id);
      if (pinIndex >= 0) pins.splice(pinIndex, 1);
      return task;
    }
    if (command === "restore_task") {
      if (restoreError) throw new Error("Cannot restore");
      const task = tasks.find(item => item.id === args.taskId);
      task.archived_at = null;
      return task;
    }
    if (command === "data_version") { versionCalls++; return 1; }
    if (command === "create_lane") {
      lastLane = args;
      if (laneError || !args.name.trim()) throw new Error("Cannot create lane");
      const lane = { id: `lane-${lanes.length}`, name: args.name.trim(), status: "doing" };
      lanes.push(lane);
      return lane;
    }
    if (command === "rename_lane") {
      if (renameLaneError || !args.name.trim()) throw new Error("Cannot rename lane");
      const lane = lanes.find(item => item.id === args.laneId);
      if (!lane) throw new Error("Lane not found");
      lane.name = args.name.trim();
      return lane;
    }
    if (command === "delete_lane") {
      lastDelete = args;
      if (deleteLaneError) throw new Error("Cannot delete lane");
      const source = lanes.find(item => item.id === args.laneId);
      const target = lanes.find(item => item.id === args.moveTasksTo);
      if (!source || !target || source.status === "backlog" || source === target) throw new Error("Invalid lane");
      tasks.filter(task => task.lane_id === source.id).forEach(task => {
        task.lane_id = target.id;
        task.status = target.status;
      });
      lanes.splice(lanes.indexOf(source), 1);
      return;
    }
    if (command === "move_lane") {
      if (reorderError) throw new Error("Cannot reorder lane");
      lastReorder = args;
      const lane = lanes.find(item => item.id === args.laneId);
      if (!lane || lane.status === "backlog") throw new Error("Invalid lane");
      lanes.splice(lanes.indexOf(lane), 1);
      const backlogCount = lanes.filter(item => item.status === "backlog").length;
      lanes.splice(backlogCount + args.index, 0, lane);
      return lanes;
    }
    if (command === "set_lane_status") {
      if (statusError) throw new Error("Cannot change lane status");
      const lane = lanes.find(item => item.id === args.laneId);
      if (!lane || lane.status === "backlog" || args.status === "backlog") throw new Error("Invalid status");
      lastStatus = args;
      lane.status = args.status;
      tasks.filter(task => task.lane_id === lane.id).forEach(task => { task.status = args.status; });
      return lane;
    }
    if (command === "save_task_details") {
      lastDetails = args;
      if (detailsWait) await detailsWait;
      if (detailsError) throw new Error("Cannot save details");
      const task = tasks.find(item => item.id === args.original.id);
      Object.assign(task, args.draft);
      return task;
    }
    if (command === "create_task") {
      lastCreate = args;
      if (createError || !args.title.trim()) throw new Error("Cannot create");
      const task = { id: String(tasks.length + 1), number: tasks.length + 1,
        lane_id: args.laneId ?? "a", title: args.title };
      tasks.push(task);
      return task;
    }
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
    body: { style: {}, append: element => { preview = element; } },
    addEventListener: (name, callback) => { documentListeners[name] = callback; },
    querySelector: id => elements[id],
    querySelectorAll: selector => selector === "#tasks .task-title"
      ? elements["#tasks"].children.flatMap(lane => lane.children).flatMap(row => row.children)
        .filter(element => element.classList.contains("task-title"))
      : [],
    createElement: tag => Object.assign(new Element(), { tagName: tag.toUpperCase() }),
    createTextNode: text => Object.assign(new Element(), { textContent: text }),
    elementFromPoint: () => dropTarget,
  },
  setInterval: callback => { poll = callback; },
  setTimeout: callback => { searchTimer = callback; return 1; },
  clearTimeout: () => { searchTimer = null; },
});

(async () => {
  vm.runInContext(readFileSync(join(__dirname, "../ui/main.js"), "utf8"), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar"].hidden, true);
  assert.equal(elements["#sidebar"].style.width, "250px");
  assert.notEqual(elements["#projects"].hidden, true);
  assert.equal(elements["#projects"].children[0].getAttribute("aria-label"), "Project (P)");
  assert.equal(elements["#projects"].children[0].title, "Project (P)");
  assert.equal(elements["#pin-list"].hidden, true);
  elements["#sidebar-toggle"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar"].hidden, false);
  assert.equal(preferences.get("openboard.sidebarVisible"), "true");
  elements["#pins-toggle"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.notEqual(elements["#projects"].hidden, true);
  assert.equal(elements["#pin-list"].hidden, false);
  assert.equal(preferences.get("openboard.pinsExpanded"), "true");
  const resizer = elements["#sidebar-resize"];
  resizer.listeners.pointerdown({ button: 0, pointerId: 99, clientX: 250, preventDefault() {} });
  resizer.listeners.pointermove({ pointerId: 99, clientX: 600 });
  assert.equal(elements["#sidebar"].style.width, "320px");
  const resizePoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, resizePoll);
  resizer.listeners.pointerup({ pointerId: 99 });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(preferences.get("openboard.sidebarWidth"), "320");
  resizer.listeners.keydown({ key: "Home", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resizer.attributes["aria-valuenow"], "210");
  resizer.listeners.pointerdown({ button: 0, pointerId: 100, clientX: 210, preventDefault() {} });
  resizer.listeners.pointermove({ pointerId: 100, clientX: 260 });
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  assert.equal(elements["#sidebar"].style.width, "210px");
  assert.equal(preferences.get("openboard.sidebarWidth"), "210");
  documentListeners.keydown({ key: "s", ctrlKey: true, preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar"].hidden, true);
  documentListeners.keydown({ key: "s", ctrlKey: true, preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar"].hidden, false);
  context.document.activeElement = { tagName: "INPUT" };
  let shortcutPrevented = false;
  documentListeners.keydown({ key: "s", ctrlKey: true, preventDefault() { shortcutPrevented = true; } });
  assert.equal(shortcutPrevented, false);
  assert.equal(elements["#sidebar"].hidden, false);
  context.document.activeElement = null;
  const savePreference = context.window.localStorage.setItem;
  context.window.localStorage.setItem = () => { throw new Error("Storage unavailable"); };
  elements["#sidebar-toggle"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar"].hidden, false);
  assert.match(elements["#error"].textContent, /Storage unavailable/);
  context.window.localStorage.setItem = savePreference;
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  const [first, second] = elements["#tasks"].children;
  assert.equal(first.children[0].children[0].textContent, "To Do  1");
  assert.equal(first.children[1].children[1].textContent, "<unsafe>");
  assert.equal(second.children[0].children[0].textContent, "Custom  1");
  assert.equal(second.children[1].children[1].textContent, "Second");
  const taskActions = row => row.children[2].children[1].children[0];
  const taskMove = row => row.children[2].children[1].children[1].children[0];
  const cardMenu = first.children[1].children[2];
  const [cardTrigger, cardPanel] = cardMenu.children;
  assert.equal(cardPanel.hidden, true);
  cardTrigger.listeners.click();
  assert.equal(cardPanel.hidden, false);
  assert.equal(cardTrigger.getAttribute("aria-expanded"), "true");
  assert.equal(cardPanel.style.top, "124px");
  const [laneTrigger, lanePanel] = first.children[0].children[1].children;
  laneTrigger.listeners.click();
  assert.equal(cardPanel.hidden, true);
  assert.equal(lanePanel.hidden, false);
  cardTrigger.listeners.click();
  assert.equal(lanePanel.hidden, true);
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  assert.equal(cardPanel.hidden, true);
  assert.equal(cardTrigger.focused, true);
  cardTrigger.listeners.click();
  documentListeners.pointerdown({ target: new Element() });
  assert.equal(cardPanel.hidden, true);
  cardTrigger.listeners.click();
  windowListeners.resize();
  assert.equal(cardPanel.hidden, true);
  context.window.innerWidth = 150;
  context.window.innerHeight = 180;
  cardTrigger.listeners.click();
  assert.equal(cardPanel.style.left, "8px");
  assert.equal(cardPanel.style.top, "8px");
  cardTrigger.listeners.click();
  context.window.innerWidth = 1200;
  context.window.innerHeight = 800;
  const move = taskMove(first.children[1]);
  assert.equal(move.attributes["aria-label"], "Move P-1 to lane");
  move.value = "b";
  move.listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks[0].lane_id, "b");
  const updated = elements["#tasks"].children[1];
  assert.equal(updated.children[0].children[0].textContent, "Custom  2");
  const retry = taskMove(updated.children[1]);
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
  const titleDragRow = elements["#tasks"].children[0].children[1];
  const titleDragButton = titleDragRow.children[1];
  titleDragRow.listeners.pointerdown({
    button: 0, pointerId: 3, clientX: 30, clientY: 40,
    target: { closest: () => titleDragButton }, preventDefault() {},
  });
  assert.equal(titleDragButton.hasPointerCapture(3), true);
  titleDragRow.listeners.pointermove({ pointerId: 3, clientX: 90, clientY: 100 });
  dropTarget = null;
  titleDragRow.listeners.pointerup({ pointerId: 3, clientX: 90, clientY: 100 });
  let preventedDragClick = false;
  titleDragRow.listeners.click({
    preventDefault() { preventedDragClick = true; }, stopPropagation() {},
  });
  assert.equal(preventedDragClick, true);
  assert.equal(titleDragButton.hasPointerCapture(3), false);
  titleDragRow.listeners.pointerdown({
    button: 0, pointerId: 4, clientX: 30, clientY: 40,
    target: { closest: () => titleDragButton }, preventDefault() {},
  });
  titleDragRow.listeners.pointermove({ pointerId: 4, clientX: 90, clientY: 100 });
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  titleDragRow.listeners.click({ preventDefault() { throw new Error("Cancelled drag blocked a click"); } });

  const addFor = index => elements["#tasks"].children[index].children.at(-1).children[0];
  assert.equal(addFor(1).attributes["aria-label"], "Add work item to Custom");
  addFor(1).listeners.click();
  let form = elements["#tasks"].children[1].children.at(-1).children[0];
  assert.equal(form.children[0].focused, true);
  form.children[0].value = "Draft";
  createError = true;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(form.children[0].value, "Draft");
  assert.match(elements["#error"].textContent, /Cannot create/);
  assert.equal(tasks.length, 2);
  createError = false;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastCreate.projectId, "p");
  assert.equal(lastCreate.laneId, "b");
  assert.equal(tasks.at(-1).title, "Draft");
  assert.equal(tasks.at(-1).lane_id, "b");

  addFor(0).listeners.click();
  form = elements["#tasks"].children[0].children.at(-1).children[0];
  form.children[0].value = "Cancelled";
  form.listeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks.length, 3);
  assert.equal(addFor(0).textContent, "+ New task");
  elements["#task-title"].value = "Quick add";
  elements["#task-form"].reset = () => { elements["#task-title"].value = ""; };
  elements["#task-form"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastCreate.laneId, undefined);
  assert.equal(tasks.at(-1).title, "Quick add");
  assert.equal(tasks.at(-1).lane_id, "a");

  const laneForm = () => elements["#tasks"].children.at(-1).children[0];
  assert.equal(laneForm().textContent, "+ Add lane");
  laneForm().listeners.click();
  form = laneForm();
  form.children[0].value = "Review";
  const callsBeforePoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, callsBeforePoll);
  laneError = true;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot create lane/);
  assert.equal(form.children[0].value, "Review");
  assert.equal(lanes.length, 2);
  laneError = false;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastLane.projectId, "p");
  assert.equal(lastLane.name, "Review");
  assert.equal(elements["#tasks"].children[2].children[0].children[0].textContent, "Review  0");
  assert.equal(elements["#tasks"].children[2].children[1].className, "lane-empty");
  addFor(2).listeners.click();
  form = elements["#tasks"].children[2].children.at(-1).children[0];
  form.children[0].value = "Review item";
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks.at(-1).lane_id, lanes[2].id);
  laneForm().listeners.click();
  form = laneForm();
  form.children[0].value = "Cancelled";
  form.listeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lanes.length, 3);
  assert.equal(laneForm().textContent, "+ Add lane");

  const header = () => elements["#tasks"].children[2].children[0];
  const menuAt = index => elements["#tasks"].children[index].children[0].children[1];
  const actionAt = (index, text) => menuAt(index).children[1].children.find(item => item.textContent === text);
  assert.equal(menuAt(2).children[0].attributes["aria-label"], "Options for Review lane");
  menuAt(2).children[0].listeners.click();
  assert.equal(menuAt(2).children[1].hidden, false);
  const menuPoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, menuPoll);
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  assert.equal(menuAt(2).children[1].hidden, true);
  assert.equal(menuAt(2).children[0].focused, true);
  actionAt(2, "Rename…").listeners.click();
  form = header().children[0];
  assert.equal(form.children[0].value, "Review");
  form.children[0].value = "In review";
  renameLaneError = true;
  const renamePoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, renamePoll);
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(form.children[0].value, "In review");
  assert.match(elements["#error"].textContent, /Cannot rename lane/);
  assert.equal(lanes[2].name, "Review");
  renameLaneError = false;
  form.children[0].value = "  ";
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(form.children[0].value, "  ");
  assert.equal(lanes[2].name, "Review");
  form.children[0].value = "In review";
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(header().children[0].textContent, "In review  1");
  assert.equal(menuAt(2).children[0].attributes["aria-label"], "Options for In review lane");
  assert.equal(tasks.at(-1).lane_id, lanes[2].id);
  assert.equal(lanes[2].status, "doing");
  actionAt(2, "Rename…").listeners.click();
  form = header().children[0];
  form.children[0].value = "Cancelled";
  form.listeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lanes[2].name, "In review");

  lanes[0].status = "backlog";
  lanes[0].name = "Backlog";
  lanes[1].status = "todo";
  await vm.runInContext("refresh()", context);
  assert.equal(elements["#tasks"].children[0].children[0].children.length, 2);
  assert.equal(menuAt(0).children[1].children.length, 1);
  assert.equal(actionAt(2, "Delete lane…").textContent, "Delete lane…");
  actionAt(2, "Delete lane…").listeners.click();
  form = header().children[0];
  assert.match(form.children[0].textContent, /Custom/);
  form.children[2].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lanes.length, 3);
  assert.equal(tasks.at(-1).lane_id, lanes[2].id);
  actionAt(2, "Delete lane…").listeners.click();
  form = header().children[0];
  deleteLaneError = true;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot delete lane/);
  assert.equal(lanes.length, 3);
  assert.equal(tasks.at(-1).lane_id, lanes[2].id);
  deleteLaneError = false;
  form.listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastDelete.laneId, "lane-2");
  assert.equal(lastDelete.moveTasksTo, "b");
  assert.equal(lanes.length, 2);
  assert.equal(tasks.at(-1).lane_id, "b");
  assert.equal(tasks.at(-1).status, "todo");
  actionAt(1, "Delete lane…").listeners.click();
  form = elements["#tasks"].children[1].children[0].children[0];
  assert.match(form.children[0].textContent, /Backlog/);
  form.listeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lanes.length, 2);

  lanes.push({ id: "c", name: "Review", status: "doing" }, { id: "d", name: "Done", status: "done" });
  await vm.runInContext("refresh()", context);
  assert.equal(elements["#tasks"].children[0].children[0].children.length, 2);
  assert.equal(actionAt(1, "Move left").disabled, true);
  assert.equal(actionAt(3, "Move right").disabled, true);
  reorderError = true;
  actionAt(2, "Move left").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot reorder lane/);
  assert.equal(lanes[2].id, "c");
  reorderError = false;
  actionAt(2, "Move left").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastReorder.laneId, "c");
  assert.equal(lastReorder.index, 0);
  assert.deepEqual(lanes.map(lane => lane.id), ["a", "c", "b", "d"]);
  assert.equal(tasks.at(-1).lane_id, "b");
  actionAt(1, "Move right").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(lanes.map(lane => lane.id), ["a", "b", "c", "d"]);

  assert.equal(actionAt(1, "To Do").attributes["aria-pressed"], "true");
  statusError = true;
  actionAt(1, "Done").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot change lane status/);
  assert.equal(lanes[1].status, "todo");
  assert.equal(tasks.at(-1).status, "todo");
  statusError = false;
  actionAt(1, "Done").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastStatus.laneId, "b");
  assert.equal(lastStatus.status, "done");
  assert.equal(lanes[1].status, "done");
  assert.equal(tasks.at(-1).status, "done");
  assert.equal(actionAt(1, "Done").attributes["aria-pressed"], "true");
  assert.equal(actionAt(1, "Move left").disabled, true);
  actionAt(1, "In Progress").listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks.at(-1).status, "doing");

  const taskRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  taskRow.children[1].listeners.click();
  assert.equal(elements["#task-details"].open, true);
  assert.equal(elements["#task-details"].modal, false);
  assert.equal(elements["#details-heading"].textContent, "P-1");
  const otherTaskRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "2");
  let finishHistory;
  historyWait = new Promise(resolve => { finishHistory = resolve; });
  elements["#history-tab"].listeners.click();
  assert.equal(elements["#details-form"].hidden, true);
  otherTaskRow.children[1].listeners.click();
  assert.equal(elements["#details-heading"].textContent, "P-2");
  assert.equal(elements["#details-form"].hidden, false);
  finishHistory();
  await new Promise(resolve => setImmediate(resolve));
  historyWait = null;
  assert.equal(elements["#history-content"].children.length, 0);
  assert.equal(elements["#history-content"].textContent, "");
  taskRow.children[1].listeners.click();
  assert.equal(elements["#details-heading"].textContent, "P-1");
  const detailsPoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, detailsPoll);
  elements["#details-title"].value = "Changed";
  taskRow.children[1].listeners.click();
  assert.equal(elements["#details-title"].value, "Changed");
  otherTaskRow.children[1].listeners.click();
  assert.equal(elements["#details-heading"].textContent, "P-1");
  assert.equal(elements["#details-title"].value, "Changed");
  assert.match(elements["#details-error"].textContent, /Save or cancel/);
  const markdown = "- [ ] First\r\n+ [X] **Second**\r\n\r\n````markdown\r\n```js\r\nconst value = '<script>';\r\n```\r\n````\r\n\r\n###### Small heading\r\n3. Third item";
  elements["#details-notes"].value = markdown;
  elements["#notes-preview"].listeners.click();
  let notePreview = elements["#details-notes-preview"];
  assert.equal(notePreview.hidden, false);
  assert.equal(elements["#notes-preview"].getAttribute("aria-pressed"), "true");
  const firstCheck = notePreview.children[0].children[0];
  assert.equal(firstCheck.disabled, false);
  firstCheck.checked = true;
  firstCheck.listeners.change();
  assert.equal(elements["#details-notes"].value, markdown.replace("- [ ] First", "- [x] First"));
  assert.notEqual(tasks[0].notes, elements["#details-notes"].value);
  assert.equal(notePreview.children[1].children[0].checked, true);
  const codeBlock = notePreview.children.find(child => child.className === "markdown-code");
  assert.equal(codeBlock.children[0].children[0].textContent, "markdown");
  await codeBlock.children[0].children[1].listeners.click();
  assert.equal(clipboardText, "```js\nconst value = '<script>';\n```");
  clipboardError = true;
  await codeBlock.children[0].children[1].listeners.click();
  assert.match(elements["#details-error"].textContent, /Could not copy code.*Clipboard denied/);
  assert.equal(codeBlock.children[0].children[1].disabled, false);
  clipboardError = false;
  assert.equal(notePreview.children.at(-2).tagName, "H6");
  assert.equal(notePreview.children.at(-1).tagName, "OL");
  assert.equal(notePreview.children.at(-1).start, 3);
  elements["#notes-edit"].listeners.click();
  assert.equal(elements["#details-notes"].hidden, false);
  assert.equal(elements["#notes-edit"].getAttribute("aria-pressed"), "true");
  assert.equal(elements["#details-notes"].focused, true);
  elements["#details-notes"].value = "~~~js\n\n~~~\n\n[unsafe](javascript:alert)\n\n<script>text</script>";
  elements["#notes-preview"].listeners.click();
  assert.equal(notePreview.children[0].children[1].children[0].textContent, "");
  assert.equal(notePreview.children[1].children[0].tagName, undefined);
  assert.equal(notePreview.children[2].textContent, "<script>text</script>");
  elements["#details-notes"].value = "";
  elements["#notes-preview"].listeners.click();
  assert.equal(notePreview.hidden, false);
  assert.equal(notePreview.children.length, 0);
  elements["#details-notes"].value = "# Notes\n\n- item";
  elements["#details-notes"].listeners.input();
  elements["#notes-preview"].listeners.click();
  assert.equal(elements["#details-notes-preview"].hidden, false);
  assert.equal(elements["#details-notes"].hidden, true);
  assert.match(elements["#details-notes-preview"].textContent, /Notes/);
  elements["#details-kind"].value = "bug";
  elements["#details-priority"].value = "high";
  elements["#details-due"].value = "2026-12-15";
  elements["#details-tab"].listeners.keydown({ key: "ArrowRight", preventDefault() {} });
  assert.equal(elements["#history-tab"].getAttribute("aria-selected"), "true");
  elements["#history-tab"].listeners.keydown({ key: "ArrowLeft", preventDefault() {} });
  assert.equal(elements["#details-form"].hidden, false);
  assert.equal(elements["#details-title"].value, "Changed");
  assert.equal(elements["#details-notes"].value, "# Notes\n\n- item");
  elements["#details-expand"].listeners.click();
  assert.equal(elements["#task-details"].modal, true);
  assert.equal(elements["#task-details"].dataset.expanded, "true");
  assert.equal(elements["#details-notes"].value, "# Notes\n\n- item");
  elements["#details-expand"].listeners.click();
  assert.equal(elements["#task-details"].modal, false);
  assert.equal(elements["#task-details"].dataset.expanded, undefined);
  assert.equal(elements["#details-kind"].value, "bug");
  detailsError = true;
  elements["#details-form"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, true);
  assert.equal(elements["#details-notes"].value, "# Notes\n\n- item");
  assert.match(elements["#details-error"].textContent, /Cannot save details/);
  detailsError = false;
  let finishSave;
  detailsWait = new Promise(resolve => { finishSave = resolve; });
  elements["#details-form"].listeners.submit({ preventDefault() {} });
  assert.equal(elements["#details-notes"].disabled, true);
  assert.equal(elements["#details-notes-preview"].inert, true);
  assert.equal(elements["#notes-edit"].disabled, true);
  assert.equal(elements["#details-cancel"].disabled, true);
  finishSave();
  await new Promise(resolve => setImmediate(resolve));
  detailsWait = null;
  assert.equal(elements["#task-details"].open, false);
  assert.equal(lastDetails.original.id, "1");
  assert.equal(lastDetails.draft.due_date, "2026-12-15");
  assert.equal(tasks[0].title, "Changed");
  assert.equal(tasks[0].notes, "# Notes\n\n- item");
  assert.equal(tasks[0].kind, "bug");
  assert.equal(tasks[0].priority, "high");
  const savedRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  taskActions(savedRow).children[1].listeners.click();
  elements["#details-title"].value = "Discarded";
  elements["#details-notes"].value = "- [ ] Cancel check";
  elements["#notes-preview"].listeners.click();
  const cancelledCheck = elements["#details-notes-preview"].children[0].children[0];
  cancelledCheck.checked = true;
  cancelledCheck.listeners.change();
  assert.equal(elements["#details-notes"].value, "- [x] Cancel check");
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, false);
  assert.equal(tasks[0].title, "Changed");
  assert.equal(tasks[0].notes, "# Notes\n\n- item");
  const closeRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  closeRow.children[1].listeners.click();
  elements["#details-title"].value = "Discarded by close";
  elements["#app-appearance"].value = "dark";
  elements["#app-appearance"].listeners.change();
  elements["#details-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, false);
  assert.equal(tasks[0].title, "Changed");
  assert.equal(JSON.parse(preferences.get("openboard.display")).appearance, "dark");
  const focusedRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  assert.equal(focusedRow.children[1].focused, true);

  const savedAgain = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  taskActions(savedAgain).children[1].listeners.click();
  historyError = true;
  elements["#history-tab"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#history-content"].textContent, /Cannot load history/);
  historyError = false;
  elements["#history-tab"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  const change = elements["#history-content"].children[0].children[0];
  assert.equal(change.children[0].textContent, "title");
  assert.equal(change.children[2].textContent, "<unsafe> → Changed");
  elements["#details-notes"].value = "Unsaved";
  elements["#details-archive"].listeners.click();
  assert.match(elements["#details-error"].textContent, /Save or cancel/);
  assert.equal(tasks[0].archived_at, undefined);
  elements["#details-notes"].value = tasks[0].notes;
  archiveError = true;
  elements["#details-archive"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, true);
  assert.match(elements["#details-error"].textContent, /Cannot archive/);
  archiveError = false;
  elements["#details-archive"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, false);
  assert.equal(tasks[0].archived_at, 1);
  assert.equal(elements["#tasks"].children.flatMap(lane => lane.children).some(item => item.dataset.taskId === "1"), false);
  archiveListError = true;
  elements["#archive-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot load archive/);
  assert.notEqual(elements["#archive-dialog"].open, true);
  archiveListError = false;
  elements["#archive-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#archive-dialog"].open, true);
  const archivePoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, archivePoll);
  const archivedItem = elements["#archive-list"].children[0];
  assert.equal(archivedItem.children[0].children[0].textContent, "P-1  Changed");
  archivedItem.children[1].open = true;
  archivedItem.children[1].listeners.toggle();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(archivedItem.children[1].children[1].children[0].children[0].children[0].textContent, "title");
  restoreError = true;
  archivedItem.children[0].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#archive-error"].textContent, /Cannot restore/);
  assert.equal(tasks[0].archived_at, 1);
  restoreError = false;
  archivedItem.children[0].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(tasks[0].archived_at, null);
  assert.equal(elements["#archive-list"].children[0].textContent, "No archived work items.");
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#archive-dialog"].open, false);
  assert.equal(elements["#tasks"].children.flatMap(lane => lane.children).some(item => item.dataset.taskId === "1"), true);

  const other = { ...defaultTheme, id: "other", name: "Other", key: "OTH" };
  const found = { id: "other-task", project_id: "other", lane_id: "a", number: 7, title: "<other>",
    notes: "A note", kind: "task", priority: "none", due_date: null };
  allProjects.push(other);
  tasks.push(found);
  let queries = [];
  searchHandler = async query => {
    queries.push(query);
    if (query === "fail") throw new Error("Search failed");
    return [[other], [found], [], allProjects];
  };
  let prevented = false;
  documentListeners.keydown({ key: "k", ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(elements["#search-dialog"].open, true);
  assert.equal(elements["#search-query"].focused, true);
  const searchPoll = versionCalls;
  poll();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(versionCalls, searchPoll);
  const query = value => {
    elements["#search-query"].value = value;
    elements["#search-query"].listeners.input();
  };
  query("  other  ");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(queries, ["other"]);
  let results = elements["#search-results"].children;
  assert.equal(results[0].children[0].textContent, "Other");
  assert.equal(results[1].children[0].textContent, "<other>");
  assert.equal(results[1].children[1].textContent, "OTH-7 · Other");
  query(" ");
  assert.equal(elements["#search-results"].children.length, 0);
  assert.equal(searchTimer, null);
  query("fail");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#search-status"].textContent, /Search failed/);
  assert.equal(elements["#search-status"].attributes.role, "alert");

  let resolveOld;
  searchHandler = query => query === "old"
    ? new Promise(resolve => { resolveOld = resolve; })
    : Promise.resolve([[other], [], [], allProjects]);
  query("old");
  searchTimer();
  query("new");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  resolveOld([[], [found], [], allProjects]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-results"].children.some(item => item.children[0].textContent === found.title), false);
  assert.equal(elements["#search-results"].children[0].children[0].textContent, "Other");
  elements["#search-query"].listeners.keydown({ key: "Enter", preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, false);
  assert.equal(elements["#heading"].textContent, "Other");

  searchHandler = async () => [[], [], [], allProjects];
  for (const [command, disclosure, input] of [
    ["New Project", "#project-create", "#project-name"],
    ["New Work Item", "#task-create", "#task-title"]
  ]) {
    elements[disclosure].open = false;
    elements[input].focused = false;
    elements["#search-open"].listeners.click();
    query(command);
    searchTimer();
    await new Promise(resolve => setImmediate(resolve));
    elements["#search-results"].children.find(item => item.children[0].textContent === command).listeners.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements["#search-dialog"].open, false);
    assert.equal(elements[disclosure].open, true);
    assert.equal(elements[input].focused, true);
    elements[disclosure].open = false;
  }

  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  searchHandler = async () => [[], [found], [], allProjects];
  elements["#search-open"].listeners.click();
  query("other");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  found.title = "Updated after search";
  elements["#search-results"].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, false);
  assert.equal(elements["#task-details"].open, true);
  assert.equal(elements["#details-heading"].textContent, "OTH-7");
  assert.equal(elements["#details-title"].value, "Updated after search");
  elements["#details-notes"].value = "Unsaved change";
  prevented = false;
  documentListeners.keydown({ key: "k", ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
  assert.equal(elements["#search-dialog"].open, false);
  assert.equal(elements["#details-notes"].value, "Unsaved change");
  elements["#details-cancel"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));

  elements["#search-open"].listeners.click();
  query("other");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  found.archived_at = 1;
  elements["#search-results"].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, true);
  assert.match(elements["#search-status"].textContent, /no longer available/);
  assert.notEqual(elements["#task-details"].open, true);
  documentListeners.keydown({ key: "Escape", preventDefault() {} });
  assert.equal(elements["#search-dialog"].open, false);

  elements["#search-open"].listeners.click();
  searchHandler = async () => [[], [], [], allProjects];
  query("nothing");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-status"].textContent, "No results.");
  searchHandler = async () => [Array(8).fill(other), [], [], allProjects];
  query("many");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#search-status"].textContent, /Refine your search/);
  searchHandler = async () => [[], [found], [], [project]];
  query("missing project");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#search-status"].textContent, /Some results are no longer available/);
  let resolveClosed;
  searchHandler = () => new Promise(resolve => { resolveClosed = resolve; });
  query("waiting");
  searchTimer();
  elements["#search-close"].listeners.click();
  resolveClosed([[other], [], [], allProjects]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-results"].children.length, 0);

  const foundModule = { id: "other-launch", project_id: "other", name: "<Launch>", description: "" };
  modules.push(foundModule);
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  searchHandler = async () => [[], [], [foundModule], allProjects];
  elements["#search-open"].listeners.click();
  query("launch");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  results = elements["#search-results"].children;
  assert.equal(results[0].children[0].textContent, "<Launch>");
  assert.equal(results[0].children[1].textContent, "Module · Other");
  results[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, false);
  assert.equal(elements["#heading"].textContent, "Other");
  assert.equal(elements["#filter-module"].value, "other-launch");

  elements["#search-open"].listeners.click();
  query("launch");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  modules.splice(modules.indexOf(foundModule), 1);
  elements["#search-results"].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, true);
  assert.match(elements["#search-status"].textContent, /Module is no longer available/);
  elements["#search-close"].listeners.click();

  searchHandler = async () => [[], [], [], allProjects];
  elements["#search-open"].listeners.click();
  query("go work");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  results = elements["#search-results"].children;
  assert.equal(results[0].children[0].textContent, "Go to Work Items");
  assert.equal(results[0].children[1].textContent, "Command");
  results[0].listeners.keydown({ key: "ArrowUp", preventDefault() {} });
  assert.equal(elements["#search-query"].focused, true);
  results[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#search-dialog"].open, false);
  assert.equal(elements["#work"].hidden, false);

  elements["#search-open"].listeners.click();
  query("show list");
  searchTimer();
  await new Promise(resolve => setImmediate(resolve));
  elements["#search-results"].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#view-layout"].value, "list");
  assert.equal(preferences.get("openboard.layout"), "list");

  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  tasks[0].label_ids = ["label"];
  tasks[0].module_id = "module";
  tasks[0].kind = "bug";
  tasks[0].priority = "high";
  elements["#view-layout"].value = "list";
  elements["#view-layout"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#tasks"].className, /list-view/);
  assert.equal(preferences.get("openboard.layout"), "list");
  elements["#filter-kind"].value = "bug";
  elements["#filter-kind"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#filter-summary"].textContent, /1 of/);
  assert.equal(elements["#tasks"].children.flatMap(lane => lane.children).filter(item => item.dataset.taskId).length, 1);
  elements["#filter-label"].value = "label";
  elements["#filter-label"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#filter-summary"].textContent, /1 of/);
  elements["#filter-module"].value = "other-module";
  elements["#filter-module"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#filter-summary"].textContent, /0 of/);
  elements["#clear-filters"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#filter-kind"].value, "");
  assert.equal(elements["#filter-label"].value, "");
  assert.equal(elements["#filter-module"].value, "");
  assert.equal(tasks[0].archived_at, null);
  elements["#view-layout"].value = "board";
  elements["#view-layout"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  elements["#show-backlog"].checked = false;
  elements["#show-backlog"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#tasks"].children.some(lane => lane.dataset.laneId === "a"), false);
  assert.equal(preferences.get("openboard.backlog"), "false");
  elements["#done-window"].value = "7";
  elements["#done-window"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(preferences.get("openboard.doneWindow"), "7");
  const oldDone = { id: "old-done", project_id: "p", lane_id: "d", number: 30, title: "Old",
    kind: "task", priority: "none", completed_at: Date.now() - 31 * 86400000 };
  const recentDone = { ...oldDone, id: "recent-done", title: "Recent", completed_at: Date.now() - 6 * 86400000 };
  const undatedDone = { ...oldDone, id: "undated-done", title: "Undated", completed_at: null };
  tasks.push(oldDone, recentDone, undatedDone);
  await vm.runInContext("refresh()", context);
  let visibleIds = elements["#tasks"].children.flatMap(lane => lane.children).map(item => item.dataset.taskId);
  assert.equal(visibleIds.includes("old-done"), false);
  assert.equal(visibleIds.includes("recent-done"), true);
  assert.equal(visibleIds.includes("undated-done"), true);
  elements["#done-window"].value = "all";
  elements["#done-window"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  visibleIds = elements["#tasks"].children.flatMap(lane => lane.children).map(item => item.dataset.taskId);
  assert.equal(visibleIds.includes("old-done"), true);
  assert.equal(tasks.includes(oldDone), true);
  elements["#view-layout"].value = "list";
  elements["#view-layout"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#tasks"].children.some(lane => lane.dataset.laneId === "a"), true);
  elements["#filter-kind"].value = "bug";
  elements["#filter-label"].value = "label";
  elements["#filter-module"].value = "module";
  await vm.runInContext("selectedProject = 'other'; refresh()", context);
  assert.equal(elements["#filter-kind"].value, "");
  assert.equal(elements["#filter-label"].value, "");
  assert.equal(elements["#filter-module"].value, "");
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  const originalAssignment = { module_id: tasks[0].module_id, label_ids: tasks[0].label_ids };
  Object.assign(tasks[0], { module_id: "module", label_ids: ["label"] });
  const categoryDone = { ...tasks[0], id: "category-done", lane_id: "d", status: "done", title: "Completed category item" };
  tasks.push(categoryDone);
  elements["#modules-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#category-page"].hidden, false);
  assert.equal(elements["#work"].hidden, true);
  assert.equal(elements["#layout-heading"].textContent, "Modules");
  assert.equal(elements["#modules-open"].getAttribute("aria-current"), "true");
  let moduleCard = elements["#category-page"].children[1].children[0];
  assert.equal(moduleCard.children[1].textContent, "2 work items · 1 done");
  assert.equal(moduleCard.children[2].max, 2);
  assert.equal(moduleCard.children[2].value, 1);
  moduleCard.children.at(-1).listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  moduleCard = elements["#category-page"].children[1].children[0];
  assert.equal(moduleCard.children.at(-1).textContent, "Unpin");
  moduleCard.children.at(-1).listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  moduleCard = elements["#category-page"].children[1].children[0];
  moduleCard.children[0].children[1].listeners.click();
  assert.equal(elements["#categories-dialog"].open, true);
  assert.equal(elements["#category-name"].value, "Launch");
  elements["#category-cancel"].listeners.click();
  elements["#categories-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#category-page"].hidden, false);
  elements["#category-add"].listeners.click();
  assert.equal(elements["#category-editor-heading"].textContent, "New module");
  elements["#category-cancel"].listeners.click();
  elements["#categories-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  elements["#filter-kind"].value = "bug";
  elements["#filter-priority"].value = "urgent";
  moduleCard = elements["#category-page"].children[1].children[0];
  moduleCard.children[0].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#work"].hidden, false);
  assert.equal(elements["#filter-module"].value, "module");
  assert.equal(elements["#filter-kind"].value, "");
  assert.equal(elements["#filter-priority"].value, "");
  elements["#labels-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#layout-heading"].textContent, "Labels");
  assert.equal(elements["#labels-open"].getAttribute("aria-current"), "true");
  const labelCard = elements["#category-page"].children[1].children[0];
  assert.equal(labelCard.children[1].textContent, "2 work items · 1 done");
  labelCard.children[0].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#filter-label"].value, "label");
  assert.equal(elements["#filter-module"].value, "");
  const originalLabels = labels.splice(0);
  elements["#labels-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#category-page"].children[1].children[0].children[0].textContent, "No labels yet");
  labels.push(...originalLabels);
  Object.assign(tasks[0], originalAssignment);
  tasks.splice(tasks.indexOf(categoryDone), 1);
  await vm.runInContext("selectedPage = 'board'; filterLabel.value = ''; refresh()", context);
  elements["#categories-open"].listeners.click();
  assert.equal(elements["#categories-dialog"].open, true);
  let labelSection = elements["#categories-list"].children[0];
  labelSection.children.at(-1).listeners.click();
  elements["#category-name"].value = "Release";
  elements["#category-color"].value = "red";
  categoryError = true;
  elements["#category-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#categories-error"].textContent, /Cannot create/);
  assert.equal(elements["#category-name"].value, "Release");
  categoryError = false;
  elements["#category-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(labels.at(-1).name, "Release");
  assert.equal(labels.at(-1).color, "red");
  labelSection = elements["#categories-list"].children[0];
  labelSection.children[1].children[2].listeners.click();
  elements["#category-name"].value = "User Experience";
  elements["#category-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(labels[0].name, "User Experience");
  let moduleSection = elements["#categories-list"].children[1];
  moduleSection.children.at(-1).listeners.click();
  elements["#category-name"].value = "Beta";
  elements["#category-description"].value = "First release";
  elements["#category-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(modules.at(-1).description, "First release");
  moduleSection = elements["#categories-list"].children[1];
  moduleSection.children.at(-2).children[3].listeners.click();
  moduleSection.children.at(-2).children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(modules.some(item => item.name === "Beta"), false);
  elements["#categories-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  const rowForAssignment = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  taskActions(rowForAssignment).children[1].listeners.click();
  assert.equal(elements["#task-details"].open, true);
  elements["#details-module"].value = "other-module";
  const labelControls = elements["#details-labels"].children.slice(1).map(label => label.children[0]);
  labelControls.find(input => input.value === "new-create_label").checked = true;
  elements["#details-archive"].listeners.click();
  assert.match(elements["#details-error"].textContent, /Save or cancel/);
  elements["#details-form"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastDetails.draft.module_id, "other-module");
  assert.deepEqual(Array.from(lastDetails.draft.label_ids).sort(), ["label", "new-create_label"]);
  assert.equal(tasks[0].module_id, "other-module");
  const assignmentRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  const chips = assignmentRow.children[3].children;
  assert.deepEqual(chips.map(chip => chip.textContent), ["User Experience", "Release", "Later"]);
  assert.equal(chips[1].className, "label-chip color-red");
  elements["#app-appearance"].value = "light";
  elements["#card-density"].value = "compact";
  elements["#card-id"].checked = false;
  elements["#card-labels"].checked = false;
  elements["#card-module"].checked = false;
  elements["#card-priority"].checked = true;
  elements["#card-due"].checked = true;
  elements["#card-density"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  const displayRow = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  assert.equal(context.document.body.style.colorScheme, "light");
  assert.equal(elements["#tasks"].dataset.density, "compact");
  assert.equal(displayRow.children[0].hidden, true);
  assert.deepEqual(displayRow.children[3].children.map(chip => chip.textContent), ["Priority: high", "Due: 2026-12-15"]);
  elements["#app-appearance"].value = "dark";
  elements["#card-density"].value = "comfortable";
  vm.runInContext("loadDisplayPreferences()", context);
  assert.equal(elements["#app-appearance"].value, "light");
  assert.equal(elements["#card-density"].value, "compact");
  preferences.set("openboard.display", '{"appearance":"invalid"}');
  assert.throws(() => vm.runInContext("loadDisplayPreferences()", context), /Invalid display preferences/);
  for (const name of ["id", "labels", "module"]) elements[`#card-${name}`].checked = true;
  for (const name of ["priority", "due"]) elements[`#card-${name}`].checked = false;
  elements["#app-appearance"].value = "auto";
  elements["#card-density"].value = "comfortable";
  elements["#app-appearance"].listeners.change();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(context.document.body.style.colorScheme, "");
  elements["#manage-projects"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#projects-dialog"].open, true);
  let projectRow = elements["#projects-list"].children[0].children[1];
  assert.equal(projectRow.children[1].disabled, true);
  projectRow.children[2].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(allProjects.map(item => item.id), ["other", "p"]);
  projectRow = elements["#projects-list"].children[0].children[2];
  projectRow.children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(allProjects.map(item => item.id), ["p", "other"]);
  projectRow = elements["#projects-list"].children[0].children[1];
  projectRow.children[3].listeners.click();
  elements["#edit-theme-mode"].value = "dark";
  elements["#edit-theme-count"].value = "2";
  elements["#theme-color-1"].value = "#ff0000";
  elements["#theme-color-2"].value = "#0000ff";
  elements["#edit-theme-intensity"].value = "75";
  elements["#edit-theme-grain"].value = "60";
  elements["#edit-theme-count"].listeners.change();
  assert.equal(elements["#sidebar"].style.colorScheme, "dark");
  assert.match(elements["#sidebar"].style.backgroundImage, /rgba\(255, 0, 0, 0.3\)/);
  assert.equal(elements["#theme-color-label-2"].hidden, false);
  assert.equal(elements["#theme-color-label-3"].hidden, true);
  elements["#project-edit-cancel"].listeners.click();
  assert.equal(elements["#sidebar"].style.colorScheme, "");
  projectRow.children[3].listeners.click();
  elements["#edit-theme-mode"].value = "dark";
  elements["#edit-theme-count"].value = "2";
  elements["#theme-color-1"].value = "#ff0000";
  elements["#theme-color-2"].value = "#0000ff";
  elements["#edit-theme-intensity"].value = "75";
  elements["#edit-theme-grain"].value = "60";
  elements["#edit-theme-count"].listeners.change();
  elements["#edit-project-name"].value = "Renamed";
  elements["#edit-project-key"].value = "NEW";
  elements["#edit-project-notes"].value = "Description";
  elements["#edit-project-icon"].value = "🚀";
  projectError = true;
  elements["#project-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#projects-error"].textContent, /Cannot save/);
  assert.equal(elements["#edit-project-notes"].value, "Description");
  projectError = false;
  elements["#project-editor"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(project.name, "Renamed");
  assert.equal(project.notes, "Description");
  assert.equal(project.icon, "🚀");
  assert.deepEqual(Array.from(project.theme_colors), ["#ff0000", "#0000ff"]);
  assert.equal(project.theme_mode, "dark");
  assert.equal(project.theme_intensity, 75);
  assert.equal(project.theme_grain, 60);
  assert.equal(elements["#sidebar"].style.colorScheme, "dark");
  projectRow.children[4].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastExportProject, "p");
  assert.match(elements["#projects-error"].textContent, /Exported .*openboard\.json/);
  elements["#export-data"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#projects-error"].textContent, "Exported /chosen/openboard.json.");
  transferCancelled = true;
  elements["#export-data"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#projects-error"].textContent, "Export cancelled.");
  elements["#import-replace"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#projects-error"].textContent, "Import cancelled.");
  assert.equal(elements["#projects-close"].disabled, false);
  transferCancelled = false;
  elements["#import-merge"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastImport.mode, "merge");
  assert.equal(lastImport.json, undefined);
  transferError = true;
  elements["#export-data"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#projects-error"].textContent, /Could not export data:.*Transfer failed/);
  assert.equal(elements["#export-data"].disabled, false);
  transferError = false;
  elements["#import-replace"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(lastImport.mode, "replace");
  assert.match(elements["#projects-error"].textContent, /Imported 1 projects and 2 work items/);
  projectRow = elements["#projects-list"].children[0].children[1];
  projectRefreshError = true;
  projectRow.children[5].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(project.archived, true);
  assert.match(elements["#projects-error"].textContent, /Saved, but could not refresh/);
  assert.equal(elements["#projects-list"].inert, true);
  projectRefreshError = false;
  elements["#projects-retry"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  elements["#projects-list"].children[1].children[1].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(project.archived, false);
  elements["#projects-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#heading"].textContent, "Renamed");
  assert.equal(elements["#sidebar"].style.colorScheme, "dark");
  assert.ok(Math.abs(Number(elements["#sidebar"].style["--theme-grain"]) - 0.084) < 1e-10);
  await vm.runInContext("selectedProject = 'other'; refresh()", context);
  assert.equal(elements["#sidebar"].style.colorScheme, "");
  assert.equal(elements["#sidebar"].style["--theme-grain"], "0");
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  assert.equal(elements["#sidebar"].style.colorScheme, "dark");
  const dateCases = vm.runInContext(`dashboardTasks([
    { id: "past", status: "todo", due_date: "2026-02-24" },
    { id: "today", status: "doing", due_date: "2026-02-25" },
    { id: "boundary", status: "todo", due_date: "2026-03-04" },
    { id: "later", status: "todo", due_date: "2026-03-05" },
    { id: "done", status: "done", due_date: "2026-02-24" }
  ], new Date(2026, 1, 25))`, context);
  assert.deepEqual(Array.from(dateCases.overdue, item => item.id), ["past"]);
  assert.deepEqual(Array.from(dateCases.dueThisWeek, item => item.id), ["today", "boundary"]);
  assert.deepEqual(Array.from(dateCases.dueSoon, item => item.id), ["past", "today", "boundary"]);
  const dateOffset = days => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return vm.runInContext("dateString", context)(date);
  };
  const dashboardItem = { id: "dashboard", project_id: "p", lane_id: "a", number: 44,
    title: "Dashboard task", status: "doing", due_date: dateOffset(-1), notes: "", kind: "task",
    priority: "none", label_ids: ["label"], module_id: "module" };
  const otherItem = { ...dashboardItem, id: "other-dashboard", project_id: "other", number: 45,
    title: "Other task", due_date: dateOffset(7) };
  const completedItem = { ...dashboardItem, id: "completed-dashboard", number: 46,
    title: "Completed task", status: "done", completed_at: Date.now() };
  tasks.push(dashboardItem, otherItem, completedItem);
  elements["#home-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#home"].hidden, false);
  const homeCards = elements["#home"].children[0].children;
  assert.match(homeCards[0].children[1].textContent, /Dashboard task/);
  assert.match(homeCards[1].children[1].textContent, /Other task/);
  homeCards[1].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, true);
  assert.equal(elements["#details-title"].value, "Other task");
  elements["#details-cancel"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  await vm.runInContext("selectedProject = 'p'; refresh()", context);
  elements["#overview-open"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#overview"].hidden, false);
  assert.equal(elements["#work"].hidden, true);
  const overviewSections = elements["#overview"].children;
  assert.equal(overviewSections[0].children[1].textContent, "Description");
  assert.ok(overviewSections[0].children[0].textContent.endsWith(project.name));
  const progressCard = overviewSections[2];
  const counts = ["done", "doing", "todo", "backlog"].map(status => tasks.filter(task => !task.archived_at && (task.project_id || "p") === project.id && task.status === status).length);
  assert.match(progressCard.children[1].getAttribute("aria-label"), /work items done \(\d+%\)/);
  assert.deepEqual(progressCard.children[1].children.map(segment => Number(segment.style.flexGrow)), counts.filter(Boolean));
  const labelProgress = overviewSections[4].children[0].children[1].children[0];
  assert.equal(labelProgress.value, 1);
  assert.equal(labelProgress.max, 3);
  vm.runInContext("renderOverview(currentProject, [], [], [])", context);
  assert.equal(elements["#overview"].children[2].children[1].children.length, 0);
  assert.equal(elements["#overview"].children[2].children[2].children.at(-1).textContent, "0% done");
  await vm.runInContext("refresh()", context);
  assert.match(overviewSections[3].children[0].children[1].textContent, /Dashboard task/);
  assert.match(overviewSections[3].children[1].children[1].textContent, /Completed task/);
  overviewSections[3].children[1].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#details-title"].value, "Completed task");
  elements["#details-cancel"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  elements["#overview"].children[4].children[0].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#work"].hidden, false);
  assert.equal(elements["#filter-label"].value, "label");
  const taskForPin = elements["#tasks"].children.flatMap(lane => lane.children).find(item => item.dataset.taskId === "1");
  taskActions(taskForPin).children[2].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#pinned"].hidden, false);
  assert.match(elements["#pin-list"].children[0].children[0].textContent, /NEW-1/);
  pins.push({ id: "cycle-pin", project_id: "p", kind: "cycle", item_id: "cycle" });
  elements["#categories-open"].listeners.click();
  let moduleRows = elements["#categories-list"].children[1].children;
  moduleRows[1].children[4].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  elements["#categories-close"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#pin-list"].children.length, 2);
  elements["#pin-list"].children[1].children[1].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(pins.map(pin => pin.kind), ["module", "task", "cycle"]);
  elements["#pin-list"].children[0].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#filter-module"].value, "module");
  assert.equal(elements["#filter-label"].value, "");
  elements["#pin-list"].children[1].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#task-details"].open, true);
  elements["#details-cancel"].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  elements["#pin-list"].children[1].children[3].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(pins.some(pin => pin.kind === "task"), false);
  assert.equal(pins.some(pin => pin.kind === "cycle"), true);
  tasks.splice(tasks.indexOf(dashboardItem), 1);
  tasks.splice(tasks.indexOf(otherItem), 1);
  tasks.splice(tasks.indexOf(completedItem), 1);
  let resolveSuggestion;
  suggestHandler = name => name === "Old" ? new Promise(resolve => { resolveSuggestion = resolve; }) : Promise.resolve("NEW2");
  elements["#project-name"].value = "Old";
  elements["#project-name"].listeners.input();
  elements["#project-name"].value = "New project";
  elements["#project-name"].listeners.input();
  await new Promise(resolve => setImmediate(resolve));
  resolveSuggestion("OLD");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#project-key-preview"].textContent, "Work items: NEW2-1");
  elements["#project-key"].value = "ab";
  elements["#project-key"].listeners.input();
  assert.equal(elements["#project-key-preview"].textContent, "Work items: AB-1");
  elements["#project-icon"].value = "🚀";
  projectCreateError = true;
  elements["#project-form"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#error"].textContent, /Cannot create/);
  assert.equal(elements["#project-name"].value, "New project");
  assert.equal(elements["#project-icon"].value, "🚀");
  projectCreateError = false;
  elements["#project-form"].listeners.submit({ preventDefault() {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(createdProject.key, "ab");
  assert.equal(createdProject.icon, "🚀");
  assert.equal(elements["#project-name"].value, "");
  assert.equal(elements["#projects"].children.at(-1).textContent, "🚀");
  assert.equal(elements["#projects"].children.at(-1).getAttribute("aria-label"), "New project (ab)");
  assert.equal(elements["#projects"].children.at(-1).getAttribute("aria-current"), "true");
  assert.equal(elements["#sidebar-project"].textContent, "🚀 New project");
  assert.ok(elements["#projects"].children.at(-1).scrolled);
  elements["#projects"].children[0].listeners.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#sidebar-project"].textContent, `${allProjects[0].icon} ${allProjects[0].name}`.trim());
  assert.equal(elements["#projects"].children[0].getAttribute("aria-current"), "true");
  assert.equal(elements["#projects"].children[0].focused, true);
  assert.equal(elements["#projects"].children.at(-1).getAttribute("aria-current"), "false");
  elements["#new-project-open"].listeners.click();
  assert.equal(elements["#project-create"].open, true);
  assert.equal(elements["#project-name"].focused, true);
  assert.equal(vm.runInContext(`projectIconText({ icon: "folder" })`, context), "");
  suggestHandler = async () => { throw new Error("Unavailable"); };
  elements["#project-name"].value = "Draft";
  elements["#project-name"].listeners.input();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(elements["#project-key-preview"].textContent, /Unavailable/);
  elements["#project-cancel"].listeners.click();
  assert.equal(elements["#project-name"].value, "");
  assert.equal(elements["#project-key-preview"].textContent, "Work items: KEY-1");
  elements["#view-layout"].value = "board";
  elements["#show-backlog"].checked = true;
  elements["#done-window"].value = "7";
  const restarted = vm.createContext({ ...context });
  vm.runInContext(readFileSync(join(__dirname, "../ui/main.js"), "utf8"), restarted);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements["#view-layout"].value, "list");
  assert.equal(elements["#show-backlog"].checked, false);
  assert.equal(elements["#done-window"].value, "all");
})().catch(error => { console.error(error); process.exitCode = 1; });
