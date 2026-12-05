//! The `openboard` command: read and change OpenBoard work items from a shell or an agent.
//! The app ships it as a link to its own executable, which calls [`run`] when started under that
//! name; `src/bin/openboard.rs` is the same command for `cargo run` and tests.

use std::io::{BufRead, Write};
use std::path::{Path, PathBuf};

use serde_json::Value;

use crate::ProjectStore;
use crate::agent::{self, Command};

/// Runs one command line (the arguments after the program name) and returns its exit status.
pub fn run(mut args: Vec<String>) -> i32 {
    let store_override =
        take_store_option(&mut args).or_else(|| std::env::var("OPENBOARD_STORE").ok().filter(|path| !path.is_empty()));

    let command = match agent::parse_command(&args) {
        Ok(command) => command,
        Err(error) => return fail(&error.to_string()),
    };
    match command {
        Command::Help => {
            println!("{}", agent::guide());
            return 0;
        }
        Command::Refused(message) => return fail(&message),
        _ => {}
    }
    let store_path = match store_override {
        Some(path) => path,
        None => match default_store_path().and_then(|path| {
            path.into_os_string().into_string().map_err(|_| "The default data path is not valid Unicode.".to_string())
        }) {
            Ok(path) => path,
            Err(error) => return fail(&error),
        },
    };
    // The app creates the store; an agent pointed at a missing file is most likely a typo.
    if !Path::new(&store_path).exists() {
        return fail(&format!("No OpenBoard data at {store_path}. Open the app once, or pass --store <path>."));
    }
    let store = match ProjectStore::open(store_path) {
        Ok(store) => store,
        Err(error) => return fail(&error.to_string()),
    };
    match command {
        Command::Mcp => serve_mcp(&store),
        Command::Tool(tool, arguments) => match agent::call(&store, tool, &arguments) {
            Ok(value) => {
                println!("{}", serde_json::to_string_pretty(&value).unwrap_or_default());
                0
            }
            Err(error) => fail(&error.to_string()),
        },
        Command::Help | Command::Refused(_) => 0,
    }
}

/// MCP over stdio: one JSON-RPC message per line in, one per line out.
fn serve_mcp(store: &std::sync::Arc<ProjectStore>) -> i32 {
    let stdin = std::io::stdin();
    let mut stdout = std::io::stdout();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let answer = match serde_json::from_str::<Value>(&line) {
            Ok(message) => agent::handle_mcp(store, &message),
            Err(error) => Some(serde_json::json!({
                "jsonrpc": "2.0", "id": null,
                "error": { "code": -32700, "message": format!("Parse error: {error}") }
            })),
        };
        if let Some(answer) = answer
            && writeln!(stdout, "{answer}").and_then(|_| stdout.flush()).is_err()
        {
            break;
        }
    }
    0
}

fn take_store_option(args: &mut Vec<String>) -> Option<String> {
    let index = args.iter().position(|arg| arg == "--store")?;
    args.remove(index);
    (index < args.len()).then(|| args.remove(index))
}

/// The platform's default data file, shared by the CLI and future desktop frontends.
pub fn default_store_path() -> Result<PathBuf, String> {
    let path = data_directory()?.join("OpenBoard").join("OpenBoard.sqlite");
    // Data kept under the app's previous name comes along the first time.
    #[cfg(target_os = "macos")]
    let _ = crate::previous::adopt_data(&path);
    Ok(path)
}

#[cfg(target_os = "macos")]
fn data_directory() -> Result<PathBuf, String> {
    absolute_env_path("HOME").map(|home| home.join("Library/Application Support"))
}

#[cfg(target_os = "windows")]
fn data_directory() -> Result<PathBuf, String> {
    absolute_env_path("LOCALAPPDATA")
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn data_directory() -> Result<PathBuf, String> {
    if let Ok(path) = absolute_env_path("XDG_DATA_HOME") {
        return Ok(path);
    }
    absolute_env_path("HOME").map(|home| home.join(".local/share"))
}

fn absolute_env_path(name: &str) -> Result<PathBuf, String> {
    std::env::var_os(name)
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .ok_or_else(|| format!("{name} must be an absolute path; set it or pass --store <path>."))
}

fn fail(message: &str) -> i32 {
    eprintln!("openboard: {message}");
    1
}
