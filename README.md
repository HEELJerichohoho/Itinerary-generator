# Trip Planner

A static, client-side itinerary-of-travel generator designed for GitHub Pages.

## Features
- PAFCPIC organization header image supplied for this project
- Editable traveler and document details
- Add/remove travel movement rows
- Separate transportation, per diem, food allowance, and hotel accommodation amounts per row
- Automatic row totals and grand total in Philippine pesos
- A4 PDF export with a formal table, certification, and signature spaces
- Fixed approver: **BGen Fernando S Zabat (Ret), President**
- No login, database, backend, or browser storage

## Run locally
Open `index.html` in a modern browser. PDF generation loads jsPDF and jsPDF-AutoTable from CDN, so an internet connection is required when generating the PDF.

## Publish with GitHub Pages
1. Create a GitHub repository (for example, `trip-planner`).
2. Upload `index.html`, `styles.css`, `script.js`, and the complete `assets` folder.
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then save.
6. Wait for GitHub Pages to publish the site. Your website URL will be shown in the Pages settings.

## Important notes
- The form does not save entries. Refreshing or closing the page clears the current itinerary.
- The PDF header image is based on the one-page header PDF supplied by the user.
- Review the generated PDF before official submission. The exact page fit can vary depending on the number of travel rows and the browser's loaded PDF libraries.
- The website is a document generator, not an official approval or expense authorization system.
