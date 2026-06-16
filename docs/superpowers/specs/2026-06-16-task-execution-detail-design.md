# Task Execution Detail Page Specification

## Overview
Implementation of the task execution detail page based on the `design/task_execution_detail.html` mockup. The page will dynamically display the progress, logs, and final response of a specific `ProjectTask`.

## 1. Backend Modifications (API & DB)

### 1.1 Database Schema (`src/models/db_models.py`)
Update the `ProjectTask` model to support the new features displayed in the UI:
- Add a `logs` field (String) to store the raw execution logs.
- Add a `steps` field (JSON/String) to store the timeline sequence of the task (e.g., "Trigger", "Data Scraper", "Market Analyst").

### 1.2 API Endpoint (`src/api/router.py`)
- Create a new GET endpoint `GET /projects/{project_id}/tasks/{task_id}`.
- This endpoint will query the database for the corresponding `ProjectTask` and return its full details, including the newly added `logs` and `steps` fields.

## 2. Frontend Implementation

### 2.1 Route & Layout
- **Path:** `frontend/src/app/projects/[projectId]/[taskId]/page.tsx`
- **Layout Inheritance:** Automatically inherits the left `SideNavBar` from `frontend/src/app/projects/layout.tsx`.

### 2.2 Components
Create the following UI components within the page (or extracted if reusable), strictly following the classes and styling from the provided HTML design:

1. **TopAppBar:** Includes the search bar, notifications, settings, and user avatar.
2. **Page Header:**
   - "Back to Workflows" link pointing to `/projects/[projectId]`.
   - Task Title, ID, and formatting for "Started At".
   - Status badge (e.g., "SUCCESS" in emerald green).
3. **Flow Timeline:**
   - Horizontal pipeline visualization reading from the `steps` data.
4. **Execution Logs Console:**
   - Terminal-like window (`console-bg`) rendering the `logs` data.
   - Requires scrollable container (`overflow-y-auto`).
5. **Output Preview Panel:**
   - Glassmorphism card displaying the `response` data from the backend.

## 3. Data Flow
1. Page loads `projectId` and `taskId` from URL parameters.
2. Server/Client component fetches data from `GET /projects/{project_id}/tasks/{task_id}`.
3. The page renders the components passing down the data (Title, Status, Timeline Steps, Logs, Response).

## 4. Error Handling
- If the API returns a 404 (Task not found), display a standard "Not Found" state.
- Fallbacks for empty logs or missing steps to prevent UI breaks.
