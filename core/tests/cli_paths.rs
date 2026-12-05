use std::io::Write;
use std::path::Path;
use std::process::{Command, Output, Stdio};

fn run(args: &[&str], vars: &[(&str, &str)]) -> Output {
    let mut command = Command::new(env!("CARGO_BIN_EXE_openboard"));
    command.args(args).env_remove("OPENBOARD_STORE").env_remove("XDG_DATA_HOME");
    for (name, value) in vars {
        command.env(name, value);
    }
    command.output().unwrap()
}

fn assert_missing_store(output: Output, path: &Path) {
    assert!(!output.status.success());
    let error = String::from_utf8(output.stderr).unwrap();
    assert!(error.contains(&format!("No OpenBoard data at {}", path.display())), "{error}");
}

#[test]
fn default_path_and_overrides() {
    let root_path = std::env::temp_dir().join(format!("openboard-path-test-{}", uuid::Uuid::new_v4()));
    let root = root_path.to_str().unwrap();
    #[cfg(target_os = "windows")]
    let (vars, base) = (vec![("LOCALAPPDATA", root)], Path::new(root).to_path_buf());
    #[cfg(target_os = "macos")]
    let (vars, base) = (vec![("HOME", root)], Path::new(root).join("Library").join("Application Support"));
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let (vars, base) = (vec![("HOME", root), ("XDG_DATA_HOME", root)], Path::new(root).to_path_buf());

    assert_missing_store(run(&["projects"], &vars), &base.join("OpenBoard").join("OpenBoard.sqlite"));

    let env_store = Path::new(root).join("env.sqlite");
    let flag_store = Path::new(root).join("flag.sqlite");
    let mut vars = vars;
    vars.push(("OPENBOARD_STORE", env_store.to_str().unwrap()));
    assert_missing_store(run(&["projects"], &vars), &env_store);
    assert_missing_store(run(&["--store", flag_store.to_str().unwrap(), "projects"], &vars), &flag_store);

    let store =
        openboard_core::ProjectStore::open(base.join("OpenBoard/OpenBoard.sqlite").to_str().unwrap().into()).unwrap();
    store.create_project("Path test".into()).unwrap();
    drop(store);
    vars.pop();
    let output = run(&["projects"], &vars);
    assert!(output.status.success(), "{}", String::from_utf8_lossy(&output.stderr));
    assert!(String::from_utf8(output.stdout).unwrap().contains("Path test"));
    std::fs::remove_dir_all(root_path).unwrap();
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
#[test]
fn linux_ignores_relative_xdg_data_home() {
    let root = std::env::temp_dir().join(format!("openboard-path-test-{}", uuid::Uuid::new_v4()));
    let vars = [("HOME", root.to_str().unwrap()), ("XDG_DATA_HOME", "relative")];
    assert_missing_store(run(&["projects"], &vars), &root.join(".local/share/OpenBoard/OpenBoard.sqlite"));
}

#[test]
fn help_does_not_require_a_data_directory() {
    let vars = [("HOME", ""), ("LOCALAPPDATA", ""), ("XDG_DATA_HOME", "")];
    assert!(run(&["help"], &vars).status.success());
    let output = run(&["projects"], &vars);
    assert!(!output.status.success());
    assert!(String::from_utf8(output.stderr).unwrap().contains("must be an absolute path"));
}

#[test]
fn cli_and_mcp_share_the_store_and_notify_other_connections() {
    let root = std::env::temp_dir().join(format!("openboard-agent-test-{}", uuid::Uuid::new_v4()));
    let path = root.join("OpenBoard.sqlite");
    let path_string = path.to_str().unwrap();
    let store = openboard_core::ProjectStore::open(path_string.into()).unwrap();
    let project = store.create_project("Agent test".into()).unwrap();
    let version = store.data_version().unwrap();

    let output = run(&["--store", path_string, "add", &project.key, "CLI task"], &[]);
    assert!(output.status.success(), "{}", String::from_utf8_lossy(&output.stderr));
    let task: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert!(store.data_version().unwrap() != version);
    let version = store.data_version().unwrap();

    let mut child = Command::new(env!("CARGO_BIN_EXE_openboard"))
        .args(["--store", path_string, "mcp"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let request = serde_json::json!({
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {
            "name": "update_task",
            "arguments": { "id": task["id"], "title": "MCP edit" }
        }
    });
    writeln!(child.stdin.take().unwrap(), "{request}").unwrap();
    let output = child.wait_with_output().unwrap();
    assert!(output.status.success());
    let response: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert!(response.get("error").is_none(), "{response}");
    assert_ne!(response["result"]["isError"], true, "{response}");
    assert!(store.data_version().unwrap() != version);
    let tasks = store.tasks(project.id).unwrap();
    assert_eq!(tasks.len(), 1);
    assert_eq!(tasks[0].title, "MCP edit");
    assert!(
        store.task_history(tasks[0].id.clone()).unwrap().iter().any(|change| {
            change.field == "title" && change.old_value == "CLI task" && change.new_value == "MCP edit"
        })
    );
    drop(store);
    std::fs::remove_dir_all(root).unwrap();
}
