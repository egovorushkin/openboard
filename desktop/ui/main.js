"use strict";

const invoke = window.__TAURI__.core.invoke;
const projects = document.querySelector("#projects");
const tasks = document.querySelector("#tasks");
const heading = document.querySelector("#heading");
const work = document.querySelector("#work");
const error = document.querySelector("#error");
const projectForm = document.querySelector("#project-form");
const taskForm = document.querySelector("#task-form");
const LAST_POSITION = 0xffffffff;
let selectedProject = null;
let seenVersion = null;
let editing = false;
let busy = false;
let drag = null;

function finishDrag() {
  const previous = drag;
  drag = null;
  if (!previous) return;
  previous.preview?.remove();
  if (previous.row.hasPointerCapture(previous.pointerId)) {
    previous.row.releasePointerCapture(previous.pointerId);
  }
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && drag) {
    event.preventDefault();
    finishDrag();
  }
});

function showError(message) {
  error.textContent = String(message);
  error.hidden = false;
}

function setEditing(value) {
  editing = value;
  for (const element of document.querySelectorAll("nav button, #project-form input, #project-form button, #task-form input, #task-form button, #tasks button, #tasks select")) {
    element.disabled = value;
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
  heading.textContent = project ? project.name : "Select a project";
  work.hidden = !project;
  tasks.replaceChildren();
  if (!project) return;
  const [allLanes, allTasks] = await Promise.all([
    invoke("lanes", { projectId: project.id }),
    invoke("tasks", { projectId: project.id })
  ]);
  const boardLanes = allLanes.filter(lane => lane.status !== "backlog");
  for (const lane of allLanes) {
    const column = document.createElement("section");
    column.className = "lane";
    column.dataset.laneId = lane.id;
    const header = document.createElement("header");
    header.className = "lane-header";
    const title = document.createElement("h4");
    const laneTasks = allTasks.filter(task => task.lane_id === lane.id);
    title.textContent = `${lane.name}  ${laneTasks.length}`;
    const rename = document.createElement("button");
    rename.type = "button";
    rename.className = "lane-rename";
    rename.dataset.laneId = lane.id;
    rename.textContent = "Rename";
    rename.setAttribute("aria-label", `Rename ${lane.name} lane`);
    const buttons = [rename];
    if (lane.status !== "backlog") {
      const index = boardLanes.findIndex(item => item.id === lane.id);
      const target = boardLanes[index - 1] || boardLanes[index + 1] ||
        allLanes.find(item => item.status === "backlog");
      if (target) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "lane-delete";
        remove.dataset.laneId = lane.id;
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", `Delete ${lane.name} lane`);
        remove.addEventListener("click", () => deleteLane(column, header, title, buttons, lane, target));
        buttons.push(remove);
      }
      if (boardLanes.length > 1) {
        const order = document.createElement("select");
        order.className = "lane-order";
        order.dataset.laneId = lane.id;
        order.setAttribute("aria-label", `Move ${lane.name} lane`);
        for (const [value, text, disabled] of [
          ["", "Move lane", false],
          ["left", "Move left", index === 0],
          ["right", "Move right", index === boardLanes.length - 1]
        ]) {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = text;
          option.disabled = disabled;
          order.append(option);
        }
        order.value = "";
        order.addEventListener("change", () => {
          const direction = order.value;
          order.value = "";
          const offset = direction === "left" ? -1 : direction === "right" ? 1 : 0;
          if (!offset || index + offset < 0 || index + offset >= boardLanes.length || busy || editing || drag) return;
          run(async () => {
            const restoreFocus = document.activeElement === order;
            await invoke("move_lane", { laneId: lane.id, index: index + offset });
            await refresh();
            if (restoreFocus) {
              [...document.querySelectorAll("#tasks .lane-order")]
                .find(element => element.dataset.laneId === lane.id)?.focus();
            }
          });
        });
        buttons.push(order);
      }
    }
    rename.addEventListener("click", () => renameLane(header, title, buttons, lane));
    header.append(title, ...buttons);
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
          preview.className = "task drag-preview";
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
      row.append(id, label, edit, move);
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

function renameLane(header, title, buttons, lane) {
  if (busy || editing || drag) return;
  setEditing(true);
  const rename = buttons[0];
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
    setEditing(false);
    for (const button of buttons) button.disabled = false;
    header.replaceChildren(title, ...buttons);
    rename.focus();
    await refresh();
    [...document.querySelectorAll("#tasks .lane-rename")]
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

function deleteLane(column, header, title, buttons, lane, target) {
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
    setEditing(false);
    for (const button of buttons) button.disabled = false;
    header.replaceChildren(title, ...buttons);
    buttons[1].focus();
    await refresh();
    [...document.querySelectorAll("#tasks .lane-delete")]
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
      [...document.querySelectorAll("#tasks .lane-rename")]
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
});
setInterval(() => {
  if (editing || drag || ["INPUT", "SELECT"].includes(document.activeElement?.tagName)) return;
  run(async () => {
    const version = await invoke("data_version");
    if (version !== seenVersion) {
      await refresh();
      seenVersion = version;
    }
  });
}, 1000);
