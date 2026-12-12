"use strict";

const invoke = window.__TAURI__.core.invoke;
const projects = document.querySelector("#projects");
const tasks = document.querySelector("#tasks");
const heading = document.querySelector("#heading");
const layoutHeading = document.querySelector("#layout-heading");
const workHeading = document.querySelector("#work-heading");
const work = document.querySelector("#work");
const error = document.querySelector("#error");
const projectForm = document.querySelector("#project-form");
const taskForm = document.querySelector("#task-form");
const viewLayout = document.querySelector("#view-layout");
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
const detailsKind = document.querySelector("#details-kind");
const detailsPriority = document.querySelector("#details-priority");
const detailsDue = document.querySelector("#details-due");
const detailsCancel = document.querySelector("#details-cancel");
const detailsSave = document.querySelector("#details-save");
const detailsArchive = document.querySelector("#details-archive");
const detailsHistory = document.querySelector("#details-history");
const historyContent = document.querySelector("#history-content");
const archiveOpen = document.querySelector("#archive-open");
const archiveDialog = document.querySelector("#archive-dialog");
const archiveHeading = document.querySelector("#archive-heading");
const archiveError = document.querySelector("#archive-error");
const archiveList = document.querySelector("#archive-list");
const archiveRefresh = document.querySelector("#archive-refresh");
const archiveClose = document.querySelector("#archive-close");
const detailsControls = [detailsTitle, detailsNotes, detailsKind, detailsPriority, detailsDue, detailsSave, detailsCancel, detailsArchive];
const LAST_POSITION = 0xffffffff;
let selectedProject = null;
let currentProject = null;
let seenVersion = null;
let editing = false;
let busy = false;
let drag = null;
let openMenu = null;
let detailsTask = null;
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
  const layout = window.localStorage.getItem("openboard.layout");
  const backlog = window.localStorage.getItem("openboard.backlog");
  const done = window.localStorage.getItem("openboard.doneWindow");
  if (layout && !["board", "list"].includes(layout)) throw new Error("Invalid layout setting.");
  if (backlog && !["true", "false"].includes(backlog)) throw new Error("Invalid backlog setting.");
  if (done && !["all", "7", "30"].includes(done)) throw new Error("Invalid done-items setting.");
  if (layout) viewLayout.value = layout;
  if (backlog) showBacklog.checked = backlog === "true";
  if (done) doneWindow.value = done;
} catch (reason) {
  settingsError = `Could not load view settings: ${reason}`;
}

function closeMenu(restoreFocus = false) {
  if (!openMenu) return;
  const { trigger, panel } = openMenu;
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  openMenu = null;
  if (restoreFocus) trigger.focus();
}

function finishDrag() {
  const previous = drag;
  drag = null;
  if (!previous) return;
  previous.preview?.remove();
  if (previous.row.hasPointerCapture(previous.pointerId)) {
    previous.row.releasePointerCapture(previous.pointerId);
  }
  Promise.resolve().then(() => {
    if (pendingViewUpdate && !busy && !editing && !drag) run(updateView);
  });
}

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey &&
      event.key.toLowerCase() === "k" && !busy && !editing && !drag) {
    event.preventDefault();
    openSearch();
  } else if (event.key === "Escape" && searchDialog.open) {
    event.preventDefault();
    if (!busy) closeSearch();
  } else if (event.key === "Escape" && drag) {
    event.preventDefault();
    finishDrag();
  } else if (event.key === "Escape" && openMenu) {
    event.preventDefault();
    closeMenu(true);
  } else if (event.key === "Escape" && detailsTask) {
    event.preventDefault();
    if (!busy) run(closeTaskDetails);
  } else if (event.key === "Escape" && archiveProject) {
    event.preventDefault();
    if (!busy) run(closeArchive);
  }
});

for (const name of ["pointerdown", "focusin"]) {
  document.addEventListener(name, event => {
    if (openMenu && !openMenu.container.contains(event.target)) closeMenu();
  });
}

function showError(message) {
  error.textContent = String(message);
  error.hidden = false;
}

function setEditing(value) {
  editing = value;
  for (const element of document.querySelectorAll("nav button, #search-open, #project-form input, #project-form button, #task-form input, #task-form button, #archive-open, #view-controls select, #view-controls input, #view-controls button, #tasks button, #tasks select")) {
    if (value) {
      disabledBeforeEditing.set(element, element.disabled);
      element.disabled = true;
    } else if (disabledBeforeEditing.has(element)) {
      element.disabled = disabledBeforeEditing.get(element);
      disabledBeforeEditing.delete(element);
    }
  }
}

