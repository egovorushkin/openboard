"use strict";

const invoke = window.__TAURI__.core.invoke;
const sidebar = document.querySelector("#sidebar");
const sidebarToggle = document.querySelector("#sidebar-toggle");
const sidebarResize = document.querySelector("#sidebar-resize");
const sidebarProject = document.querySelector("#sidebar-project");
const newProjectOpen = document.querySelector("#new-project-open");
const pinsToggle = document.querySelector("#pins-toggle");
const projects = document.querySelector("#projects");
const pinned = document.querySelector("#pinned");
const pinList = document.querySelector("#pin-list");
const tasks = document.querySelector("#tasks");
const heading = document.querySelector("#heading");
const layoutHeading = document.querySelector("#layout-heading");
const workHeading = document.querySelector("#work-heading");
const work = document.querySelector("#work");
const viewControls = document.querySelector("#view-controls");
const toolbarMenus = [...document.querySelectorAll(".toolbar-menu")];
const homeOpen = document.querySelector("#home-open");
const home = document.querySelector("#home");
const overview = document.querySelector("#overview");
const projectTabs = document.querySelector("#project-tabs");
const overviewOpen = document.querySelector("#overview-open");
const boardOpen = document.querySelector("#board-open");
const error = document.querySelector("#error");
const projectForm = document.querySelector("#project-form");
const projectCreate = document.querySelector("#project-create");
const projectName = document.querySelector("#project-name");
const projectKey = document.querySelector("#project-key");
const projectIcon = document.querySelector("#project-icon");
const projectKeyPreview = document.querySelector("#project-key-preview");
const projectCancel = document.querySelector("#project-cancel");
const manageProjects = document.querySelector("#manage-projects");
const projectsDialog = document.querySelector("#projects-dialog");
const projectsError = document.querySelector("#projects-error");
const projectsList = document.querySelector("#projects-list");
const projectsActions = document.querySelector("#projects-actions");
const projectsRetry = document.querySelector("#projects-retry");
const projectsClose = document.querySelector("#projects-close");
const exportData = document.querySelector("#export-data");
const importMerge = document.querySelector("#import-merge");
const importReplace = document.querySelector("#import-replace");
const projectEditor = document.querySelector("#project-editor");
const editProjectName = document.querySelector("#edit-project-name");
const editProjectKey = document.querySelector("#edit-project-key");
const editProjectNotes = document.querySelector("#edit-project-notes");
const editProjectIcon = document.querySelector("#edit-project-icon");
const editThemeMode = document.querySelector("#edit-theme-mode");
const editThemeCount = document.querySelector("#edit-theme-count");
const editThemeIntensity = document.querySelector("#edit-theme-intensity");
const editThemeGrain = document.querySelector("#edit-theme-grain");
const themeColors = [1, 2, 3].map(index => document.querySelector(`#theme-color-${index}`));
const themeColorLabels = [1, 2, 3].map(index => document.querySelector(`#theme-color-label-${index}`));
const projectEditCancel = document.querySelector("#project-edit-cancel");
const taskForm = document.querySelector("#task-form");
const taskCreate = document.querySelector("#task-create");
const viewLayout = document.querySelector("#view-layout");
const appAppearance = document.querySelector("#app-appearance");
const cardDensity = document.querySelector("#card-density");
const cardProperties = Object.fromEntries(["id", "priority", "due", "labels", "module"]
  .map(name => [name, document.querySelector(`#card-${name}`)]));
const filterKind = document.querySelector("#filter-kind");
const filterPriority = document.querySelector("#filter-priority");
const filterLabel = document.querySelector("#filter-label");
const filterModule = document.querySelector("#filter-module");
const clearFilters = document.querySelector("#clear-filters");
const doneWindow = document.querySelector("#done-window");
const showBacklog = document.querySelector("#show-backlog");
const filterSummary = document.querySelector("#filter-summary");
const searchOpen = document.querySelector("#search-open");
const searchDialog = document.querySelector("#search-dialog");
const searchQuery = document.querySelector("#search-query");
const searchStatus = document.querySelector("#search-status");
const searchResults = document.querySelector("#search-results");
const searchClose = document.querySelector("#search-close");
const details = document.querySelector("#task-details");
const detailsForm = document.querySelector("#details-form");
const detailsHeading = document.querySelector("#details-heading");
const detailsError = document.querySelector("#details-error");
const detailsTitle = document.querySelector("#details-title");
const detailsNotes = document.querySelector("#details-notes");
const detailsNotesPreview = document.querySelector("#details-notes-preview");
const notesEdit = document.querySelector("#notes-edit");
const notesPreview = document.querySelector("#notes-preview");
const detailsKind = document.querySelector("#details-kind");
const detailsPriority = document.querySelector("#details-priority");
const detailsDue = document.querySelector("#details-due");
const detailsModule = document.querySelector("#details-module");
const detailsLabels = document.querySelector("#details-labels");
const detailsCancel = document.querySelector("#details-cancel");
const detailsSave = document.querySelector("#details-save");
const detailsArchive = document.querySelector("#details-archive");
const detailsHistory = document.querySelector("#details-history");
const detailsTab = document.querySelector("#details-tab");
const historyTab = document.querySelector("#history-tab");
const detailsExpand = document.querySelector("#details-expand");
const detailsClose = document.querySelector("#details-close");
const detailsMeta = document.querySelector("#details-meta");
const historyContent = document.querySelector("#history-content");
const archiveOpen = document.querySelector("#archive-open");
const archiveDialog = document.querySelector("#archive-dialog");
const archiveHeading = document.querySelector("#archive-heading");
const archiveError = document.querySelector("#archive-error");
const archiveList = document.querySelector("#archive-list");
const archiveRefresh = document.querySelector("#archive-refresh");
const archiveClose = document.querySelector("#archive-close");
const categoriesOpen = document.querySelector("#categories-open");
const modulesOpen = document.querySelector("#modules-open");
const labelsOpen = document.querySelector("#labels-open");
const categoryPage = document.querySelector("#category-page");
const categoryPageControls = document.querySelector("#category-page-controls");
const categoryAdd = document.querySelector("#category-add");
const categoriesDialog = document.querySelector("#categories-dialog");
const categoriesHeading = document.querySelector("#categories-heading");
const categoriesError = document.querySelector("#categories-error");
const categoriesList = document.querySelector("#categories-list");
const categoriesActions = document.querySelector("#categories-actions");
const categoriesRetry = document.querySelector("#categories-retry");
const categoriesClose = document.querySelector("#categories-close");
const categoryEditor = document.querySelector("#category-editor");
const categoryEditorHeading = document.querySelector("#category-editor-heading");
const categoryName = document.querySelector("#category-name");
const categoryColor = document.querySelector("#category-color");
const categoryColorLabel = document.querySelector("#category-color-label");
const categoryDescription = document.querySelector("#category-description");
const categoryDescriptionLabel = document.querySelector("#category-description-label");
const categoryCancel = document.querySelector("#category-cancel");
const detailsControls = [detailsTitle, detailsNotes, notesEdit, notesPreview, detailsKind, detailsPriority, detailsDue, detailsModule, detailsLabels, detailsSave, detailsCancel, detailsArchive, detailsTab, historyTab, detailsExpand, detailsClose];
const labelColors = ["indigo", "blue", "teal", "green", "yellow", "orange", "red", "pink", "purple", "gray"];
const LAST_POSITION = 0xffffffff;
let selectedProject = null;
let selectedPage = "board";
let currentProject = null;
let projectDraft = null;
let projectKeyRequest = 0;
let suggestedProjectKey = "";
let seenVersion = null;
let editing = false;
let busy = false;
let drag = null;
let resizingSidebar = null;
let sidebarWidth = 220;
let openMenu = null;
let detailsTask = null;
let detailsLabelControls = [];
let currentLabels = [];
let currentModules = [];
let currentTasks = [];
let currentPins = [];
let categoryProject = null;
let categoryDraft = null;
let archiveProject = null;
let searchRequest = 0;
let searchTimer = null;
let filterProject = null;
let pendingViewUpdate = false;
let pendingViewSave = false;
let settingsError = null;
const disabledBeforeEditing = new WeakMap();
const historyRequests = new WeakMap();

try {
  loadDisplayPreferences();
  const layout = window.localStorage.getItem("openboard.layout");
  const backlog = window.localStorage.getItem("openboard.backlog");
  const done = window.localStorage.getItem("openboard.doneWindow");
  const sidebarVisible = window.localStorage.getItem("openboard.sidebarVisible");
  const width = window.localStorage.getItem("openboard.sidebarWidth");
  const pinsExpanded = window.localStorage.getItem("openboard.pinsExpanded");
  if (layout && !["board", "list"].includes(layout)) throw new Error("Invalid layout setting.");
  if (backlog && !["true", "false"].includes(backlog)) throw new Error("Invalid backlog setting.");
  if (done && !["all", "7", "30"].includes(done)) throw new Error("Invalid done-items setting.");
  for (const value of [sidebarVisible, pinsExpanded]) {
    if (value !== null && !["true", "false"].includes(value)) throw new Error("Invalid sidebar setting.");
  }
  if (width !== null && (!/^\d+$/.test(width) || Number(width) < 210 || Number(width) > 320)) {
    throw new Error("Invalid sidebar width.");
  }
  if (layout) viewLayout.value = layout;
  if (backlog) showBacklog.checked = backlog === "true";
  if (done) doneWindow.value = done;
  if (width !== null) setSidebarWidth(Number(width));
  if (sidebarVisible === "false") showSidebar(false);
  if (pinsExpanded === "false") setSectionExpanded(pinsToggle, pinList, false);
} catch (reason) {
  settingsError = `Could not load view settings: ${reason}`;
}

function loadDisplayPreferences() {
  const raw = window.localStorage.getItem("openboard.display");
  if (raw === null) return;
  const saved = JSON.parse(raw);
  if (!saved || Array.isArray(saved) || !["auto", "light", "dark"].includes(saved.appearance) ||
      !["comfortable", "compact"].includes(saved.density) ||
      Object.keys(cardProperties).some(name => typeof saved[name] !== "boolean")) {
    throw new Error("Invalid display preferences.");
  }
  appAppearance.value = saved.appearance;
  cardDensity.value = saved.density;
  for (const [name, control] of Object.entries(cardProperties)) control.checked = saved[name];
}

function applyDisplayPreferences() {
  document.body.style.colorScheme = appAppearance.value === "auto" ? "" : appAppearance.value;
  tasks.dataset.density = cardDensity.value;
}

function saveDisplayPreferences() {
  window.localStorage.setItem("openboard.display", JSON.stringify({
    appearance: appAppearance.value,
    density: cardDensity.value,
    ...Object.fromEntries(Object.entries(cardProperties).map(([name, control]) => [name, control.checked]))
  }));
}

function showSidebar(visible) {
  sidebar.hidden = !visible;
  sidebarToggle.setAttribute("aria-label", visible ? "Hide sidebar" : "Show sidebar");
  sidebarToggle.setAttribute("aria-expanded", String(visible));
}

function setSidebarWidth(width) {
  sidebarWidth = Math.max(210, Math.min(320, Math.round(width)));
  sidebar.style.width = `${sidebarWidth}px`;
  sidebarResize.setAttribute("aria-valuenow", String(sidebarWidth));
}

function setSectionExpanded(toggle, content, expanded) {
  toggle.setAttribute("aria-expanded", String(expanded));
  content.hidden = !expanded;
}

function toggleSidebar() {
  if (busy || editing || drag || resizingSidebar) return;
  run(async () => {
    const visible = sidebar.hidden;
    window.localStorage.setItem("openboard.sidebarVisible", String(visible));
    showSidebar(visible);
    sidebarToggle.focus();
  });
}

sidebarToggle.addEventListener("click", toggleSidebar);
for (const [toggle, content, key] of [
  [pinsToggle, pinList, "openboard.pinsExpanded"]
]) {
  toggle.addEventListener("click", () => {
    if (busy || editing || drag || resizingSidebar) return;
    run(async () => {
      const expanded = toggle.getAttribute("aria-expanded") !== "true";
      window.localStorage.setItem(key, String(expanded));
      setSectionExpanded(toggle, content, expanded);
    });
  });
}

function finishSidebarResize(save) {
  const previous = resizingSidebar;
  if (!previous) return;
  resizingSidebar = null;
  if (sidebarResize.hasPointerCapture(previous.pointerId)) sidebarResize.releasePointerCapture(previous.pointerId);
  if (!save) {
    setSidebarWidth(previous.width);
  } else if (sidebarWidth !== previous.width) {
    run(async () => {
      try {
        window.localStorage.setItem("openboard.sidebarWidth", String(sidebarWidth));
      } catch (reason) {
        setSidebarWidth(previous.width);
        throw new Error(`Could not save sidebar width: ${reason}`);
      }
    });
  }
}

