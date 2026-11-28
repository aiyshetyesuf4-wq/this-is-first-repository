# Erkab Student Registration & Management

A complete, responsive browser-based student registration and management dashboard built for beginner practical training.

## Technologies

- HTML5
- CSS3
- JavaScript ES6+
- Browser LocalStorage
- Live Server
- Git and GitHub

## Main Features

- Responsive dashboard with dynamic student statistics
- Student registration and editing
- Student detail modal
- Student deletion with confirmation
- Search by name, email or student ID
- Department and status filters
- Active and inactive status badges
- Empty states and accessible notifications
- Mobile navigation
- Browser persistence with LocalStorage

## Project Structure

```text
student-rigistration-app/
├── index.html
├── README.md
├── .gitignore
└── assets/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Setup

1. Install Visual Studio Code.
2. Install the **Live Server** extension.
3. Open the `student-rigistration-app` folder in VS Code.
4. Open `index.html`.
5. Click **Go Live** in the VS Code status bar or use **Open with Live Server**.
6. Use the address Live Server displays, usually `http://127.0.0.1:5500`.

## How the Files Work Together

- `index.html` provides the semantic structure and interface controls.
- `assets/css/style.css` controls layout, colors, responsive behavior and visual states.
- `assets/js/app.js` loads and saves records, validates the form, updates the table and handles navigation and dialogs.

## LocalStorage

The application uses the key `studentManagementData`. Each data change writes the complete student array to browser storage. Loading the page reads that array and displays the saved records. Invalid JSON is handled safely, and duplicate stored IDs are removed.

LocalStorage is browser-specific. Clearing browser data deletes the records. LocalStorage is not encrypted and is not a secure production database.

## Manual Testing

1. Open the application with Live Server and confirm all assets load.
2. Submit the empty form and inspect field validation.
3. Register a valid student.
4. Confirm the student appears in the directory and updates the statistics.
5. Search by name, email and student ID.
6. Filter by department and status.
7. Open the student details modal.
8. Edit the student and preserve its original ID.
9. Try an existing email address.
10. Delete the student using the confirmation dialog.
11. Refresh the browser and verify persistence.
12. Test desktop, tablet and mobile layouts.
13. Inspect the browser Console and Network tabs for errors.

## Current Limitations

- Data is stored in one browser only; there is no shared cloud database.
- The app has no authentication or server-side authorization.
- Data should not be considered secure or suitable for sensitive production records.
- Clearing browser storage permanently removes demonstration records.

## Git and GitHub Publishing

Run these commands from the project folder only after explicitly deciding to publish:

```bash
git init
git add .
git commit -m "Create student registration management app"
git branch -M main
git remote add origin <your-github-repository-url>
git push -u origin main
```

Create the GitHub repository separately on GitHub, then replace `<your-github-repository-url>` with its HTTPS URL.