async function refresh() {
  const allProjects = await invoke("projects");
  if (selectedProject && !allProjects.some(project => project.id === selectedProject)) {
    selectedProject = null;
  }
  projects.replaceChildren();
  for (const project of allProjects) {
    const button = document.createElement("button");
    button.textContent = `${project.name} (${project.key})`;
    button.setAttribute("aria-current", String(project.id === selectedProject));
    button.addEventListener("click", () => run(async () => {
      selectedProject = project.id;
      await refresh();
    }));
    projects.append(button);
  }
  const project = allProjects.find(item => item.id === selectedProject);
  currentProject = project || null;
  heading.textContent = project ? project.name : "Select a project";
  work.hidden = !project;
  tasks.replaceChildren();
  if (!project) return;
  const [allLanes, allTasks, allLabels, allModules] = await Promise.all([
    invoke("lanes", { projectId: project.id }),
    invoke("tasks", { projectId: project.id }),
    invoke("labels", { projectId: project.id }),
    invoke("modules", { projectId: project.id })
  ]);
  const sameProject = filterProject === project.id;
  if (!sameProject) filterKind.value = filterPriority.value = "";
  updateFilterOptions(filterLabel, allLabels, "All labels", sameProject ? filterLabel.value : "");
  updateFilterOptions(filterModule, allModules, "All modules", sameProject ? filterModule.value : "");
  filterProject = project.id;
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
    const header = document.createElement("header");
    header.className = "lane-header";
    const title = document.createElement("h4");
    const laneTasks = visibleTasks.filter(task => task.lane_id === lane.id);
    title.textContent = `${lane.name}  ${laneTasks.length}`;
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
    trigger.addEventListener("click", () => {
      if (busy || editing || drag) return;
      if (openMenu?.trigger === trigger) {
        closeMenu();
      } else {
        closeMenu();
        panel.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        openMenu = { container: menu, trigger, panel };
      }
    });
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
      row.addEventListener("pointerdown", event => {
        if (event.button !== 0 || busy || editing || drag ||
            event.target.closest("button, select, input, textarea, a")) return;
        event.preventDefault();
        const bounds = row.getBoundingClientRect();
        drag = {
          row, task, pointerId: event.pointerId, bounds,
          startX: event.clientX, startY: event.clientY, preview: null,
        };
        row.setPointerCapture(event.pointerId);
      });
      row.addEventListener("pointermove", event => {
        if (!drag || drag.pointerId !== event.pointerId) return;
        const x = event.clientX - drag.startX;
        const y = event.clientY - drag.startY;
        if (!drag.preview && Math.hypot(x, y) >= 4) {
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
          if (drag?.pointerId === event.pointerId) finishDrag();
        });
      }
      const id = document.createElement("span");
      id.className = "task-id";
      id.textContent = `${project.key}-${task.number}`;
      const label = document.createElement("strong");
      label.textContent = task.title;
      const edit = document.createElement("button");
      edit.textContent = "Rename";
      edit.addEventListener("click", () => editTask(row, project.id, task));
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
        run(async () => {
          try {
            await invoke("move_task", { taskId: task.id, laneId: move.value, index: LAST_POSITION });
          } catch (reason) {
            move.value = task.lane_id;
            throw reason;
          }
          const restoreFocus = document.activeElement === move;
          await refresh();
          if (restoreFocus) {
            const label = move.getAttribute("aria-label");
            [...document.querySelectorAll("#tasks select")]
              .find(element => element.getAttribute("aria-label") === label)?.focus();
          }
        });
      });
      row.append(id, label, actions, move);
      column.append(row);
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
    } catch (reason) {
      throw new Error(`Could not save view settings: ${reason}`);
    }
  }
}

for (const control of [filterKind, filterPriority, filterLabel, filterModule]) {
  control.addEventListener("change", () => requestViewUpdate(false));
}
for (const control of [viewLayout, showBacklog, doneWindow]) {
  control.addEventListener("change", () => requestViewUpdate(true));
}
clearFilters.addEventListener("click", () => {
  for (const control of [filterKind, filterPriority, filterLabel, filterModule]) control.value = "";
  requestViewUpdate(false);
});

