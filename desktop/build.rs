fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "projects",
            "tasks",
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
            "move_task",
        ]),
    ))
    .expect("failed to prepare Tauri application");
}