sidebarResize.addEventListener("pointerdown", event => {
  if (event.button !== 0 || busy || editing || drag || resizingSidebar) return;
  event.preventDefault();
  resizingSidebar = { pointerId: event.pointerId, x: event.clientX, width: sidebarWidth };
  sidebarResize.setPointerCapture(event.pointerId);
});
sidebarResize.addEventListener("pointermove", event => {
  if (resizingSidebar?.pointerId === event.pointerId) {
    setSidebarWidth(resizingSidebar.width + event.clientX - resizingSidebar.x);
  }
});
sidebarResize.addEventListener("pointerup", event => {
  if (resizingSidebar?.pointerId === event.pointerId) finishSidebarResize(true);
});
sidebarResize.addEventListener("pointercancel", event => {
  if (resizingSidebar?.pointerId === event.pointerId) finishSidebarResize(false);
});
sidebarResize.addEventListener("lostpointercapture", event => {
  if (resizingSidebar?.pointerId === event.pointerId) finishSidebarResize(false);
});
sidebarResize.addEventListener("keydown", event => {
  if (busy || editing || drag || resizingSidebar) return;
  const width = event.key === "ArrowLeft" ? sidebarWidth - 10 : event.key === "ArrowRight" ? sidebarWidth + 10
    : event.key === "Home" ? 210 : event.key === "End" ? 320 : null;
  if (width === null) return;
  event.preventDefault();
  run(async () => {
    const next = Math.max(210, Math.min(320, width));
    window.localStorage.setItem("openboard.sidebarWidth", String(next));
    setSidebarWidth(next);
  });
});

function closeMenu(restoreFocus = false) {
  if (!openMenu) return;
  const { trigger, panel } = openMenu;
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  openMenu = null;
  if (restoreFocus) trigger.focus();
}

function toggleMenu(container, trigger, panel) {
  if (busy || editing || drag) return;
  if (openMenu?.trigger === trigger) {
    closeMenu();
    return;
  }
  closeMenu();
  for (const menu of toolbarMenus) menu.open = false;
  panel.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
  const anchor = trigger.getBoundingClientRect();
  const bounds = panel.getBoundingClientRect();
  panel.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - bounds.width - 8))}px`;
  panel.style.top = `${Math.max(8, anchor.bottom + bounds.height + 8 <= window.innerHeight
    ? anchor.bottom + 4 : anchor.top - bounds.height - 4)}px`;
  openMenu = { container, trigger, panel };
}

for (const menu of toolbarMenus) {
  menu.addEventListener("toggle", () => {
    if (!menu.open) return;
    closeMenu();
    for (const other of toolbarMenus) if (other !== menu) other.open = false;
  });
}

function finishDrag(cancelled = false) {
  const previous = drag;
  drag = null;
  if (!previous) return;
  if (cancelled) previous.cancelClick();
  previous.preview?.remove();
  if (previous.handle.hasPointerCapture(previous.pointerId)) {
    previous.handle.releasePointerCapture(previous.pointerId);
  }
  Promise.resolve().then(() => {
    if (pendingViewUpdate && !busy && !editing && !drag) run(updateView);
  });
}

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
      event.key.toLowerCase() === "k" && !busy && !editing && !drag && !resizingSidebar) {
    event.preventDefault();
    openSearch();
  } else if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
      event.key.toLowerCase() === "s" && !busy && !editing && !drag && !resizingSidebar &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) &&
      !document.activeElement?.isContentEditable) {
    event.preventDefault();
    toggleSidebar();
  } else if (event.key === "Escape" && resizingSidebar) {
    event.preventDefault();
    finishSidebarResize(false);
  } else if (event.key === "Escape" && searchDialog.open) {
    event.preventDefault();
    if (!busy) closeSearch();
  } else if (event.key === "Escape" && drag) {
    event.preventDefault();
    finishDrag(true);
  } else if (event.key === "Escape" && openMenu) {
    event.preventDefault();
    closeMenu(true);
  } else if (event.key === "Escape" && toolbarMenus.some(menu => menu.open)) {
    event.preventDefault();
    for (const menu of toolbarMenus.filter(menu => menu.open)) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  } else if (event.key === "Escape" && detailsTask) {
    event.preventDefault();
    if (!busy) run(closeTaskDetails);
  } else if (event.key === "Escape" && categoryProject) {
    event.preventDefault();
    if (!busy) {
      if (categoryDraft) closeCategoryEditor();
      else run(closeCategories);
    }
  } else if (event.key === "Escape" && projectsDialog.open) {
    event.preventDefault();
    if (!busy) {
      if (projectDraft) closeProjectEditor();
      else run(closeProjects);
    }
  } else if (event.key === "Escape" && archiveProject) {
    event.preventDefault();
    if (!busy) run(closeArchive);
  }
});

for (const name of ["pointerdown", "focusin"]) {
  document.addEventListener(name, event => {
    if (openMenu && !openMenu.container.contains(event.target)) closeMenu();
    for (const menu of toolbarMenus) if (!menu.contains(event.target)) menu.open = false;
  });
}

document.addEventListener("scroll", event => {
  if (openMenu && !openMenu.panel.contains(event.target)) closeMenu();
}, true);
window.addEventListener("resize", () => closeMenu());

function showError(message) {
  error.textContent = String(message);
  error.hidden = false;
}

function setEditing(value) {
  editing = value;
  for (const menu of toolbarMenus) {
    if (value) menu.open = false;
    menu.inert = value;
  }
  for (const element of document.querySelectorAll("nav button, #pin-list button, #sidebar-toggle, #new-project-open, #pins-toggle, #home-open, #manage-projects, #search-open, #project-form input, #project-form button, #task-form input, #task-form button, #archive-open, #categories-open, #home button, #overview button, #view-controls select, #view-controls input, #view-controls button, #tasks button, #tasks select")) {
    if (value) {
      if (detailsTask && element.classList.contains("task-title")) continue;
      disabledBeforeEditing.set(element, element.disabled);
      element.disabled = true;
    } else if (disabledBeforeEditing.has(element)) {
      element.disabled = disabledBeforeEditing.get(element);
      disabledBeforeEditing.delete(element);
    }
  }
}

function isPinned(kind, itemId) {
  return currentPins.some(pin => pin.kind === kind && pin.item_id === itemId);
}

function renderPins(project, pins, allTasks, modules) {
  const visible = pins.filter(pin => pin.kind === "task" ? allTasks.some(task => task.id === pin.item_id)
    : pin.kind === "module" && modules.some(module => module.id === pin.item_id));
  pinList.replaceChildren();
  pinned.hidden = !visible.length;
  visible.forEach((pin, index) => {
    const item = (pin.kind === "task" ? allTasks : modules).find(item => item.id === pin.item_id);
    const row = document.createElement("div");
    row.className = "pin-row";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "pin-open";
    open.dataset.pinId = pin.id;
    if (pin.kind === "task") open.dataset.taskId = item.id;
    open.textContent = pin.kind === "task" ? `${project.key}-${item.number} · ${item.title}` : item.name;
    open.setAttribute("aria-label", `Open pinned ${pin.kind} ${pin.kind === "task" ? item.title : item.name}`);
    open.addEventListener("click", () => run(async () => {
      if (pin.kind === "module") {
        for (const control of [filterKind, filterPriority, filterLabel, filterModule]) control.value = "";
        filterModule.value = item.id;
        selectedPage = "board";
        await refresh();
        if (!currentProject || currentProject.id !== project.id || !currentModules.some(module => module.id === item.id)) {
          throw new Error("Pinned module is no longer available.");
        }
      } else {
        await refresh();
        if (!currentProject || currentProject.id !== project.id) throw new Error("Project is no longer available.");
        const task = currentTasks.find(task => task.id === item.id);
        if (!task) throw new Error("Work item is no longer available.");
        showTaskDetails(currentProject, task);
      }
    }));
    row.append(open);
    for (const [label, text, target] of [
      ["Move up", "↑", visible[index - 1]],
      ["Move down", "↓", visible[index + 1]]
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.disabled = !target;
      button.dataset.pinId = pin.id;
      button.dataset.action = label;
      button.setAttribute("aria-label", `${label} pinned ${pin.kind} ${pin.kind === "task" ? item.title : item.name}`);
      button.addEventListener("click", () => run(async () => {
        await invoke("move_pin", { id: pin.id, index: pins.findIndex(other => other.id === target.id) });
        await refresh();
        const buttons = [...document.querySelectorAll("#pin-list button")].filter(button => button.dataset.pinId === pin.id);
        (buttons.find(button => button.dataset.action === label && !button.disabled) ||
          buttons.find(button => button.className === "pin-open"))?.focus();
      }));
      row.append(button);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Unpin ${pin.kind} ${pin.kind === "task" ? item.title : item.name}`);
    remove.addEventListener("click", () => run(async () => {
      await invoke("unpin_item", { kind: pin.kind, itemId: pin.item_id });
      await refresh();
    }));
    row.append(remove);
    pinList.append(row);
  });
}

function dateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dashboardTasks(items, now = new Date()) {
  const today = dateString(now);
  const horizon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  const limit = dateString(horizon);
  const open = items.filter(task => task.status !== "done");
  const due = open.filter(task => task.due_date && task.due_date <= limit)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  return {
    open,
    overdue: due.filter(task => task.due_date < today),
    dueThisWeek: due.filter(task => task.due_date >= today),
    dueSoon: due,
    doing: open.filter(task => task.status === "doing"),
    done: items.filter(task => task.status === "done")
      .sort((a, b) => (b.completed_at || 0) - (a.completed_at || 0))
  };
}

function dashboardCard(title) {
  const card = document.createElement("section");
  card.className = "dashboard-card";
  const heading = document.createElement("h3");
  heading.textContent = title;
  card.append(heading);
  return card;
}

function completionProgress(done, total, label) {
  const progress = document.createElement("progress");
  progress.max = total || 1;
  progress.value = done;
  progress.setAttribute("aria-label", `${label}: ${done} of ${total} work items done`);
  return progress;
}

function dashboardList(title, items, empty, max, projectsById) {
  const card = dashboardCard(title);
  if (!items.length) {
    const text = document.createElement("p");
    text.textContent = empty;
    card.append(text);
  }
  for (const task of items.slice(0, max)) {
    const project = projectsById.get(task.project_id);
    if (!project) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dashboard-task";
    button.dataset.taskId = task.id;
    button.setAttribute("aria-label", `${project.key}-${task.number} · ${task.title}${task.due_date ? ` · ${task.due_date}` : ""}`);
    const id = document.createElement("span");
    id.className = "dashboard-task-id";
    id.textContent = `${project.key}-${task.number}`;
    const name = document.createElement("span");
    name.className = "dashboard-task-title";
    name.textContent = task.title;
    button.append(id, name);
    if (task.due_date) {
      const due = document.createElement("time");
      due.dateTime = due.textContent = task.due_date;
      button.append(due);
    }
    button.addEventListener("click", () => run(async () => {
      selectedProject = project.id;
      if (selectedPage === "home") selectedPage = "board";
      await refresh();
      if (!currentProject || currentProject.id !== project.id) throw new Error("Project is no longer available.");
      const currentTask = currentTasks.find(item => item.id === task.id);
      if (!currentTask) throw new Error("Work item is no longer available.");
      showTaskDetails(currentProject, currentTask);
    }));
    card.append(button);
  }
  return card;
}

