# FocusBoard

FocusBoard is a local-first productivity app for managing tasks and staying focused. It runs in your browser and keeps your data on your device.

## Features

- **Task management** – Add, edit, delete, and organize tasks with status, priority, due date, project, and notes.
- **Board + list views** – Switch between a kanban-style board (To do / In progress / Done) and a table list.
- **Filters & sorting** – Search tasks and filter by project, priority, or sort by newest/due date/priority.
- **Project overview** – See projects and how many open tasks each one has.
- **Focus timer** – Built-in focus/short break/long break timer.
- **Scratchpad** – Quick notes area saved locally.
- **Import/export** – Export your board to JSON and import it back.
- **Local-only** – No account, no upload. Data is saved in LocalStorage.
- **Offline-ready** – Includes a basic manifest and service worker.
- **Dark/light mode**.

## How to use

1. Open `index.html` in a browser (or visit the GitHub Pages site).
2. Add tasks with a project, priority, and due date.
3. Move tasks across To do / In progress / Done.
4. Use the focus timer when you’re ready to work.

## Run locally

No build step required. Open `index.html` in a modern browser.

## Project structure

```text
FocusBoard/
├── index.html      # App structure
├── styles.css      # Styling and themes
├── app.js          # Task/timer logic and UI behavior
├── favicon.svg     # Site icon
├── manifest.json   # PWA manifest
├── sw.js           # Simple offline cache
├── LICENSE         # MIT license
└── README.md
```

## License

This project is licensed under the [MIT License](LICENSE).
