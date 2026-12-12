use std::sync::Arc;

use openboard_core::{
    ImportMode, ImportSummary, Lane, Module, NewProject, Pin, PinKind, Project, ProjectStore,
    TaskChange, TaskItem, TaskLabel, TaskStatus,
};
use tauri::State;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};

type Store = Result<Arc<ProjectStore>, String>;
type SearchOutput = (Vec<Project>, Vec<TaskItem>, Vec<Module>, Vec<Project>);

fn open_store() -> Store {
    let path = match std::env::var("OPENBOARD_STORE") {
        Ok(path) if !path.is_empty() => path,
        Ok(_) | Err(std::env::VarError::NotPresent) => openboard_core::cli::default_store_path()?
            .into_os_string()
            .into_string()
            .map_err(|_| "The default data path is not valid Unicode.".to_string())?,
        Err(error) => return Err(format!("Invalid OPENBOARD_STORE: {error}")),
    };
    ProjectStore::open(path).map_err(|error| error.to_string())
}

fn store<'a>(state: &'a State<'_, Store>) -> Result<&'a ProjectStore, String> {
    state.as_ref().map(Arc::as_ref).map_err(Clone::clone)
}

#[tauri::command]
fn projects(state: State<'_, Store>) -> Result<Vec<Project>, String> {
    store(&state)?
        .projects(false)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn search(state: State<'_, Store>, query: String) -> Result<SearchOutput, String> {
    let store = store(&state)?;
    let results = store.search(query, 20).map_err(|error| error.to_string())?;
    let projects = store.projects(false).map_err(|error| error.to_string())?;
    Ok((results.projects, results.tasks, results.modules, projects))
}

#[tauri::command]
fn tasks(state: State<'_, Store>, project_id: String) -> Result<Vec<TaskItem>, String> {
    store(&state)?
        .tasks(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn labels(state: State<'_, Store>, project_id: String) -> Result<Vec<TaskLabel>, String> {
    store(&state)?
        .labels(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn modules(state: State<'_, Store>, project_id: String) -> Result<Vec<Module>, String> {
    store(&state)?
        .modules(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn pins(state: State<'_, Store>, project_id: String) -> Result<Vec<Pin>, String> {
    store(&state)?
        .pins(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn pin_item(state: State<'_, Store>, kind: PinKind, item_id: String) -> Result<Pin, String> {
    store(&state)?
        .pin_item(kind, item_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn unpin_item(state: State<'_, Store>, kind: PinKind, item_id: String) -> Result<(), String> {
    store(&state)?
        .unpin_item(kind, item_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn move_pin(state: State<'_, Store>, id: String, index: u32) -> Result<Vec<Pin>, String> {
    store(&state)?
        .move_pin(id, index)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn create_label(
    state: State<'_, Store>,
    project_id: String,
    name: String,
    color: String,
) -> Result<TaskLabel, String> {
    store(&state)?
        .create_label(project_id, name, color)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn update_label(
    state: State<'_, Store>,
    original: TaskLabel,
    draft: TaskLabel,
) -> Result<TaskLabel, String> {
    store(&state)?
        .update_label_details(original, draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn delete_label(state: State<'_, Store>, id: String) -> Result<(), String> {
    store(&state)?
        .delete_label(id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn create_module(
    state: State<'_, Store>,
    project_id: String,
    name: String,
    description: String,
) -> Result<Module, String> {
    store(&state)?
        .create_module(project_id, name, description)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn update_module(
    state: State<'_, Store>,
    original: Module,
    draft: Module,
) -> Result<Module, String> {
    store(&state)?
        .update_module_details(original, draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn delete_module(state: State<'_, Store>, id: String) -> Result<(), String> {
    store(&state)?
        .delete_module(id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn archived_tasks(state: State<'_, Store>, project_id: String) -> Result<Vec<TaskItem>, String> {
    store(&state)?
        .archived_tasks(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn task_history(state: State<'_, Store>, task_id: String) -> Result<Vec<TaskChange>, String> {
    store(&state)?
        .task_history(task_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn archive_task(state: State<'_, Store>, task_id: String) -> Result<TaskItem, String> {
    store(&state)?
        .archive_task(task_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn restore_task(state: State<'_, Store>, task_id: String) -> Result<TaskItem, String> {
    store(&state)?
        .restore_task(task_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn lanes(state: State<'_, Store>, project_id: String) -> Result<Vec<Lane>, String> {
    store(&state)?
        .lanes(project_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn data_version(state: State<'_, Store>) -> Result<i64, String> {
    store(&state)?
        .data_version()
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn create_project(
    state: State<'_, Store>,
    name: String,
    key: String,
    icon: String,
) -> Result<Project, String> {
    let mut draft = NewProject::named(name);
    draft.key = key;
    draft.icon = icon;
    store(&state)?
        .create_project_from(draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn suggest_project_key(state: State<'_, Store>, name: String) -> Result<String, String> {
    store(&state)?
        .suggest_project_key(name)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn all_projects(state: State<'_, Store>) -> Result<Vec<Project>, String> {
    store(&state)?
        .projects(true)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn update_project_details(
    state: State<'_, Store>,
    original: Project,
    draft: Project,
) -> Result<Project, String> {
    store(&state)?
        .update_project_details(original, draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn set_project_archived(
    state: State<'_, Store>,
    id: String,
    archived: bool,
) -> Result<Project, String> {
    store(&state)?
        .set_project_archived(id, archived)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn move_project(state: State<'_, Store>, id: String, index: u32) -> Result<Vec<Project>, String> {
    store(&state)?
        .move_project(id, index)
        .map_err(|error| error.to_string())
}

#[tauri::command]
async fn export_data(
    state: State<'_, Store>,
    window: tauri::Window,
) -> Result<Option<String>, String> {
    let store = state.inner().clone()?;
    tauri::async_runtime::spawn_blocking(move || {
        let json = store.export_json().map_err(|error| error.to_string())?;
        save_export(&window, json, "openboard.json")
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
async fn export_project(
    state: State<'_, Store>,
    window: tauri::Window,
    project_id: String,
) -> Result<Option<String>, String> {
    let store = state.inner().clone()?;
    tauri::async_runtime::spawn_blocking(move || {
        let json = store
            .export_project_json(project_id.clone())
            .map_err(|error| error.to_string())?;
        let project = store
            .projects(true)
            .map_err(|error| error.to_string())?
            .into_iter()
            .find(|project| project.id == project_id)
            .ok_or_else(|| "This project no longer exists.".to_string())?;
        save_export(
            &window,
            json,
            &format!("{}-openboard.json", project.key.to_lowercase()),
        )
    })
    .await
    .map_err(|error| error.to_string())?
}

fn save_export(window: &tauri::Window, json: String, name: &str) -> Result<Option<String>, String> {
    let Some(file) = window
        .dialog()
        .file()
        .set_parent(window)
        .set_title("Export OpenBoard")
        .add_filter("OpenBoard JSON", &["json"])
        .set_file_name(name)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(|error| error.to_string())?;
    std::fs::write(&path, json)
        .map_err(|error| format!("Could not write {}: {error}", path.display()))?;
    Ok(Some(path.display().to_string()))
}

#[tauri::command]
async fn import_data(
    state: State<'_, Store>,
    window: tauri::Window,
    mode: String,
) -> Result<Option<ImportSummary>, String> {
    let mode = parse_import_mode(&mode)?;
    let store = state.inner().clone()?;
    tauri::async_runtime::spawn_blocking(move || {
        let Some(file) = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title("Import OpenBoard")
            .add_filter("OpenBoard JSON", &["json"])
            .blocking_pick_file()
        else {
            return Ok(None);
        };
        let path = file.into_path().map_err(|error| error.to_string())?;
        let json = std::fs::read_to_string(&path)
            .map_err(|error| format!("Could not read {}: {error}", path.display()))?;
        if mode == ImportMode::Replace
            && !window
                .dialog()
                .message("Replace all local OpenBoard data with this file? This cannot be undone.")
                .title("Replace OpenBoard data")
                .kind(MessageDialogKind::Warning)
                .buttons(MessageDialogButtons::OkCancel)
                .blocking_show()
        {
            return Ok(None);
        }
        store
            .import_json(json, mode)
            .map(Some)
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

fn parse_import_mode(mode: &str) -> Result<ImportMode, String> {
    match mode {
        "merge" => Ok(ImportMode::Merge),
        "replace" => Ok(ImportMode::Replace),
        _ => Err("Import mode must be merge or replace.".to_string()),
    }
}

#[tauri::command]
fn create_lane(state: State<'_, Store>, project_id: String, name: String) -> Result<Lane, String> {
    store(&state)?
        .create_lane(project_id, name, TaskStatus::Doing)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn rename_lane(state: State<'_, Store>, lane_id: String, name: String) -> Result<Lane, String> {
    store(&state)?
        .rename_lane(lane_id, name)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn set_lane_status(
    state: State<'_, Store>,
    lane_id: String,
    status: TaskStatus,
) -> Result<Lane, String> {
    store(&state)?
        .set_lane_status(lane_id, status)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn move_lane(state: State<'_, Store>, lane_id: String, index: u32) -> Result<Vec<Lane>, String> {
    store(&state)?
        .move_lane(lane_id, index)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn delete_lane(
    state: State<'_, Store>,
    lane_id: String,
    move_tasks_to: String,
) -> Result<(), String> {
    store(&state)?
        .delete_lane(lane_id, move_tasks_to)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn create_task(
    state: State<'_, Store>,
    project_id: String,
    title: String,
    lane_id: Option<String>,
) -> Result<TaskItem, String> {
    create_task_in_project(store(&state)?, project_id, title, lane_id)
}

fn create_task_in_project(
    store: &ProjectStore,
    project_id: String,
    title: String,
    lane_id: Option<String>,
) -> Result<TaskItem, String> {
    let lanes = store.lanes(project_id).map_err(|error| error.to_string())?;
    let lane = match lane_id {
        Some(id) => lanes
            .into_iter()
            .find(|lane| lane.id == id)
            .ok_or_else(|| "This lane no longer exists in the project.".to_string())?,
        None => lanes
            .into_iter()
            .find(|lane| lane.status == TaskStatus::Todo)
            .ok_or_else(|| "This project has no To Do lane.".to_string())?,
    };
    store
        .create_task(lane.id, title, false)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn rename_task(
    state: State<'_, Store>,
    project_id: String,
    task_id: String,
    title: String,
) -> Result<TaskItem, String> {
    let store = store(&state)?;
    let task = store
        .tasks(project_id)
        .map_err(|error| error.to_string())?
        .into_iter()
        .find(|task| task.id == task_id)
        .ok_or_else(|| "This task no longer exists in the project.".to_string())?;
    let mut draft = task.clone();
    draft.title = title;
    store
        .update_task_details(task, draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn save_task_details(
    state: State<'_, Store>,
    original: TaskItem,
    draft: TaskItem,
) -> Result<TaskItem, String> {
    store(&state)?
        .update_task_details(original, draft)
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn move_task(
    state: State<'_, Store>,
    task_id: String,
    lane_id: String,
    index: u32,
) -> Result<TaskItem, String> {
    store(&state)?
        .move_task(task_id, lane_id, index)
        .map_err(|error| error.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(open_store())
        .invoke_handler(tauri::generate_handler![
            projects,
            search,
            tasks,
            labels,
            modules,
            pins,
            pin_item,
            unpin_item,
            move_pin,
            create_label,
            update_label,
            delete_label,
            create_module,
            update_module,
            delete_module,
            archived_tasks,
            task_history,
            archive_task,
            restore_task,
            lanes,
            data_version,
            create_project,
            suggest_project_key,
            all_projects,
            update_project_details,
            set_project_archived,
            move_project,
            export_data,
            export_project,
            import_data,
            create_lane,
            rename_lane,
            set_lane_status,
            move_lane,
            delete_lane,
            create_task,
            rename_task,
            save_task_details,
            move_task
        ])
        .run(tauri::generate_context!())
        .expect("failed to run OpenBoard prototype");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn import_modes_are_limited_to_merge_and_replace() {
        assert_eq!(parse_import_mode("merge").unwrap(), ImportMode::Merge);
        assert_eq!(parse_import_mode("replace").unwrap(), ImportMode::Replace);
        assert!(parse_import_mode("invalid").is_err());
    }

    #[test]
    fn renaming_a_lane_preserves_its_status_and_tasks() {
        let store = ProjectStore::open(":memory:".into()).unwrap();
        let project = store.create_project("Project".into()).unwrap();
        let lane = store
            .lanes(project.id.clone())
            .unwrap()
            .into_iter()
            .find(|lane| lane.status == TaskStatus::Done)
            .unwrap();
        let task = store
            .create_task(lane.id.clone(), "Finished".into(), false)
            .unwrap();

        assert!(store.rename_lane(lane.id.clone(), "  ".into()).is_err());
        let renamed = store
            .rename_lane(lane.id.clone(), "Shipped".into())
            .unwrap();
        assert_eq!(renamed.name, "Shipped");
        assert_eq!(renamed.id, lane.id);
        assert_eq!(renamed.status, lane.status);
        assert_eq!(renamed.sort_order, lane.sort_order);
        assert_eq!(store.tasks(project.id).unwrap(), vec![task]);
    }

    #[test]
    fn creates_tasks_only_in_the_selected_projects_lanes() {
        let store = ProjectStore::open(":memory:".into()).unwrap();
        let project = store.create_project("Project".into()).unwrap();
        let other = store.create_project("Other".into()).unwrap();
        let lanes = store.lanes(project.id.clone()).unwrap();
        let done = lanes
            .iter()
            .find(|lane| lane.status == TaskStatus::Done)
            .unwrap();
        let backlog = lanes
            .iter()
            .find(|lane| lane.status == TaskStatus::Backlog)
            .unwrap();
        let other_lane = store.lanes(other.id).unwrap().remove(0);

        let task = create_task_in_project(
            &store,
            project.id.clone(),
            "Finished".into(),
            Some(done.id.clone()),
        )
        .unwrap();
        assert_eq!(task.lane_id, done.id);
        assert_eq!(task.status, TaskStatus::Done);
        assert!(task.completed_at.is_some());
        assert!(
            create_task_in_project(
                &store,
                project.id.clone(),
                "Wrong project".into(),
                Some(other_lane.id)
            )
            .is_err()
        );
        assert!(
            create_task_in_project(
                &store,
                project.id.clone(),
                "  ".into(),
                Some(backlog.id.clone())
            )
            .is_err()
        );
        let queued = create_task_in_project(
            &store,
            project.id.clone(),
            "Queued".into(),
            Some(backlog.id.clone()),
        )
        .unwrap();
        assert_eq!(queued.lane_id, backlog.id);
        assert_eq!(queued.status, TaskStatus::Backlog);
        let default =
            create_task_in_project(&store, project.id.clone(), "Default".into(), None).unwrap();
        assert_eq!(default.status, TaskStatus::Todo);
        assert_eq!(store.tasks(project.id).unwrap().len(), 3);
    }
}