async function renderHome(allProjects) {
  const projectTasks = await Promise.all(allProjects.map(project => invoke("tasks", { projectId: project.id })));
  const allTasks = projectTasks.flat();
  const summary = dashboardTasks(allTasks);
  const byId = new Map(allProjects.map(project => [project.id, project]));
  const grid = document.createElement("div");
  grid.className = "dashboard-grid";
  grid.append(
    dashboardList("Overdue", summary.overdue, "Nothing overdue.", 8, byId),
    dashboardList("Due this week", summary.dueThisWeek, "Nothing due this week.", 8, byId),
    dashboardList("In progress", summary.doing, "Nothing in progress.", 10, byId)
  );
  const projectsCard = dashboardCard("Projects");
  if (!allProjects.length) {
    const empty = document.createElement("p");
    empty.textContent = "Create a project to start planning.";
    projectsCard.append(empty);
  }
  allProjects.forEach((project, index) => {
    const items = projectTasks[index];
    const done = items.filter(task => task.status === "done").length;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${project.name} (${project.key}) · ${items.length - done} open · ${done}/${items.length} done`;
    button.addEventListener("click", () => run(async () => {
      selectedProject = project.id;
      selectedPage = "overview";
      await refresh();
    }));
    projectsCard.append(button);
  });
  home.replaceChildren(grid, projectsCard);
}

function renderOverview(project, items, labels, modules) {
  const summary = dashboardTasks(items);
  const byId = new Map([[project.id, project]]);
  const description = document.createElement("p");
  description.textContent = project.notes || "No description yet.";
  const header = document.createElement("header");
  header.className = "overview-header";
  const name = document.createElement("h2");
  name.textContent = `${projectIconText(project)}${project.name}`;
  header.append(name, description);
  const stats = document.createElement("div");
  stats.className = "dashboard-grid dashboard-stats";
  for (const [title, value] of [["Open", summary.open.length], ["In progress", summary.doing.length],
    ["Overdue", summary.overdue.length], ["Done", summary.done.length]]) {
    const card = dashboardCard(title);
    card.dataset.stat = title.toLowerCase().replaceAll(" ", "-");
    const count = document.createElement("span");
    count.className = "dashboard-stat";
    count.textContent = String(value);
    card.append(count);
    stats.append(card);
  }
  const progress = dashboardCard("Progress");
  const percent = items.length ? Math.round(summary.done.length * 100 / items.length) : 0;
  const bar = document.createElement("div");
  bar.className = "status-progress";
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", `${summary.done.length} of ${items.length} work items done (${percent}%)`);
  const breakdown = document.createElement("div");
  breakdown.className = "status-legend";
  for (const [status, title] of [["done", "Done"], ["doing", "In progress"], ["todo", "To Do"], ["backlog", "Backlog"]]) {
    const count = items.filter(task => task.status === status).length;
    if (count) {
      const segment = document.createElement("span");
      segment.dataset.status = status;
      segment.style.flexGrow = String(count);
      segment.setAttribute("aria-hidden", "true");
      bar.append(segment);
    }
    const label = document.createElement("span");
    label.dataset.status = status;
    label.textContent = `${title}: ${count}`;
    breakdown.append(label);
  }
  const completion = document.createElement("strong");
  completion.textContent = `${percent}% done`;
  breakdown.append(completion);
  progress.append(bar, breakdown);
  const lists = document.createElement("div");
  lists.className = "dashboard-grid";
  lists.append(
    dashboardList("Due soon", summary.dueSoon, "Nothing due in the next 7 days.", 8, byId),
    dashboardList("Recently completed", summary.done, "Nothing finished yet.", 8, byId)
  );
  const categories = document.createElement("div");
  categories.className = "dashboard-grid";
  for (const [title, entries, filter, matches] of [
    ["Labels", labels, filterLabel, (task, id) => (task.label_ids || []).includes(id)],
    ["Modules", modules, filterModule, (task, id) => task.module_id === id]
  ]) {
    const card = dashboardCard(title);
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.textContent = `No ${title.toLowerCase()} yet.`;
      card.append(empty);
    }
    for (const entry of entries) {
      const related = items.filter(task => matches(task, entry.id));
      const done = related.filter(task => task.status === "done").length;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${entry.name} · ${done}/${related.length} done`;
      button.className = "dashboard-category";
      button.append(completionProgress(done, related.length, entry.name));
      button.addEventListener("click", () => run(async () => {
        for (const control of [filterKind, filterPriority, filterLabel, filterModule]) control.value = "";
        filter.value = entry.id;
        selectedPage = "board";
        await refresh();
      }));
      card.append(button);
    }
    categories.append(card);
  }
  overview.replaceChildren(header, stats, progress, lists, categories);
}

homeOpen.addEventListener("click", () => run(async () => {
  selectedProject = null;
  selectedPage = "home";
  await refresh();
}));
overviewOpen.addEventListener("click", () => run(async () => { selectedPage = "overview"; await refresh(); }));
boardOpen.addEventListener("click", () => run(async () => { selectedPage = "board"; await refresh(); }));
for (const [button, page] of [[modulesOpen, "modules"], [labelsOpen, "labels"]]) {
  button.addEventListener("click", () => {
    if (busy || editing || drag || !currentProject) return;
    run(async () => { selectedPage = page; await refresh(); });
  });
}
categoryAdd.addEventListener("click", () => openCategories(selectedPage === "labels" ? "label" : "module"));

function renderProjects(items) {
  projectsList.replaceChildren();
  for (const [title, list] of [["Active projects", items.filter(item => !item.archived)],
    ["Archived projects", items.filter(item => item.archived)]]) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.append(heading);
    if (!list.length) {
      const empty = document.createElement("p");
      empty.textContent = "None.";
      section.append(empty);
    }
    list.forEach((project, index) => {
      const row = document.createElement("div");
      row.className = "category-row";
      const name = document.createElement("strong");
      name.textContent = `${project.name} (${project.key})`;
      row.append(name);
      const addButton = (text, label, action, disabled = false) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.setAttribute("aria-label", `${label} ${project.name}`);
        button.dataset.projectId = project.id;
        button.dataset.action = label;
        button.disabled = disabled;
        button.addEventListener("click", action);
        row.append(button);
      };
      if (!project.archived) {
        addButton("↑", "Move up", () => changeProject("move_project", { id: project.id, index: index - 1 }, "Move up"), index === 0);
        addButton("↓", "Move down", () => changeProject("move_project", { id: project.id, index: index + 1 }, "Move down"), index === list.length - 1);
        addButton("Edit", "Edit", () => openProjectEditor(project));
        addButton("Export", "Export", () => exportProject(project));
      }
      addButton(project.archived ? "Restore" : "Archive", project.archived ? "Restore" : "Archive",
        () => changeProject("set_project_archived", { id: project.id, archived: !project.archived },
          project.archived ? "Archive" : "Restore"));
      section.append(row);
    });
    projectsList.append(section);
  }
}

async function loadProjects() {
  renderProjects(await invoke("all_projects"));
  projectsList.inert = false;
  projectsRetry.hidden = true;
}

function showTransferMessage(message, success = false) {
  projectsError.textContent = message;
  projectsError.className = success ? "transfer-success" : "";
  projectsError.hidden = false;
}

function exportProject(project) {
  if (busy) return;
  run(() => saveExport("export_project", { projectId: project.id }));
}

async function saveExport(command, args) {
  projectsError.hidden = true;
  transferActionsDisabled(true);
  try {
    const path = await invoke(command, args);
    showTransferMessage(path === null ? "Export cancelled." : `Exported ${path}.`, true);
  } catch (reason) {
    showTransferMessage(`Could not export data: ${reason}`);
  } finally {
    transferActionsDisabled(false);
  }
}

exportData.addEventListener("click", () => { if (!busy) run(() => saveExport("export_data")); });
importMerge.addEventListener("click", () => { if (!busy) run(() => importData("merge")); });
importReplace.addEventListener("click", () => { if (!busy) run(() => importData("replace")); });

async function importData(mode) {
  projectsError.hidden = true;
  transferActionsDisabled(true);
  let imported = false;
  try {
    const summary = await invoke("import_data", { mode });
    if (summary === null) {
      showTransferMessage("Import cancelled.", true);
      return;
    }
    imported = true;
    await loadProjects();
    await refresh();
    showTransferMessage(`Imported ${summary.projects} projects and ${summary.tasks} work items.`, true);
  } catch (reason) {
    showTransferMessage(imported ? `Imported, but could not refresh: ${reason}` : `Could not import data: ${reason}`);
    if (imported) projectsRetry.hidden = false;
  } finally {
    transferActionsDisabled(false);
    if (imported && !projectsRetry.hidden) projectsList.inert = true;
  }
}

function transferActionsDisabled(disabled) {
  exportData.disabled = importMerge.disabled = importReplace.disabled = projectsClose.disabled = disabled;
  projectsList.inert = disabled;
}

function openProjectEditor(project) {
  if (busy) return;
  projectDraft = project;
  projectsError.hidden = true;
  projectsList.hidden = projectsActions.hidden = true;
  projectEditor.hidden = false;
  editProjectName.value = project.name;
  editProjectKey.value = project.key;
  editProjectNotes.value = project.notes;
  editProjectIcon.value = project.icon || "";
  editThemeMode.value = project.theme_mode;
  editThemeCount.value = String(project.theme_colors.length);
  editThemeIntensity.value = String(project.theme_intensity);
  editThemeGrain.value = String(project.theme_grain);
  const fallback = projectThemeColor(project);
  themeColors.forEach((input, index) => { input.value = project.theme_colors[index] || fallback; });
  updateThemeControls();
  editProjectName.focus();
}

function closeProjectEditor() {
  projectDraft = null;
  applyProjectTheme(currentProject);
  projectEditor.hidden = true;
  projectsList.hidden = projectsActions.hidden = false;
  projectsError.hidden = true;
}

function updateThemeControls() {
  const count = Number(editThemeCount.value);
  themeColorLabels.forEach((label, index) => { label.hidden = index >= count; });
  if (projectDraft && currentProject?.id === projectDraft.id) {
    applyProjectTheme({ ...projectDraft, ...editedTheme() });
  }
}

function editedTheme() {
  return {
    theme_mode: editThemeMode.value,
    theme_colors: themeColors.slice(0, Number(editThemeCount.value)).map(input => input.value),
    theme_intensity: Number(editThemeIntensity.value),
    theme_grain: Number(editThemeGrain.value)
  };
}

for (const input of [editThemeMode, editThemeCount, editThemeIntensity, editThemeGrain, ...themeColors]) {
  input.addEventListener("input", updateThemeControls);
  input.addEventListener("change", updateThemeControls);
}

function changeProject(command, args, focusAction) {
  if (busy) return;
  run(async () => {
    projectsError.hidden = true;
    projectsList.inert = projectsClose.disabled = true;
    let saved = false;
    try {
      await invoke(command, args);
      saved = true;
      await loadProjects();
      const buttons = [...document.querySelectorAll("#projects-list button")].filter(button => button.dataset.projectId === args.id);
      (buttons.find(button => button.dataset.action === focusAction && !button.disabled) ||
        buttons.find(button => button.dataset.action === "Edit") || buttons[0])?.focus();
    } catch (reason) {
      projectsError.textContent = saved ? `Saved, but could not refresh: ${reason}` : String(reason);
      projectsError.hidden = false;
      if (saved) projectsRetry.hidden = false;
    } finally {
      projectsList.inert = saved && !projectsRetry.hidden;
      projectsClose.disabled = false;
    }
  });
}

manageProjects.addEventListener("click", () => {
  if (busy || editing || drag) return;
  closeMenu();
  projectsError.hidden = true;
  projectsRetry.hidden = true;
  projectsList.inert = true;
  projectsList.replaceChildren();
  projectsDialog.showModal();
  setEditing(true);
  projectsClose.focus();
  run(async () => {
    try {
      await loadProjects();
    } catch (reason) {
      projectsError.textContent = `Could not load projects: ${reason}`;
      projectsError.hidden = false;
      projectsRetry.hidden = false;
    }
  });
});

async function closeProjects() {
  projectsDialog.close();
  setEditing(false);
  await refresh();
  (sidebar.hidden ? sidebarToggle : manageProjects).focus();
}

projectsClose.addEventListener("click", () => { if (!busy) run(closeProjects); });
projectsDialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) {
    if (projectDraft) closeProjectEditor();
    else run(closeProjects);
  }
});
projectEditCancel.addEventListener("click", closeProjectEditor);
projectsRetry.addEventListener("click", () => run(async () => {
  projectsError.hidden = true;
  projectsRetry.disabled = projectsClose.disabled = true;
  try {
    await loadProjects();
  } catch (reason) {
    projectsError.textContent = `Could not refresh: ${reason}`;
    projectsError.hidden = false;
  } finally {
    projectsRetry.disabled = projectsClose.disabled = false;
  }
}));

projectEditor.addEventListener("submit", event => {
  event.preventDefault();
  if (!projectDraft || busy) return;
  run(async () => {
    projectEditor.inert = true;
    projectsError.hidden = true;
    let saved = false;
    try {
      const updated = await invoke("update_project_details", {
        original: projectDraft,
        draft: { ...projectDraft, name: editProjectName.value, key: editProjectKey.value, notes: editProjectNotes.value, icon: editProjectIcon.value, ...editedTheme() }
      });
      saved = true;
      if (currentProject?.id === updated.id) currentProject = updated;
      closeProjectEditor();
      await loadProjects();
    } catch (reason) {
      projectsError.textContent = saved ? `Saved, but could not refresh: ${reason}` : String(reason);
      projectsError.hidden = false;
      if (saved) {
        projectsList.inert = true;
        projectsRetry.hidden = false;
      }
    } finally {
      projectEditor.inert = false;
    }
  });
});

