<p align="center">
  <img src="site/shared/icons/columns-light.png" alt="" width="96" height="96">
</p>

<h1 align="center">OpenBoard</h1>

<p align="center"><b>Plan. Organize. Execute.</b><br>
A small, native project manager for one person, on your Mac, with room for your AI agents.</p>

<p align="center">
  <a href="https://github.com/igorsyrbu/openboard/releases/latest/download/OpenBoard.dmg">Download for Mac</a> ·
  <a href="#build-from-source">Build from source</a> ·
  <a href="https://igorsyrbu.github.io/openboard/">Website</a>
</p>

<p align="center"><img src="site/shared/shots/readme-board.webp" alt="OpenBoard: a project's board in Kanban, with its modules and labels in the sidebar on a lavender theme." width="900"></p>

No accounts, no cloud, no seats. Your data stays in one file on your Mac, and you can export it as
JSON whenever you like.

| The whole app | CPU when idle | Memory when idle | Accounts to make |
| --- | --- | --- | --- |
| 3.6 MB | 0.03% | 45 MB | 0 |

Measured on a MacBook Air (M1, 16 GB) with sample data: the installed app (agent command included),
then CPU and memory a minute after launch with the window open.

## Features

- **Kanban or List.** Backlog as the first column, your own lanes after it. Drag a card and the
  lane makes room; ⌘] and ⌘[ move it a lane, ⌘↩ marks it done.
- **Work items** with ids like `WEB-12`, four types, five priorities, colored labels, due dates,
  modules, and notes. Click a title to rename it in place (⇧⌘R).
- **Task panel** beside the board with Details and **History**: every change to a work item, one
  entry per change, what it was and what it became, with the time.
- **Projects as spaces.** The sidebar shows one project at a time: Overview, Work items, Modules,
  and Labels, then pins and folding sections. Swipe two fingers to the next project (⌥⌘→, ⌃1–⌃9)
  and the window takes its colors.
- **A theme per project**: up to three colors, a light or dark sidebar, transparency, and grain,
  with an SF Symbol or any emoji as its icon (⇧⌘T, ⌃⌘I).
- **Home** (⌘0): what's overdue, due this week, and in progress across every project. Each
  project's Overview, Modules, and Labels show how much is done.
- **⌘K** searches every project (titles, ids, notes, labels, modules; words in any order, any
  language) and runs commands.
- **Window**: ⌘S hides the sidebar and the window buttons with it, and it peeks in from the left
  edge; the sidebar resizes by its edge; the page sits in a frame on the theme (⌥⌘F). Liquid Glass
  on macOS 26, with glass or solid cards.
- **Archive** work items: off the board and out of search, history kept, back in a click.
- **Your data**: one SQLite file, export everything or one project as JSON (⇧⌘E, ⌥⌘E), import
  merged or replacing (⇧⌘I), and a daily JSON backup.
- **Settings**: light, dark, or system; accent color; card density and what cards show; ten app
  icons in black and white.
- **Agents**: the `openboard` command and its MCP server let Claude, Codex, or any agent list,
  add, edit, move, and archive work items. The app shows each change within a second. See
  [AGENTS.md](AGENTS.md).
- **Keyboard first**: every action has a menu item and a shortcut.

Try it with test data: File › Import… and pick `samples/sample-data.json`.

## Install

**Download** the [latest DMG](https://github.com/igorsyrbu/openboard/releases/latest/download/OpenBoard.dmg),
open it, and drag OpenBoard into Applications. The app isn't notarized, so the first time you open
it macOS says it can't check the developer: open System Settings › Privacy & Security, scroll
down, and click **Open Anyway**. You only do this once.

Updates will install themselves in a later release. Until then, download the new DMG from
[Releases](https://github.com/igorsyrbu/openboard/releases) and replace the app; your data stays
where it is.

## Build from source

Requirements: macOS 15 or later, the Xcode Command Line Tools (`xcode-select --install`), and
Rust (`brew install rustup && rustup default stable`). Xcode itself isn't needed.

```bash
git clone https://github.com/igorsyrbu/openboard
cd openboard
./build.sh --open
```

This builds the Rust core, generates the Swift bindings, builds the app, installs it to
`~/Applications/OpenBoard.app`, and links the agent command to `~/.local/bin/openboard`.
`./build.sh --dmg` also writes `dist/OpenBoard-<version>.dmg`; `./build.sh --clean` removes all
build output.

## Experimental Windows and Linux prototype

The incomplete Tauri prototype in `desktop/` is separate from the native Mac app. It currently
supports a cross-project Home and project Overview, creating projects with an optional key and emoji icon, editing, reordering, archiving and restoring projects, board lanes and work items
(including directly in a lane), displaying
and moving work items in lanes, editing work-item title, plain-text Markdown notes, type, priority
and due date, viewing task history, archiving and restoring work items, cross-project search
for projects, work items, modules and navigation commands (Ctrl+K), creating, editing and deleting labels and modules and
assigning them to work items, board/list layouts, filters by type, priority, label and
module, display options for the backlog and completed items, renaming and reordering
lanes, changing what a lane counts as, deleting lanes with task reassignment, sidebar pins for
work items and modules, a resizable and hideable sidebar with foldable pins, and refreshing
external changes. Notes show a safe Markdown preview and can be edited directly. Project settings
include sidebar colors, appearance, tint and grain; the controls differ from macOS. Existing macOS
symbol icons are retained but are not rendered on Linux. Manage projects also supports JSON export
for all data or one project with a native Save As dialog, plus merge and replace imports with
a native Open dialog. Replace asks for confirmation; cancelling either dialog changes nothing.
Appearance (System, Light or Dark), card density and visible card properties are saved locally.
Per-project sidebar appearance can override the app appearance.
The desktop layout follows the Mac app's inset page, compact toolbar and minimal board cards.
Filters and display settings live in toolbar menus; each card's options include Rename, Pin and
Move to lane. Click its title to open details. List mode uses flat rows with separators.
Work items open in a right-hand inspector with Details/History tabs and an expandable editor.
Save commits edits; Cancel, Close and Escape discard them. You can select another card while
the inspector is unchanged; pending edits must be saved or cancelled before switching.
Dedicated Modules and Labels pages show work-item counts, module completion progress and module
pins. Click a name to see its work items on the filtered board. Add and Edit use the existing
category editor; Manage labels & modules includes deletion with confirmation.
The sidebar names the current project above its pages. A compact bottom bar switches projects:
the current or hovered emoji appears in place of a dot, with more projects scrolling horizontally.
Its end buttons open Manage projects and the existing New project form.
Overview includes a project header, status-colored counts and a proportional progress bar.
Due and completed work items use compact rows; labels and modules include completion bars.
Management dialogs keep their header and closing actions visible while their content scrolls.
Notes have keyboard-accessible Edit/Preview controls. Preview checklists edit only the draft
until Save; Cancel discards them. Fenced code shows its language and a Copy button; clipboard
failures are reported. Headings, bullet and numbered lists, quotes, rules and inline formatting
are supported. This is source/preview editing, not the Mac app's per-line live preview or syntax coloring.
It is not a finished app or an official release. An earlier prototype was launched on Omarchy 4.6;
the latest changes still need testing there. Windows has not been tested.
Use a checkout that contains `desktop/` and `core/`; the prototype may not be in published releases
or other branches.

The commands below use a temporary test database. Without `OPENBOARD_STORE`, the prototype opens
the normal platform store instead; see [AGENTS.md](AGENTS.md) for its location.

### Windows

Install [Rust](https://www.rust-lang.org/tools/install), the
[Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with
**Desktop development with C++**, and the [WebView2 runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)
(usually already present on Windows 10 and 11). Restart PowerShell after installing Rust.

From the repository root in PowerShell:

```powershell
cd desktop
$env:OPENBOARD_STORE = Join-Path $env:TEMP "openboard-prototype\OpenBoard.sqlite"
cargo run --locked
```

### Omarchy / Arch Linux

Install [Rust using rustup](https://www.rust-lang.org/tools/install) and the system dependencies
listed in [Tauri's prerequisites](https://v2.tauri.app/start/prerequisites/). On an up-to-date
Omarchy or Arch system:

```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
```

From the repository root:

```bash
cd desktop
OPENBOARD_STORE=/tmp/openboard-prototype/OpenBoard.sqlite cargo run --locked
```

The first build downloads and compiles dependencies. Close the app to stop it; test data under
the temporary directory may be deleted by the operating system.

#### Manual backups

Before upgrading or using **Import replace**, open **Manage projects > Export all** and
choose a dated JSON file in a durable backup folder, not `/tmp`. Export all includes archived
projects and work items, notes, history, labels, modules and pins. Keep a copy elsewhere.
To restore, use **Import merge** to combine it with existing data or **Import replace** to
replace all local data after confirmation. Replace is not undoable. There are no automatic backups.

#### Local Arch package

Build on Omarchy/Arch as a normal user. In addition to the prerequisites above, install
the package's build and validation tools:

```bash
sudo pacman -S --needed base-devel nodejs desktop-file-utils webkit2gtk-4.1 gtk3 openssl
```

Reuse your existing rustup/cargo installation.
From the repository root:

```bash
bash desktop/packaging/arch/build.sh
```

This snapshots the current checkout, generates source checksums, builds the release binary,
runs frontend and Rust tests, and writes the native `.pkg.tar.zst` package to `dist/arch/`
(the compression extension follows your makepkg configuration). It does not install or launch
anything. Build files remain under `desktop/target/arch-package.*` for inspection.
Install the exact package path printed by makepkg:

```bash
sudo pacman -U dist/arch/openboard-prototype-0.1.0-1-x86_64.pkg.tar.zst
```

Use the corresponding filename for another architecture or compression configuration.
The launcher is **OpenBoard Prototype**; the command is `openboard-prototype`.
First test it against a temporary store:

```bash
OPENBOARD_STORE=/tmp/openboard-prototype/OpenBoard.sqlite openboard-prototype
```

The launcher uses the normal platform store unless it inherits `OPENBOARD_STORE`.
Removing the package with `sudo pacman -R openboard-prototype` leaves your data in place.
This is a local prototype package, not an AUR publication or a signed release. The package
layout is tested locally; building, installing and launching the Arch package still need
verification on Omarchy.

## Agents

```bash
openboard help                                  # the guide, for people and agents
openboard add WEB "Fix the footer links" --label Bug
claude mcp add openboard -- openboard mcp       # or any MCP client
```

Agents use the same names and rules as the app, and archive instead of delete. The full guide is
[AGENTS.md](AGENTS.md).

## How it's built

```text
SwiftUI app (Sources/OpenBoard)
   |  generated Swift bindings (UniFFI)
Rust core (core/): models, rules, SQLite, export and import, the agent command
```

Data lives in `~/Library/Application Support/OpenBoard/OpenBoard.sqlite`. The website is in
[site/](site/README.md). The second half of [AGENTS.md](AGENTS.md) is the map of the code and its
rules, for people and agents changing it.

The Rust CLI can also be built on Windows and Linux with `cargo build --release --bin openboard`
from `core/`. There is no supported Windows or Linux app yet: use `--store <path>` or
`OPENBOARD_STORE` to point the CLI at an existing store. See [AGENTS.md](AGENTS.md) for
platform default paths.

To try the prototype on macOS with a test store, run
`cd desktop && OPENBOARD_STORE=/tmp/openboard-test/OpenBoard.sqlite cargo run --locked`.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
