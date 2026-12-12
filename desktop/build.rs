fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "projects",
            "search",
            "tasks",
            "labels",
            "modules",
            "archived_tasks",
            "task_history",
            "archive_task",
            "restore_task",
            "lanes",
            "data_version",
            "create_project",
            "create_lane",
            "rename_lane",
            "set_lane_status",
            "move_lane",
            "delete_lane",
            "create_task",
            "rename_task",
            "save_task_details",
            "move_task",
        ]),
    ))
    .expect("failed to prepare Tauri application");
}