function openTaskDetails(project, task) {
  if (busy || editing || drag) return;
  showTaskDetails(project, task);
}

function showTaskDetails(project, task) {
  closeMenu();
  detailsTask = task;
  detailsHeading.textContent = `${project.key}-${task.number}`;
  detailsTitle.value = task.title;
  detailsNotes.value = task.notes;
  detailsKind.value = task.kind;
  detailsPriority.value = task.priority;
  detailsDue.value = task.due_date || "";
  detailsError.hidden = true;
  detailsHistory.open = false;
  historyRequests.delete(historyContent);
  historyContent.replaceChildren();
  details.showModal();
  setEditing(true);
  detailsTitle.focus();
}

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
  if (restoreFocus) searchOpen.focus();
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
      const [matchedProjects, matchedTasks, allProjects] = await invoke("search", { query });
      if (request !== searchRequest || !searchDialog.open) return;
      const byId = new Map(allProjects.map(project => [project.id, project]));
      let missingProject = false;
      for (const project of matchedProjects) addSearchResult(project, null);
      for (const task of matchedTasks) {
        const project = byId.get(task.project_id);
        if (project) addSearchResult(project, task);
        else missingProject = true;
      }
      if (missingProject) {
        searchStatus.setAttribute("role", "alert");
        searchStatus.textContent = "Some results are no longer available. Search again.";
      } else if (matchedProjects.length === 8 || matchedTasks.length === 20) {
        searchStatus.textContent = "Showing up to 8 projects and 20 work items. Refine your search for more.";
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

function addSearchResult(project, task) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "search-result";
  const name = document.createElement("strong");
  name.textContent = task ? task.title : project.name;
  const description = document.createElement("span");
  description.textContent = task ? `${project.key}-${task.number} · ${project.name}` : `Project · ${project.key}`;
  button.append(name, description);
  button.addEventListener("click", () => {
    if (busy) return;
    run(async () => {
      searchQuery.disabled = searchClose.disabled = searchResults.inert = true;
      try {
        selectedProject = project.id;
        if (task) {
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
        closeSearch(false);
        if (currentTask) showTaskDetails(currentProject, currentTask);
        else searchOpen.focus();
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

async function closeTaskDetails() {
  const taskId = detailsTask.id;
  detailsTask = null;
  details.close();
  setEditing(false);
  await refresh();
  [...document.querySelectorAll("#tasks .task-details-button")]
    .find(button => button.dataset.taskId === taskId)?.focus();
}

detailsCancel.addEventListener("click", () => run(closeTaskDetails));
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
    try {
      await invoke("save_task_details", {
        original: detailsTask,
        title: detailsTitle.value,
        notes: detailsNotes.value,
        kind: detailsKind.value,
        priority: detailsPriority.value,
        dueDate: detailsDue.value || null
      });
    } catch (reason) {
      detailsError.textContent = String(reason);
      detailsError.hidden = false;
      return;
    } finally {
      detailsControls.forEach(control => { control.disabled = false; });
    }
    await closeTaskDetails();
  });
});

detailsHistory.addEventListener("toggle", () => {
  if (detailsHistory.open && detailsTask) loadHistory(detailsTask.id, historyContent);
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
  if (detailsTitle.value !== detailsTask.title || detailsNotes.value !== detailsTask.notes ||
      detailsKind.value !== detailsTask.kind || detailsPriority.value !== detailsTask.priority ||
      (detailsDue.value || null) !== detailsTask.due_date) {
    detailsError.textContent = "Save or cancel your changes before archiving.";
    detailsError.hidden = false;
    return;
  }
  run(async () => {
    detailsError.hidden = true;
    detailsControls.forEach(control => { control.disabled = true; });
    try {
      await invoke("archive_task", { taskId: detailsTask.id });
    } catch (reason) {
      detailsError.textContent = String(reason);
      detailsError.hidden = false;
      return;
    } finally {
      detailsControls.forEach(control => { control.disabled = false; });
    }
    await closeTaskDetails();
  });
});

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

projectForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const project = await invoke("create_project", { name: document.querySelector("#project-name").value });
    selectedProject = project.id;
    projectForm.reset();
    await refresh();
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
  if (editing || drag || openMenu || ["INPUT", "SELECT"].includes(document.activeElement?.tagName)) return;
  run(async () => {
    const version = await invoke("data_version");
    if (version !== seenVersion) {
      await refresh();
      seenVersion = version;
    }
  });
}, 1000);