async function refresh() {
  closeMenu();
  applyDisplayPreferences();
  const allProjects = await invoke("projects");
  if (selectedProject && !allProjects.some(project => project.id === selectedProject)) {
    selectedProject = null;
  }
  projects.replaceChildren();
  for (const project of allProjects) {
    const button = document.createElement("button");
    button.type = "button";
    const name = `${project.name} (${project.key})`;
    button.setAttribute("aria-label", name);
    button.dataset.projectId = project.id;
    button.title = name;
    const icon = projectIconText(project).trim();
    button.className = icon ? "has-icon" : "";
    const glyph = document.createElement("span");
    glyph.className = "project-glyph";
    glyph.textContent = icon;
    glyph.setAttribute("aria-hidden", "true");
    button.append(glyph);
    button.setAttribute("aria-current", String(project.id === selectedProject));
    button.addEventListener("click", () => run(async () => {
      selectedProject = project.id;
      selectedPage = "board";
      await refresh();
      [...projects.children].find(item => item.dataset.projectId === selectedProject)?.focus();
    }));
    projects.append(button);
  }
  const project = allProjects.find(item => item.id === selectedProject);
  currentProject = project || null;
  sidebarProject.hidden = !project;
  sidebarProject.textContent = project ? `${projectIconText(project)}${project.name}` : "";
  const selectedButton = [...projects.children].find(button => button.getAttribute("aria-current") === "true");
  selectedButton?.scrollIntoView({ block: "nearest", inline: "nearest" });
  applyProjectTheme(currentProject);
  pinned.hidden = true;
  pinList.replaceChildren();
  const isHome = !project && selectedPage === "home";
  heading.textContent = project ? project.name : isHome ? "Home" : "Select a project";
  homeOpen.setAttribute("aria-current", String(isHome));
  home.hidden = !isHome;
  projectTabs.hidden = !project;
  overview.hidden = !project || selectedPage !== "overview";
  work.hidden = !project || selectedPage !== "board";
  const isCategoryPage = project && ["modules", "labels"].includes(selectedPage);
  categoryPage.hidden = categoryPageControls.hidden = !isCategoryPage;
  categoryPage.replaceChildren();
  viewControls.hidden = work.hidden;
  if (work.hidden) for (const menu of toolbarMenus) menu.open = false;
  overviewOpen.setAttribute("aria-current", String(selectedPage === "overview"));
  boardOpen.setAttribute("aria-current", String(selectedPage === "board"));
  modulesOpen.setAttribute("aria-current", String(selectedPage === "modules"));
  labelsOpen.setAttribute("aria-current", String(selectedPage === "labels"));
  layoutHeading.hidden = !project || selectedPage === "overview";
  tasks.replaceChildren();
  if (!project) {
    if (isHome) await renderHome(allProjects);
    return;
  }
  const [allLanes, allTasks, allLabels, allModules, pins] = await Promise.all([
    invoke("lanes", { projectId: project.id }),
    invoke("tasks", { projectId: project.id }),
    invoke("labels", { projectId: project.id }),
    invoke("modules", { projectId: project.id }),
    invoke("pins", { projectId: project.id })
  ]);
  currentLabels = allLabels;
  currentModules = allModules;
  currentTasks = allTasks;
  currentPins = pins;
  const sameProject = filterProject === project.id;
  if (!sameProject) filterKind.value = filterPriority.value = "";
  updateFilterOptions(filterLabel, allLabels, "All labels", sameProject ? filterLabel.value : "");
  updateFilterOptions(filterModule, allModules, "All modules", sameProject ? filterModule.value : "");
  filterProject = project.id;
  renderPins(project, pins, allTasks, allModules);
  if (isCategoryPage) {
    layoutHeading.textContent = selectedPage === "modules" ? "Modules" : "Labels";
    categoryAdd.textContent = selectedPage === "modules" ? "Add module" : "Add label";
    renderCategoryPage();
    return;
  }
  if (selectedPage === "overview") renderOverview(project, allTasks, allLabels, allModules);
  tasks.className = viewLayout.value === "list" ? "board list-view" : "board";
  layoutHeading.textContent = workHeading.textContent = viewLayout.value === "list" ? "List" : "Board";
  tasks.setAttribute("aria-label", layoutHeading.textContent);
  const cutoff = doneWindow.value === "all" ? null : Date.now() - Number(doneWindow.value) * 86400000;
  const visibleTasks = allTasks.filter(task => {
    const lane = allLanes.find(item => item.id === task.lane_id);
    if (!lane) return false;
    if (viewLayout.value === "board" && !showBacklog.checked && lane.status === "backlog") return false;
    if (filterKind.value && task.kind !== filterKind.value) return false;
    if (filterPriority.value && task.priority !== filterPriority.value) return false;
    if (filterLabel.value && !(task.label_ids || []).includes(filterLabel.value)) return false;
    if (filterModule.value && task.module_id !== filterModule.value) return false;
    return lane.status !== "done" || cutoff === null || task.completed_at == null || task.completed_at >= cutoff;
  });
  filterSummary.textContent = `Showing ${visibleTasks.length} of ${allTasks.length} work items.`;
  const boardLanes = allLanes.filter(lane => lane.status !== "backlog");
  for (const lane of allLanes) {
    if (viewLayout.value === "board" && !showBacklog.checked && lane.status === "backlog") continue;
    const column = document.createElement("section");
    column.className = "lane";
    column.dataset.laneId = lane.id;
    column.dataset.status = lane.status;
    const header = document.createElement("header");
    header.className = "lane-header";
    const title = document.createElement("h4");
    const laneTasks = visibleTasks.filter(task => task.lane_id === lane.id);
    const count = document.createElement("span");
    count.className = "lane-count";
    count.textContent = String(laneTasks.length);
    count.setAttribute("aria-label", `${laneTasks.length} work items`);
    title.append(document.createTextNode(`${lane.name}  `), count);
    const menu = document.createElement("div");
    menu.className = "lane-menu";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "lane-menu-trigger";
    trigger.dataset.laneId = lane.id;
    trigger.textContent = "⋯";
    trigger.setAttribute("aria-label", `Options for ${lane.name} lane`);
    trigger.setAttribute("aria-expanded", "false");
    const panel = document.createElement("div");
    panel.className = "lane-menu-panel";
    panel.hidden = true;
    trigger.addEventListener("click", () => toggleMenu(menu, trigger, panel));
    menu.append(trigger, panel);
    const addAction = (text, action, disabled = false) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.disabled = disabled;
      button.addEventListener("click", () => {
        if (button.disabled || busy || editing || drag) return;
        closeMenu();
        action();
      });
      panel.append(button);
      return button;
    };
    const restoreFocus = () => {
      [...document.querySelectorAll("#tasks .lane-menu-trigger")]
        .find(element => element.dataset.laneId === lane.id)?.focus();
    };
    addAction("Rename…", () => renameLane(header, title, menu, lane));
    if (lane.status !== "backlog") {
      const index = boardLanes.findIndex(item => item.id === lane.id);
      const target = boardLanes[index - 1] || boardLanes[index + 1] ||
        allLanes.find(item => item.status === "backlog");
      const label = document.createElement("span");
      label.className = "lane-menu-label";
      label.textContent = "Counts As";
      panel.append(label);
      const explanation = document.createElement("span");
      explanation.className = "lane-menu-help";
      explanation.textContent = "Changes the status of every work item in this lane.";
      panel.append(explanation);
      for (const [status, name] of [["todo", "To Do"], ["doing", "In Progress"], ["done", "Done"]]) {
        const button = addAction(name, () => {
          run(async () => {
            try {
              await invoke("set_lane_status", { laneId: lane.id, status });
              await refresh();
            } finally {
              restoreFocus();
            }
          });
        });
        button.setAttribute("aria-pressed", String(lane.status === status));
      }
      for (const [text, offset] of [["Move left", -1], ["Move right", 1]]) {
        addAction(text, () => run(async () => {
          try {
            await invoke("move_lane", { laneId: lane.id, index: index + offset });
            await refresh();
          } finally {
            restoreFocus();
          }
        }), index + offset < 0 || index + offset >= boardLanes.length);
      }
      if (target) addAction("Delete lane…", () => deleteLane(column, header, title, menu, lane, target));
    }
    header.append(title, menu);
    column.append(header);
    for (const task of laneTasks) {
      const row = document.createElement("article");
      row.className = "task";
      row.dataset.taskId = task.id;
      let dragged = false;
      row.addEventListener("click", event => {
        if (!dragged) return;
        event.preventDefault();
        event.stopPropagation();
        dragged = false;
      }, true);
      row.addEventListener("pointerdown", event => {
        const control = event.target.closest("button, select, input, textarea, a");
        if (event.button !== 0 || busy || editing || drag ||
            (control && !control.classList.contains("task-title"))) return;
        event.preventDefault();
        closeMenu();
        dragged = false;
        const bounds = row.getBoundingClientRect();
        const handle = control || row;
        drag = {
          row, handle, task, pointerId: event.pointerId, bounds,
          startX: event.clientX, startY: event.clientY, preview: null,
          cancelClick: () => { dragged = false; },
        };
        handle.setPointerCapture(event.pointerId);
      });
      row.addEventListener("pointermove", event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const x = event.clientX - drag.startX;
        const y = event.clientY - drag.startY;
        if (!drag.preview && Math.hypot(x, y) >= 4) {
          dragged = true;
          const preview = row.cloneNode(true);
          preview.className = viewLayout.value === "list" ? "task drag-preview list-preview" : "task drag-preview";
          preview.setAttribute("aria-hidden", "true");
          preview.setAttribute("inert", "");
          preview.style.width = `${drag.bounds.width}px`;
          preview.style.height = `${drag.bounds.height}px`;
          document.body.append(preview);
          drag.preview = preview;
        }
        if (drag.preview) {
          drag.preview.style.left = `${drag.bounds.left + x}px`;
          drag.preview.style.top = `${drag.bounds.top + y}px`;
        }
      });
      row.addEventListener("pointerup", event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const moved = drag.task;
        const target = drag.preview && document.elementFromPoint(event.clientX, event.clientY);
        const destination = target?.closest(".lane");
        const targetCard = target?.closest(".task");
        finishDrag();
        if (!destination || targetCard?.dataset.taskId === moved.id) return;
        const laneId = destination.dataset.laneId;
        const others = allTasks.filter(item => item.lane_id === laneId && item.id !== moved.id);
        let index = others.length;
        if (targetCard) {
          const position = others.findIndex(item => item.id === targetCard.dataset.taskId);
          if (position !== -1) index = position + (event.clientY >= targetCard.getBoundingClientRect().top + targetCard.offsetHeight / 2 ? 1 : 0);
        }
        run(async () => {
          await invoke("move_task", { taskId: moved.id, laneId, index });
          await refresh();
        });
      });
      for (const name of ["pointercancel", "lostpointercapture"]) {
        row.addEventListener(name, event => {
          if (drag?.pointerId === event.pointerId) finishDrag(true);
        });
      }
      const id = document.createElement("span");
      id.className = "task-id";
      id.hidden = !cardProperties.id.checked;
      id.textContent = `${project.key}-${task.number}`;
      const label = document.createElement("button");
      label.type = "button";
      label.className = "task-title";
      label.dataset.taskId = task.id;
      label.textContent = task.title;
      label.setAttribute("aria-label", `Open ${project.key}-${task.number}: ${task.title}`);
      label.addEventListener("click", () => openTaskDetails(project, task));
      const edit = document.createElement("button");
      edit.textContent = "Rename";
      edit.addEventListener("click", () => {
        closeMenu();
        editTask(row, project.id, task);
      });
      const open = document.createElement("button");
      open.type = "button";
      open.className = "task-details-button";
      open.dataset.taskId = task.id;
      open.textContent = "Details";
      open.setAttribute("aria-label", `Details for ${project.key}-${task.number}`);
      open.addEventListener("click", () => openTaskDetails(project, task));
      const actions = document.createElement("div");
      actions.className = "task-actions";
      actions.append(edit, open);
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "task-pin-button";
      pin.dataset.taskId = task.id;
      pin.textContent = isPinned("task", task.id) ? "Unpin" : "Pin";
      pin.setAttribute("aria-label", `${pin.textContent} ${project.key}-${task.number}`);
      pin.addEventListener("click", () => run(async () => {
        closeMenu();
        await invoke(isPinned("task", task.id) ? "unpin_item" : "pin_item", { kind: "task", itemId: task.id });
        await refresh();
        [...document.querySelectorAll("#tasks .task-menu-trigger")]
          .find(button => button.dataset.taskId === task.id)?.focus();
      }));
      actions.append(pin);
      const move = document.createElement("select");
      move.setAttribute("aria-label", `Move ${project.key}-${task.number} to lane`);
      for (const destination of allLanes) {
        const option = document.createElement("option");
        option.value = destination.id;
        option.textContent = destination.name;
        move.append(option);
      }
      move.value = task.lane_id;
      move.addEventListener("change", () => {
        if (busy || editing || drag) {
          move.value = task.lane_id;
          return;
        }
        const restoreFocus = document.activeElement === move;
        closeMenu();
        run(async () => {
          try {
            await invoke("move_task", { taskId: task.id, laneId: move.value, index: LAST_POSITION });
          } catch (reason) {
            move.value = task.lane_id;
            if (restoreFocus) taskTrigger.focus();
            throw reason;
          }
          await refresh();
          if (restoreFocus) {
            [...document.querySelectorAll("#tasks .task-menu-trigger")]
              .find(element => element.dataset.taskId === task.id)?.focus();
          }
        });
      });
      const taskMenu = document.createElement("div");
      taskMenu.className = "task-menu";
      const taskTrigger = document.createElement("button");
      taskTrigger.type = "button";
      taskTrigger.className = "task-menu-trigger";
      taskTrigger.dataset.taskId = task.id;
      taskTrigger.textContent = "⋯";
      taskTrigger.setAttribute("aria-label", `Options for ${project.key}-${task.number}`);
      taskTrigger.setAttribute("aria-expanded", "false");
      const taskPanel = document.createElement("div");
      taskPanel.className = "task-menu-panel";
      taskPanel.hidden = true;
      const moveLabel = document.createElement("label");
      moveLabel.textContent = "Move to lane";
      moveLabel.append(move);
      taskPanel.append(actions, moveLabel);
      taskTrigger.addEventListener("click", () => toggleMenu(taskMenu, taskTrigger, taskPanel));
      taskMenu.append(taskTrigger, taskPanel);
      row.append(id, label, taskMenu);
      const properties = document.createElement("div");
      properties.className = "task-properties";
      for (const label of allLabels.filter(item => cardProperties.labels.checked && (task.label_ids || []).includes(item.id))) {
        const chip = document.createElement("span");
        chip.className = `label-chip color-${labelColors.includes(label.color) ? label.color : "gray"}`;
        chip.textContent = label.name;
        chip.setAttribute("aria-label", `Label: ${label.name}`);
        properties.append(chip);
      }
      const module = allModules.find(item => item.id === task.module_id);
      if (module && cardProperties.module.checked) {
        const chip = document.createElement("span");
        chip.className = "module-chip";
        chip.textContent = module.name;
        chip.setAttribute("aria-label", `Module: ${module.name}`);
        properties.append(chip);
      }
      if (cardProperties.priority.checked && task.priority && task.priority !== "none") {
        const chip = document.createElement("span");
        chip.textContent = `Priority: ${task.priority}`;
        properties.append(chip);
      }
      if (cardProperties.due.checked && task.due_date) {
        const chip = document.createElement("span");
        chip.textContent = `Due: ${task.due_date}`;
        properties.append(chip);
      }
      if (properties.children.length) row.append(properties);
      column.append(row);
    }
    if (!laneTasks.length && viewLayout.value === "board") {
      const empty = document.createElement("div");
      empty.className = "lane-empty";
      empty.textContent = "Drop tasks here";
      column.append(empty);
    }
    const creation = document.createElement("div");
    const add = document.createElement("button");
    add.type = "button";
    add.className = "lane-add";
    add.dataset.laneId = lane.id;
    add.textContent = "+ New task";
    add.setAttribute("aria-label", `Add work item to ${lane.name}`);
    add.addEventListener("click", () => addLaneTask(creation, add, project.id, lane));
    creation.append(add);
    column.append(creation);
    tasks.append(column);
  }
  const creation = document.createElement("div");
  creation.className = "new-lane";
  const add = document.createElement("button");
  add.type = "button";
  add.textContent = "+ Add lane";
  add.addEventListener("click", () => addBoardLane(creation, add, project.id));
  creation.append(add);
  tasks.append(creation);
}

