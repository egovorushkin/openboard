"use strict";

const invoke = window.__TAURI__.core.invoke;
const projects = document.querySelector("#projects");
const tasks = document.querySelector("#tasks");
const heading = document.querySelector("#heading");
const work = document.querySelector("#work");
const error = document.querySelector("#error");
const projectForm = document.querySelector("#project-form");
const taskForm = document.querySelector("#task-form");
let selectedProject = null;
let seenVersion = null;
let editing = false;
let busy = false;

function showError(message) {
  error.textContent = String(message);
  error.hidden = false;
}

function setEditing(value) {
  editing = value;
  for (const element of document.querySelectorAll("nav button, #project-form input, #project-form button, #task-form input, #task-form button, #tasks button")) {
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
  for (const task of await invoke("tasks", { projectId: project.id })) {
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = `${project.key}-${task.number} · ${task.title} · ${task.status}`;
    const edit = document.createElement("button");
    edit.textContent = "Rename";
    edit.addEventListener("click", () => editTask(row, project.id, task));
    row.append(label, " ", edit);
    tasks.append(row);
  }
}

function editTask(row, projectId, task) {
  if (busy || editing) return;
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
  if (editing || document.activeElement?.tagName === "INPUT") return;
  run(async () => {
    const version = await invoke("data_version");
    if (version !== seenVersion) {
      await refresh();
      seenVersion = version;
    }
  });
}, 1000);