function updateFilterOptions(select, items, allLabel, selected) {
  const option = document.createElement("option");
  option.value = "";
  option.textContent = allLabel;
  select.replaceChildren(option);
  for (const item of items) {
    const choice = document.createElement("option");
    choice.value = item.id;
    choice.textContent = item.name;
    select.append(choice);
  }
  select.value = items.some(item => item.id === selected) ? selected : "";
}

function requestViewUpdate(save) {
  pendingViewUpdate = true;
  pendingViewSave ||= save;
  if (!busy && !editing && !drag) run(updateView);
}

async function updateView() {
  pendingViewUpdate = false;
  const save = pendingViewSave;
  pendingViewSave = false;
  await refresh();
  if (save) {
    try {
      window.localStorage.setItem("openboard.layout", viewLayout.value);
      window.localStorage.setItem("openboard.backlog", String(showBacklog.checked));
      window.localStorage.setItem("openboard.doneWindow", doneWindow.value);
      saveDisplayPreferences();
    } catch (reason) {
      throw new Error(`Could not save view settings: ${reason}`);
    }
  }
}

for (const control of [filterKind, filterPriority, filterLabel, filterModule]) {
  control.addEventListener("change", () => requestViewUpdate(false));
}
for (const control of [viewLayout, showBacklog, doneWindow, appAppearance, cardDensity, ...Object.values(cardProperties)]) {
  control.addEventListener("change", () => requestViewUpdate(true));
}
clearFilters.addEventListener("click", () => {
  for (const control of [filterKind, filterPriority, filterLabel, filterModule]) control.value = "";
  requestViewUpdate(false);
});

function openTaskDetails(project, task) {
  if (busy || (editing && !detailsTask) || drag) return;
  if (detailsTask?.id === task.id) {
    selectDetailsTab(false);
    detailsTitle.focus();
    return;
  }
  if (detailsTask && hasDetailChanges()) {
    detailsError.textContent = "Save or cancel your changes before selecting another work item.";
    detailsError.hidden = false;
    return;
  }
  showTaskDetails(project, task);
}

function appendInlineMarkdown(container, text) {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let position = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > position) container.append(document.createTextNode(text.slice(position, match.index)));
    const value = match[0];
    if (value.startsWith("`")) {
      const code = document.createElement("code");
      code.textContent = value.slice(1, -1);
      container.append(code);
    } else if (value.startsWith("**")) {
      const strong = document.createElement("strong");
      appendInlineMarkdown(strong, value.slice(2, -2));
      container.append(strong);
    } else if (value.startsWith("~~")) {
      const del = document.createElement("del");
      appendInlineMarkdown(del, value.slice(2, -2));
      container.append(del);
    } else if (value.startsWith("*")) {
      const em = document.createElement("em");
      appendInlineMarkdown(em, value.slice(1, -1));
      container.append(em);
    } else {
      const close = value.indexOf("](");
      const label = value.slice(1, close);
      const url = value.slice(close + 2, -1);
      if (/^(https?:\/\/|mailto:)/i.test(url)) {
        const link = document.createElement("a");
        link.href = url;
        link.textContent = label;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        container.append(link);
      } else {
        container.append(document.createTextNode(label));
      }
    }
    position = match.index + value.length;
  }
  if (position < text.length) container.append(document.createTextNode(text.slice(position)));
}

function renderMarkdown(container, markdown, { onChecklist, onCopy } = {}) {
  container.replaceChildren();
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let paragraph = [];
  let fence = null;
  let fenced = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const p = document.createElement("p");
    appendInlineMarkdown(p, paragraph.join(" "));
    container.append(p);
    paragraph = [];
  };

  const flushCode = () => {
    const block = document.createElement("div");
    block.className = "markdown-code";
    const header = document.createElement("div");
    header.className = "markdown-code-header";
    const language = document.createElement("span");
    language.textContent = fence.language || "Code";
    header.append(language);
    const text = fenced.join("\n");
    if (onCopy) {
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "Copy";
      copy.setAttribute("aria-label", "Copy code block");
      copy.addEventListener("click", () => onCopy(text, copy));
      header.append(copy);
    }
    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.textContent = text;
    pre.append(code);
    block.append(header, pre);
    container.append(block);
    fence = null;
    fenced = [];
  };

  for (const [lineIndex, line] of lines.entries()) {
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence !== null) {
      if (fenceMatch && fenceMatch[1][0] === fence.marker && fenceMatch[1].length >= fence.length && !fenceMatch[2].trim()) flushCode();
      else fenced.push(line);
      continue;
    }
    if (fenceMatch) {
      flushParagraph();
      fence = { marker: fenceMatch[1][0], length: fenceMatch[1].length, language: fenceMatch[2].trim() };
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      const h = document.createElement(`h${heading[1].length}`);
      appendInlineMarkdown(h, heading[2]);
      container.append(h);
      continue;
    }
    if (/^(\s*[-*_]){3,}\s*$/.test(line)) {
      flushParagraph();
      container.append(document.createElement("hr"));
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      const block = document.createElement("blockquote");
      appendInlineMarkdown(block, quote[1]);
      container.append(block);
      continue;
    }
    const checklist = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
    if (checklist) {
      flushParagraph();
      const label = document.createElement("label");
      label.className = "markdown-checklist";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = checklist[1].toLowerCase() === "x";
      input.disabled = !onChecklist;
      if (onChecklist) input.addEventListener("change", () => onChecklist(lineIndex, input.checked));
      const text = document.createElement("span");
      appendInlineMarkdown(text, checklist[2]);
      label.append(input, text);
      container.append(label);
      continue;
    }
    const list = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
    if (list) {
      flushParagraph();
      const ordered = line.match(/^\s*(\d+)[.)]/);
      const ul = document.createElement(ordered ? "ol" : "ul");
      if (ordered) ul.start = Number(ordered[1]);
      const li = document.createElement("li");
      appendInlineMarkdown(li, list[1]);
      ul.append(li);
      container.append(ul);
      continue;
    }
    if (!line.trim()) flushParagraph();
    else paragraph.push(line.trim());
  }
  flushParagraph();
  if (fence !== null) flushCode();
}

function renderNotesPreview() {
  const task = detailsTask;
  renderMarkdown(detailsNotesPreview, detailsNotes.value, {
    onChecklist: (lineIndex, checked) => {
      if (busy || !task || detailsTask !== task) return;
      const lines = detailsNotes.value.split("\n");
      lines[lineIndex] = lines[lineIndex].replace(/^(\s*[-*+]\s+\[)[ xX](\]\s+)/, `$1${checked ? "x" : " "}$2`);
      detailsNotes.value = lines.join("\n");
    },
    onCopy: async (text, button) => {
      if (busy || !task || detailsTask !== task) return;
      button.disabled = true;
      button.textContent = "Copy";
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
        await navigator.clipboard.writeText(text);
        button.textContent = "Copied";
      } catch (reason) {
        if (detailsTask === task) {
          detailsError.textContent = `Could not copy code: ${reason}`;
          detailsError.hidden = false;
        }
      } finally {
        button.disabled = false;
      }
    }
  });
}

function showNotesPreview(force = false) {
  if (!detailsTask) return;
  renderNotesPreview();
  const hasNotes = force === true || Boolean(detailsNotes.value.trim());
  detailsNotesPreview.hidden = !hasNotes;
  detailsNotes.hidden = hasNotes;
  notesEdit.setAttribute("aria-pressed", String(!hasNotes));
  notesPreview.setAttribute("aria-pressed", String(hasNotes));
}

function editNotes() {
  detailsNotesPreview.hidden = true;
  detailsNotes.hidden = false;
  notesEdit.setAttribute("aria-pressed", "true");
  notesPreview.setAttribute("aria-pressed", "false");
  detailsNotes.focus();
}

detailsNotes.addEventListener("focus", editNotes);
detailsNotes.addEventListener("input", renderNotesPreview);
notesEdit.addEventListener("click", () => { if (!busy && detailsTask) editNotes(); });
notesPreview.addEventListener("click", () => {
  if (busy || !detailsTask) return;
  showNotesPreview(true);
  detailsNotesPreview.focus();
});
detailsNotesPreview.addEventListener("click", event => {
  if (!busy && !event.target.closest("a, button, input, label")) editNotes();
});
detailsNotes.addEventListener("keydown", event => {
  if (!(event.ctrlKey || event.metaKey) || !["b", "i"].includes(event.key.toLowerCase())) return;
  event.preventDefault();
  const marker = event.key.toLowerCase() === "b" ? "**" : "*";
  const start = detailsNotes.selectionStart;
  const end = detailsNotes.selectionEnd;
  const selected = detailsNotes.value.slice(start, end);
  detailsNotes.setRangeText(`${marker}${selected || "text"}${marker}`, start, end, "select");
  detailsNotes.dispatchEvent(new Event("input"));
});

function showTaskDetails(project, task) {
  const alreadyOpen = details.open;
  closeMenu();
  detailsTask = task;
  detailsHeading.textContent = `${project.key}-${task.number}`;
  detailsTitle.value = task.title;
  detailsNotes.value = task.notes;
  detailsKind.value = task.kind;
  detailsPriority.value = task.priority;
  detailsDue.value = task.due_date || "";
  updateFilterOptions(detailsModule, currentModules, "None", task.module_id || "");
  if (task.module_id && !currentModules.some(module => module.id === task.module_id)) {
    const option = document.createElement("option");
    option.value = task.module_id;
    option.textContent = "Unavailable module (reopen to refresh)";
    detailsModule.append(option);
    detailsModule.value = task.module_id;
  }
  const legend = document.createElement("legend");
  legend.textContent = "Labels";
  detailsLabels.replaceChildren(legend);
  detailsLabelControls = [];
  const assigned = task.label_ids || [];
  const labels = [...currentLabels, ...assigned.filter(id => !currentLabels.some(label => label.id === id))
    .map(id => ({ id, name: "Unavailable label (reopen to refresh)" }))];
  for (const label of labels) {
    const text = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = label.id;
    input.checked = assigned.includes(label.id);
    text.append(input, document.createTextNode(label.name));
    detailsLabels.append(text);
    detailsLabelControls.push(input);
  }
  if (!labels.length) {
    const empty = document.createElement("span");
    empty.textContent = "No labels in this project.";
    detailsLabels.append(empty);
  }
  detailsError.hidden = true;
  historyRequests.delete(historyContent);
  historyContent.replaceChildren();
  selectDetailsTab(false);
  detailsMeta.hidden = task.created_at == null;
  detailsMeta.textContent = task.created_at == null ? "" : `Created ${new Date(task.created_at).toLocaleString()}`;
  showNotesPreview();
  if (!alreadyOpen) {
    delete details.dataset.expanded;
    details.setAttribute("aria-modal", "false");
    detailsExpand.setAttribute("aria-expanded", "false");
    detailsExpand.setAttribute("aria-label", "Expand work item editor");
    details.show();
    setEditing(true);
  }
  for (const button of document.querySelectorAll("#tasks .task-title")) {
    button.setAttribute("aria-current", String(button.dataset.taskId === task.id));
  }
  detailsTitle.focus();
}

function selectedDetailLabels() {
  return detailsLabelControls.filter(input => input.checked).map(input => input.value).sort();
}

function hasDetailChanges() {
  return detailsTitle.value !== detailsTask.title || detailsNotes.value !== detailsTask.notes ||
    detailsKind.value !== detailsTask.kind || detailsPriority.value !== detailsTask.priority ||
    (detailsDue.value || null) !== detailsTask.due_date ||
    (detailsModule.value || null) !== (detailsTask.module_id || null) ||
    JSON.stringify(selectedDetailLabels()) !== JSON.stringify([...(detailsTask.label_ids || [])].sort());
}

function selectDetailsTab(history) {
  detailsForm.hidden = history;
  detailsHistory.hidden = !history;
  detailsTab.setAttribute("aria-selected", String(!history));
  historyTab.setAttribute("aria-selected", String(history));
  detailsTab.tabIndex = history ? -1 : 0;
  historyTab.tabIndex = history ? 0 : -1;
  historyRequests.delete(historyContent);
  if (history && detailsTask) loadHistory(detailsTask.id, historyContent);
}

detailsTab.addEventListener("click", () => selectDetailsTab(false));
historyTab.addEventListener("click", () => selectDetailsTab(true));
for (const tab of [detailsTab, historyTab]) {
  tab.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const history = event.key === "End" || (event.key !== "Home" && tab === detailsTab);
    selectDetailsTab(history);
    (history ? historyTab : detailsTab).focus();
  });
}

detailsExpand.addEventListener("click", () => {
  if (busy || !detailsTask) return;
  const expanded = details.dataset.expanded === "true";
  details.close();
  if (expanded) {
    delete details.dataset.expanded;
    details.show();
  } else {
    details.dataset.expanded = "true";
    details.showModal();
  }
  details.setAttribute("aria-modal", String(!expanded));
  detailsExpand.setAttribute("aria-expanded", String(!expanded));
  detailsExpand.setAttribute("aria-label", expanded ? "Expand work item editor" : "Return to task inspector");
  detailsExpand.focus();
});

function openSearch() {
  if (busy || editing || drag) return;
  closeMenu();
  searchQuery.value = "";
  searchResults.replaceChildren();
  searchStatus.removeAttribute("role");
  searchStatus.setAttribute("role", "status");
  searchStatus.textContent = "Enter a search term.";
  searchDialog.showModal();
  setEditing(true);
  searchQuery.focus();
}

function closeSearch(restoreFocus = true) {
  clearTimeout(searchTimer);
  searchRequest++;
  searchDialog.close();
  setEditing(false);
  if (restoreFocus) (sidebar.hidden ? sidebarToggle : searchOpen).focus();
}

searchOpen.addEventListener("click", openSearch);
searchClose.addEventListener("click", () => { if (!busy) closeSearch(); });
searchDialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) closeSearch();
});
searchQuery.addEventListener("input", () => {
  clearTimeout(searchTimer);
  const request = ++searchRequest;
  const query = searchQuery.value.trim();
  searchResults.replaceChildren();
  searchStatus.setAttribute("role", "status");
  searchStatus.textContent = query ? "Searching…" : "Enter a search term.";
  if (!query) return;
  searchTimer = setTimeout(async () => {
    try {
      const [matchedProjects, matchedTasks, matchedModules, allProjects] = await invoke("search", { query });
      if (request !== searchRequest || !searchDialog.open) return;
      const byId = new Map(allProjects.map(project => [project.id, project]));
      let missingProject = false;
      for (const project of matchedProjects) addSearchResult(project, null);
      for (const task of matchedTasks) {
        const project = byId.get(task.project_id);
        if (project) addSearchResult(project, task);
        else missingProject = true;
      }
      for (const module of matchedModules) {
        const project = byId.get(module.project_id);
        if (project) addSearchResult(project, null, module);
        else missingProject = true;
      }
      addSearchCommands(query);
      if (missingProject) {
        searchStatus.setAttribute("role", "alert");
        searchStatus.textContent = "Some results are no longer available. Search again.";
      } else if (matchedProjects.length === 8 || matchedTasks.length === 20 || matchedModules.length === 8) {
        searchStatus.textContent = "Showing up to 8 projects, 20 work items and 8 modules. Refine your search for more.";
      } else {
        searchStatus.textContent = searchResults.children.length ? "Results" : "No results.";
      }
    } catch (reason) {
      if (request !== searchRequest || !searchDialog.open) return;
      searchStatus.setAttribute("role", "alert");
      searchStatus.textContent = `Could not search: ${reason}`;
    }
  }, 150);
});

searchQuery.addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === "ArrowDown") && searchResults.firstElementChild) {
    event.preventDefault();
    if (event.key === "Enter") searchResults.firstElementChild.click();
    else searchResults.firstElementChild.focus();
  }
});

function addSearchResult(project, task, module = null) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "search-result";
  const name = document.createElement("strong");
  name.textContent = task ? task.title : module ? module.name : project.name;
  const description = document.createElement("span");
  description.textContent = task ? `${project.key}-${task.number} · ${project.name}`
    : module ? `Module · ${project.name}` : `Project · ${project.key}`;
  button.append(name, description);
  addSearchNavigation(button);
  button.addEventListener("click", () => {
    if (busy) return;
    run(async () => {
      searchQuery.disabled = searchClose.disabled = searchResults.inert = true;
      try {
        selectedProject = project.id;
        selectedPage = "board";
        if (task || module) {
          for (const control of [filterKind, filterPriority, filterLabel, filterModule]) control.value = "";
        }
        await refresh();
        if (!currentProject || currentProject.id !== project.id) throw new Error("Project is no longer available.");
        let currentTask = null;
        if (task) {
          const currentTasks = await invoke("tasks", { projectId: project.id });
          currentTask = currentTasks.find(item => item.id === task.id);
          if (!currentTask) throw new Error("Work item is no longer available.");
        }
        if (module) {
          if (!currentModules.some(item => item.id === module.id)) throw new Error("Module is no longer available.");
          filterModule.value = module.id;
          await refresh();
          if (!currentProject || currentProject.id !== project.id || !currentModules.some(item => item.id === module.id)) {
            throw new Error("Module is no longer available.");
          }
        }
        closeSearch(false);
        if (currentTask) showTaskDetails(currentProject, currentTask);
        else (sidebar.hidden ? sidebarToggle : searchOpen).focus();
      } catch (reason) {
        searchStatus.setAttribute("role", "alert");
        searchStatus.textContent = `Could not open result: ${reason}`;
      } finally {
        searchQuery.disabled = searchClose.disabled = searchResults.inert = false;
      }
    });
  });
  searchResults.append(button);
}

function addSearchNavigation(button) {
  button.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = [...searchResults.children];
    const index = buttons.indexOf(button) + (event.key === "ArrowDown" ? 1 : -1);
    if (index < 0) searchQuery.focus();
    else buttons[index]?.focus();
  });
}

function addSearchCommands(query) {
  const commands = [
    ["Go to Home", "home", () => homeOpen.click()],
    ["Manage Projects", "archive restore reorder", () => manageProjects.click()],
    ["New Project", "create add project", openNewProject],
    [sidebar.hidden ? "Show Sidebar" : "Hide Sidebar", "toggle", toggleSidebar]
  ];
  if (currentProject) {
    commands.push(
      ["Go to Overview", "project", () => overviewOpen.click()],
      ["Go to Work Items", "board tasks", () => boardOpen.click()],
      ["Labels and Modules", "edit categories", () => categoriesOpen.click()],
      ["Go to Modules", "project", () => modulesOpen.click()],
      ["Go to Labels", "project", () => labelsOpen.click()],
      ["Archived Work Items", "restore tasks", () => archiveOpen.click()],
      ["New Work Item", "create add task", () => run(async () => {
        selectedPage = "board";
        await refresh();
        taskCreate.open = true;
        document.querySelector("#task-title").focus();
      })],
      ...["board", "list"].map(layout => [`Show Work Items as ${layout}`, "view layout", () => {
        selectedPage = "board";
        viewLayout.value = layout;
        requestViewUpdate(true);
      }])
    );
  }
  const words = query.toLowerCase().split(/\s+/);
  for (const [title, keywords, action] of commands) {
    const terms = `${title} ${keywords}`.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    if (!words.every(word => terms.some(term => term.startsWith(word)))) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-result";
    const name = document.createElement("strong");
    name.textContent = title;
    const description = document.createElement("span");
    description.textContent = "Command";
    button.append(name, description);
    addSearchNavigation(button);
    button.addEventListener("click", () => {
      if (busy) return;
      closeSearch(false);
      action();
    });
    searchResults.append(button);
  }
}

async function closeTaskDetails() {
  if (!detailsTask) return;
  const taskId = detailsTask.id;
  detailsTask = null;
  historyRequests.delete(historyContent);
  details.close();
  delete details.dataset.expanded;
  setEditing(false);
  await updateView();
  [...document.querySelectorAll("#tasks .task-title")]
    .concat([...document.querySelectorAll("#overview .dashboard-task, #pin-list .pin-open")])
    .find(button => button.dataset.taskId === taskId)?.focus();
}

detailsCancel.addEventListener("click", () => run(closeTaskDetails));
detailsClose.addEventListener("click", () => {
  if (!busy) run(closeTaskDetails);
});
details.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) run(closeTaskDetails);
});
detailsForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!detailsTask) return;
  run(async () => {
    detailsError.hidden = true;
    detailsControls.forEach(control => { control.disabled = true; });
    detailsNotesPreview.inert = true;
    try {
      await invoke("save_task_details", {
        original: detailsTask,
        draft: { ...detailsTask, title: detailsTitle.value, notes: detailsNotes.value,
          kind: detailsKind.value, priority: detailsPriority.value, due_date: detailsDue.value || null,
          module_id: detailsModule.value || null, label_ids: selectedDetailLabels() }
      });
    } catch (reason) {
      detailsError.textContent = String(reason);
      detailsError.hidden = false;
      return;
    } finally {
      detailsControls.forEach(control => { control.disabled = false; });
      detailsNotesPreview.inert = false;
    }
    await closeTaskDetails();
  });
});

async function loadHistory(taskId, container) {
  const request = {};
  historyRequests.set(container, request);
  container.removeAttribute("role");
  container.textContent = "Loading history…";
  try {
    const changes = await invoke("task_history", { taskId });
    if (historyRequests.get(container) !== request) return;
    if (!changes.length) {
      container.textContent = "No history yet.";
      return;
    }
    const list = document.createElement("ol");
    list.className = "history-list";
    for (const change of changes) {
      const item = document.createElement("li");
      const field = document.createElement("strong");
      field.textContent = change.field;
      const time = document.createElement("time");
      time.textContent = new Date(change.at).toLocaleString();
      item.append(field, time);
      if (change.old_value || change.new_value) {
        const values = document.createElement("div");
        values.className = "history-values";
        values.textContent = `${change.old_value || "None"} → ${change.new_value || "None"}`;
        item.append(values);
      }
      list.append(item);
    }
    container.replaceChildren(list);
  } catch (reason) {
    if (historyRequests.get(container) !== request) return;
    container.textContent = `Could not load history: ${reason}`;
    container.setAttribute("role", "alert");
  }
}

detailsArchive.addEventListener("click", () => {
  if (!detailsTask || busy) return;
  if (hasDetailChanges()) {
    detailsError.textContent = "Save or cancel your changes before archiving.";
    detailsError.hidden = false;
    return;
  }
  run(async () => {
    detailsError.hidden = true;
    detailsControls.forEach(control => { control.disabled = true; });
    detailsNotesPreview.inert = true;
    try {
      await invoke("archive_task", { taskId: detailsTask.id });
    } catch (reason) {
      detailsError.textContent = String(reason);
      detailsError.hidden = false;
      return;
    } finally {
      detailsControls.forEach(control => { control.disabled = false; });
      detailsNotesPreview.inert = false;
    }
    await closeTaskDetails();
  });
});

function renderCategoryPage() {
  const isModule = selectedPage === "modules";
  const kind = isModule ? "module" : "label";
  const items = isModule ? currentModules : currentLabels;
  categoryPage.setAttribute("aria-label", isModule ? "Modules" : "Labels");
  const summary = document.createElement("p");
  summary.className = "category-summary";
  summary.textContent = `${items.length} ${items.length === 1 ? kind : selectedPage}`;
  const list = document.createElement("div");
  list.className = isModule ? "dashboard-grid" : "label-list";
  for (const item of items) {
    const related = currentTasks.filter(task => isModule ? task.module_id === item.id : (task.label_ids || []).includes(item.id));
    const completed = related.filter(task => task.status === "done").length;
    const card = document.createElement("article");
    card.className = isModule ? "dashboard-card module-card" : "dashboard-card label-row";
    const header = document.createElement("div");
    header.className = "category-card-header";
    const name = document.createElement("button");
    name.type = "button";
    name.className = isModule ? "category-title" : `label-chip color-${labelColors.includes(item.color) ? item.color : "gray"}`;
    name.textContent = item.name;
    name.setAttribute("aria-label", `View work items in ${kind} ${item.name}`);
    name.addEventListener("click", () => run(async () => {
      selectedPage = "board";
      filterKind.value = filterPriority.value = filterLabel.value = filterModule.value = "";
      (isModule ? filterModule : filterLabel).value = item.id;
      await refresh();
      (sidebar.hidden ? sidebarToggle : boardOpen).focus();
    }));
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${kind} ${item.name}`);
    edit.addEventListener("click", () => openCategories(kind, item));
    header.append(name, edit);
    card.append(header);
    if (isModule && item.description) {
      const description = document.createElement("p");
      description.textContent = item.description;
      card.append(description);
    }
    const count = document.createElement("p");
    count.className = "category-summary";
    count.textContent = `${related.length} work item${related.length === 1 ? "" : "s"} · ${completed} done`;
    card.append(count);
    if (isModule) {
      const progress = completionProgress(completed, related.length, item.name);
      const pin = document.createElement("button");
      pin.type = "button";
      pin.textContent = isPinned("module", item.id) ? "Unpin" : "Pin";
      pin.setAttribute("aria-label", `${pin.textContent} module ${item.name}`);
      pin.addEventListener("click", () => run(async () => {
        await invoke(isPinned("module", item.id) ? "unpin_item" : "pin_item", { kind: "module", itemId: item.id });
        await refresh();
      }));
      card.append(progress, pin);
    }
    list.append(card);
  }
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "dashboard-card";
    const title = document.createElement("h3");
    title.textContent = `No ${selectedPage} yet`;
    const description = document.createElement("p");
    description.textContent = isModule ? "Group related work items into a module." : "Organize work items with colored labels.";
    empty.append(title, description);
    list.append(empty);
  }
  categoryPage.replaceChildren(summary, list);
}

function renderCategories() {
  categoriesList.replaceChildren();
  for (const [kind, title, items] of [["label", "Labels", currentLabels], ["module", "Modules", currentModules]]) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.append(heading);
    if (!items.length) {
      const empty = document.createElement("p");
      empty.textContent = `No ${title.toLowerCase()} yet.`;
      section.append(empty);
    }
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "category-row";
      const name = document.createElement("strong");
      name.textContent = item.name;
      if (kind === "label") {
        name.className = `label-chip color-${labelColors.includes(item.color) ? item.color : "gray"}`;
      }
      const related = currentTasks.filter(task => kind === "label"
        ? (task.label_ids || []).includes(item.id) : task.module_id === item.id);
      const count = document.createElement("span");
      count.textContent = `${related.filter(task => task.status === "done").length}/${related.length} done`;
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "Edit";
      edit.setAttribute("aria-label", `Edit ${kind} ${item.name}`);
      edit.addEventListener("click", () => openCategoryEditor(kind, item));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete…";
      remove.setAttribute("aria-label", `Delete ${kind} ${item.name}`);
      remove.addEventListener("click", () => {
        const warning = document.createElement("p");
        warning.textContent = `Delete ${item.name}? It will be removed from its work items; the work items stay.`;
        const confirm = document.createElement("button");
        confirm.type = "button";
        confirm.textContent = "Confirm delete";
        confirm.addEventListener("click", () => deleteCategory(kind, item));
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.textContent = "Cancel";
        cancel.addEventListener("click", renderCategories);
        row.replaceChildren(warning, confirm, cancel);
        cancel.focus();
      });
      row.append(name, count, edit, remove);
      if (kind === "module") {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.textContent = isPinned("module", item.id) ? "Unpin" : "Pin";
        pin.setAttribute("aria-label", `${pin.textContent} module ${item.name}`);
        pin.addEventListener("click", () => run(async () => {
          categoriesError.hidden = true;
          categoriesList.inert = categoriesClose.disabled = true;
          let saved = false;
          try {
            await invoke(isPinned("module", item.id) ? "unpin_item" : "pin_item", { kind: "module", itemId: item.id });
            saved = true;
            await loadCategories();
          } catch (reason) {
            categoriesError.textContent = saved ? `Saved, but could not refresh: ${reason}` : String(reason);
            categoriesError.hidden = false;
            if (saved) categoriesRetry.hidden = false;
          } finally {
            categoriesList.inert = saved && !categoriesRetry.hidden;
            categoriesClose.disabled = false;
          }
        }));
        row.append(pin);
      }
      section.append(row);
    }
    const add = document.createElement("button");
    add.type = "button";
    add.textContent = `+ New ${kind}`;
    add.addEventListener("click", () => openCategoryEditor(kind, null));
    section.append(add);
    categoriesList.append(section);
  }
}

function openCategoryEditor(kind, item) {
  if (busy) return;
  categoryDraft = { kind, item };
  categoriesError.hidden = true;
  categoriesList.hidden = categoriesActions.hidden = true;
  categoryEditor.hidden = false;
  categoryEditorHeading.textContent = `${item ? "Edit" : "New"} ${kind}`;
  categoryName.value = item?.name || "";
  const isLabel = kind === "label";
  categoryColor.hidden = categoryColorLabel.hidden = !isLabel;
  categoryDescription.hidden = categoryDescriptionLabel.hidden = isLabel;
  if (isLabel && item && !labelColors.includes(item.color)) {
    const option = document.createElement("option");
    option.value = item.color;
    option.textContent = item.color;
    categoryColor.append(option);
  }
  categoryColor.value = isLabel && item ? item.color : "blue";
  categoryDescription.value = isLabel ? "" : item?.description || "";
  categoryName.focus();
}

function closeCategoryEditor() {
  categoryDraft = null;
  categoryEditor.hidden = true;
  categoriesList.hidden = categoriesActions.hidden = false;
  categoriesError.hidden = true;
}

async function loadCategories() {
  const projectId = categoryProject.id;
  const [labels, modules, tasks, pins] = await Promise.all([
    invoke("labels", { projectId }),
    invoke("modules", { projectId }),
    invoke("tasks", { projectId }),
    invoke("pins", { projectId })
  ]);
  currentLabels = labels;
  currentModules = modules;
  currentTasks = tasks;
  currentPins = pins;
  renderCategories();
  categoriesList.inert = false;
  categoriesRetry.hidden = true;
}

function openCategories(kind = null, item = null) {
  if (busy || editing || drag || !currentProject) return;
  closeMenu();
  categoryProject = currentProject;
  categoriesHeading.textContent = `Labels and modules · ${categoryProject.name}`;
  categoriesError.hidden = true;
  categoriesRetry.hidden = true;
  categoriesList.inert = false;
  categoryEditor.hidden = true;
  categoriesList.hidden = categoriesActions.hidden = false;
  renderCategories();
  categoriesDialog.showModal();
  setEditing(true);
  if (kind) openCategoryEditor(kind, item);
  else categoriesClose.focus();
}

categoriesOpen.addEventListener("click", () => openCategories());

async function closeCategories() {
  categoryProject = null;
  categoriesDialog.close();
  setEditing(false);
  await updateView();
  (categoryPageControls.hidden ? sidebar.hidden ? sidebarToggle : boardOpen : categoriesOpen).focus();
}

categoriesClose.addEventListener("click", () => { if (!busy) run(closeCategories); });
categoriesDialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) {
    if (categoryDraft) closeCategoryEditor();
    else run(closeCategories);
  }
});
categoryCancel.addEventListener("click", closeCategoryEditor);
categoriesRetry.addEventListener("click", () => run(async () => {
  categoriesError.hidden = true;
  categoriesRetry.disabled = categoriesClose.disabled = true;
  try {
    await loadCategories();
  } catch (reason) {
    categoriesError.textContent = `Could not refresh: ${reason}`;
    categoriesError.hidden = false;
  } finally {
    categoriesRetry.disabled = categoriesClose.disabled = false;
  }
}));

categoryEditor.addEventListener("submit", event => {
  event.preventDefault();
  if (!categoryDraft) return;
  run(async () => {
    const { kind, item } = categoryDraft;
    categoryEditor.inert = true;
    categoriesError.hidden = true;
    let saved = false;
    try {
      const values = kind === "label" ? { color: categoryColor.value } : { description: categoryDescription.value };
      if (item) {
        await invoke(`update_${kind}`, { original: item, draft: { ...item, name: categoryName.value, ...values } });
      } else {
        await invoke(`create_${kind}`, { projectId: categoryProject.id, name: categoryName.value, ...values });
      }
      saved = true;
      closeCategoryEditor();
      await loadCategories();
    } catch (reason) {
      categoriesError.textContent = saved ? `Saved, but could not refresh: ${reason}` : String(reason);
      categoriesError.hidden = false;
      if (saved) {
        categoriesList.inert = true;
        categoriesRetry.hidden = false;
      }
    } finally {
      categoryEditor.inert = false;
    }
  });
});

function deleteCategory(kind, item) {
  if (busy) return;
  run(async () => {
    categoriesError.hidden = true;
    categoriesList.inert = categoriesClose.disabled = true;
    let deleted = false;
    try {
      await invoke(`delete_${kind}`, { id: item.id });
      deleted = true;
      await loadCategories();
    } catch (reason) {
      categoriesError.textContent = deleted ? `Deleted, but could not refresh: ${reason}` : String(reason);
      categoriesError.hidden = false;
      if (deleted) categoriesRetry.hidden = false;
    } finally {
      categoriesList.inert = deleted && !categoriesRetry.hidden;
      categoriesClose.disabled = false;
    }
  });
}

function renderArchive(project, archived) {
  archiveList.replaceChildren();
  if (!archived.length) {
    const empty = document.createElement("p");
    empty.textContent = "No archived work items.";
    archiveList.append(empty);
    return;
  }
  for (const task of archived) {
    const item = document.createElement("div");
    item.className = "archive-item";
    const row = document.createElement("div");
    row.className = "archive-item-heading";
    const name = document.createElement("strong");
    name.textContent = `${project.key}-${task.number}  ${task.title}`;
    const restore = document.createElement("button");
    restore.type = "button";
    restore.textContent = "Restore";
    restore.setAttribute("aria-label", `Restore ${project.key}-${task.number}`);
    restore.addEventListener("click", () => run(async () => {
      archiveError.hidden = true;
      archiveRefresh.disabled = archiveClose.disabled = archiveList.inert = true;
      let restored = false;
      try {
        await invoke("restore_task", { taskId: task.id });
        restored = true;
        const updated = await invoke("archived_tasks", { projectId: project.id });
        renderArchive(project, updated);
      } catch (reason) {
        archiveError.textContent = restored ? `Restored, but could not refresh the archive: ${reason}` : String(reason);
        archiveError.hidden = false;
      } finally {
        archiveRefresh.disabled = archiveClose.disabled = archiveList.inert = false;
      }
      if (restored) archiveClose.focus();
    }));
    row.append(name, restore);
    const history = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "History";
    const content = document.createElement("div");
    history.addEventListener("toggle", () => {
      if (history.open) loadHistory(task.id, content);
    });
    history.append(summary, content);
    item.append(row, history);
    archiveList.append(item);
  }
}

archiveOpen.addEventListener("click", () => {
  if (busy || editing || drag || !currentProject) return;
  closeMenu();
  run(async () => {
    const project = currentProject;
    const archived = await invoke("archived_tasks", { projectId: project.id });
    renderArchive(project, archived);
    archiveProject = project;
    archiveHeading.textContent = `Archived in ${project.name}`;
    archiveError.hidden = true;
    archiveDialog.showModal();
    setEditing(true);
    archiveClose.focus();
  });
});

async function closeArchive() {
  archiveProject = null;
  archiveDialog.close();
  setEditing(false);
  await refresh();
  archiveOpen.focus();
}

archiveClose.addEventListener("click", () => run(closeArchive));
archiveDialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (!busy) run(closeArchive);
});
archiveRefresh.addEventListener("click", () => run(async () => {
  archiveError.hidden = true;
  archiveRefresh.disabled = archiveClose.disabled = archiveList.inert = true;
  try {
    const archived = await invoke("archived_tasks", { projectId: archiveProject.id });
    renderArchive(archiveProject, archived);
  } catch (reason) {
    archiveError.textContent = String(reason);
    archiveError.hidden = false;
  } finally {
    archiveRefresh.disabled = archiveClose.disabled = archiveList.inert = false;
  }
}));

function renameLane(header, title, menu, lane) {
  if (busy || editing || drag) return;
  setEditing(true);
  const form = document.createElement("form");
  form.className = "lane-rename-form";
  const input = document.createElement("input");
  input.value = lane.name;
  input.required = true;
  input.setAttribute("aria-label", "Lane name");
  const save = document.createElement("button");
  save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const close = async () => {
    header.replaceChildren(title, menu);
    setEditing(false);
    await refresh();
    [...document.querySelectorAll("#tasks .lane-menu-trigger")]
      .find(button => button.dataset.laneId === lane.id)?.focus();
  };
  cancel.addEventListener("click", () => run(close));
  form.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      run(close);
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
      input.disabled = save.disabled = cancel.disabled = true;
      try {
        await invoke("rename_lane", { laneId: lane.id, name: input.value });
      } finally {
        input.disabled = save.disabled = cancel.disabled = false;
        input.focus();
      }
      await close();
    });
  });
  form.append(input, save, cancel);
  header.replaceChildren(form);
  input.focus();
}

function deleteLane(column, header, title, menu, lane, target) {
  if (busy || editing || drag) return;
  setEditing(true);
  const form = document.createElement("form");
  form.className = "lane-delete-form";
  const message = document.createElement("p");
  message.textContent = `Delete "${lane.name}"? Its tasks move to "${target.name}" and take that lane's status. This cannot be undone.`;
  const confirm = document.createElement("button");
  confirm.textContent = "Delete lane";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const close = async () => {
    header.replaceChildren(title, menu);
    setEditing(false);
    await refresh();
    [...document.querySelectorAll("#tasks .lane-menu-trigger")]
      .find(button => button.dataset.laneId === lane.id)?.focus();
  };
  cancel.addEventListener("click", () => run(close));
  form.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      run(close);
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
      confirm.disabled = cancel.disabled = true;
      try {
        await invoke("delete_lane", { laneId: lane.id, moveTasksTo: target.id });
      } finally {
        confirm.disabled = cancel.disabled = false;
        cancel.focus();
      }
      setEditing(false);
      column.remove();
      await refresh();
      [...document.querySelectorAll("#tasks .lane-menu-trigger")]
        .find(button => button.dataset.laneId === target.id)?.focus();
    });
  });
  form.append(message, confirm, cancel);
  header.replaceChildren(form);
  cancel.focus();
}

function addBoardLane(container, add, projectId) {
  if (busy || editing || drag) return;
  setEditing(true);
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.required = true;
  input.placeholder = "Lane name";
  input.setAttribute("aria-label", "Lane name");
  const save = document.createElement("button");
  save.textContent = "Add";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const close = async () => {
    setEditing(false);
    add.disabled = false;
    container.replaceChildren(add);
    add.focus();
    await refresh();
    document.querySelector(".new-lane button")?.focus();
  };
  cancel.addEventListener("click", () => run(close));
  form.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      run(close);
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
      input.disabled = save.disabled = cancel.disabled = true;
      try {
        await invoke("create_lane", { projectId, name: input.value });
      } finally {
        input.disabled = save.disabled = cancel.disabled = false;
        input.focus();
      }
      await close();
    });
  });
  form.append(input, save, cancel);
  container.replaceChildren(form);
  input.focus();
}

function addLaneTask(container, add, projectId, lane) {
  if (busy || editing || drag) return;
  setEditing(true);
  const form = document.createElement("form");
  form.className = "lane-create";
  const input = document.createElement("input");
  input.required = true;
  input.setAttribute("aria-label", `New work item in ${lane.name}`);
  const save = document.createElement("button");
  save.textContent = "Add";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const close = async () => {
    setEditing(false);
    add.disabled = false;
    container.replaceChildren(add);
    add.focus();
    await refresh();
    [...document.querySelectorAll("#tasks .lane-add")]
      .find(button => button.dataset.laneId === lane.id)?.focus();
  };
  cancel.addEventListener("click", () => run(close));
  form.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      run(close);
    }
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
      input.disabled = save.disabled = cancel.disabled = true;
      try {
        await invoke("create_task", { projectId, laneId: lane.id, title: input.value });
      } finally {
        input.disabled = save.disabled = cancel.disabled = false;
        input.focus();
      }
      await close();
    });
  });
  form.append(input, save, cancel);
  container.replaceChildren(form);
  input.focus();
}

function editTask(row, projectId, task) {
  if (busy || editing || drag) return;
  setEditing(true);
  const form = document.createElement("form");
  const input = document.createElement("input");
  input.value = task.title;
  input.required = true;
  input.setAttribute("aria-label", "Work item title");
  const save = document.createElement("button");
  save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => run(async () => {
    setEditing(false);
    await refresh();
  }));
  form.addEventListener("submit", event => {
    event.preventDefault();
    run(async () => {
      await invoke("rename_task", { projectId, taskId: task.id, title: input.value });
      setEditing(false);
      await refresh();
    });
  });
  form.append(input, save, cancel);
  row.replaceChildren(form);
  input.focus();
}

async function run(action) {
  if (busy) return;
  busy = true;
  try {
    await action();
    error.hidden = true;
  } catch (reason) {
    showError(reason);
  } finally {
    busy = false;
    if (pendingViewUpdate && !editing && !drag) run(updateView);
  }
}

function projectIconText(project) {
  return /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(project.icon || "") ? `${project.icon} ` : "";
}

function projectThemeColor(project) {
  const colors = {
    indigo: "#6675d7", blue: "#3982d5", teal: "#258f95", green: "#4a9d55", yellow: "#cfac2c",
    orange: "#d9822b", red: "#d95050", pink: "#ce62a0", purple: "#9561ce", gray: "#888888"
  };
  return Object.prototype.hasOwnProperty.call(colors, project.color) ? colors[project.color] : colors.gray;
}

function applyProjectTheme(project) {
  sidebar.style.colorScheme = project && project.theme_mode !== "auto" ? project.theme_mode : "";
  if (!project) {
    sidebar.style.backgroundImage = "";
    document.body.style.backgroundImage = "";
    sidebar.style.setProperty("--theme-grain", "0");
    return;
  }
  const colors = project.theme_colors.length ? project.theme_colors : [projectThemeColor(project)];
  const alpha = Math.max(0, Math.min(100, project.theme_intensity)) * 0.004;
  const stops = colors.map(color => {
    const hex = color.slice(1);
    return `rgba(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}, ${alpha})`;
  });
  if (stops.length === 1) stops.push(stops[0]);
  sidebar.style.backgroundImage = `linear-gradient(135deg, ${stops.join(", ")})`;
  document.body.style.backgroundImage = sidebar.style.backgroundImage;
  sidebar.style.setProperty("--theme-grain", String(Math.max(0, Math.min(100, project.theme_grain)) * 0.0014));
}

function updateProjectKeyPreview() {
  const key = projectKey.value.trim().toUpperCase() || suggestedProjectKey || "KEY";
  projectKeyPreview.setAttribute("role", "status");
  projectKeyPreview.textContent = `Work items: ${key}-1`;
}

projectName.addEventListener("input", async () => {
  const request = ++projectKeyRequest;
  suggestedProjectKey = "";
  updateProjectKeyPreview();
  const name = projectName.value;
  if (!name.trim()) return;
  try {
    const key = await invoke("suggest_project_key", { name });
    if (request !== projectKeyRequest) return;
    suggestedProjectKey = key;
    updateProjectKeyPreview();
  } catch (reason) {
    if (request !== projectKeyRequest) return;
    projectKeyPreview.setAttribute("role", "alert");
    projectKeyPreview.textContent = `Could not suggest a key: ${reason}`;
  }
});
projectKey.addEventListener("input", updateProjectKeyPreview);
function openNewProject() {
  if (busy || editing || drag || resizingSidebar) return;
  if (sidebar.hidden) toggleSidebar();
  projectCreate.open = true;
  projectName.focus();
}
newProjectOpen.addEventListener("click", openNewProject);
projectCancel.addEventListener("click", () => {
  if (busy) return;
  projectKeyRequest++;
  suggestedProjectKey = "";
  projectForm.reset();
  updateProjectKeyPreview();
  projectName.focus();
});

projectForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const project = await invoke("create_project", { name: projectName.value, key: projectKey.value, icon: projectIcon.value });
    projectKeyRequest++;
    suggestedProjectKey = "";
    projectForm.reset();
    updateProjectKeyPreview();
    selectedProject = project.id;
    selectedPage = "board";
    try {
      await refresh();
    } catch (reason) {
      throw new Error(`Project created, but could not refresh: ${reason}`);
    }
  });
});

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    await invoke("create_task", { projectId: selectedProject, title: document.querySelector("#task-title").value });
    taskForm.reset();
    await refresh();
  });
});

run(async () => {
  seenVersion = await invoke("data_version");
  await refresh();
  if (settingsError) throw new Error(settingsError);
});
setInterval(() => {
  if (editing || drag || resizingSidebar || openMenu || ["INPUT", "SELECT"].includes(document.activeElement?.tagName)) return;
  run(async () => {
    const version = await invoke("data_version");
    if (version !== seenVersion) {
      await refresh();
      seenVersion = version;
    }
  });
}, 1000);
