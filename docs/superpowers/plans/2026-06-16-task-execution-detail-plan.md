# Implementation Plan: Task Execution Detail Page

## Context
Implementing the Task Execution Detail page for Zephflow based on the design spec at `docs/superpowers/specs/2026-06-16-task-execution-detail-design.md`.

## Task 1: Backend Database Schema Update
- Update `ProjectTask` model in `src/models/db_models.py` to include `logs` (String, nullable) and `steps` (String, nullable) fields.
- Ensure the SQLite schema is modified accordingly (if Alembic is not set up, just modify the model; the DB might be recreated or `alter_table.py` can be used).

## Task 2: Backend API Endpoint
- Update `ProjectTaskResponse` schema in `src/api/router.py` to include `logs` and `steps`.
- Add a new GET endpoint `@router.get("/projects/{project_id}/tasks/{task_id}", response_model=ProjectTaskResponse)` in `src/api/router.py` that fetches the `ProjectTask`. Return 404 if not found.

## Task 3: Frontend Route Setup and TopAppBar
- Create `frontend/src/app/projects/[projectId]/[taskId]/page.tsx`.
- Copy over the TopAppBar markup from `design/task_execution_detail.html` (search, notifications, settings, avatar) and adapt it into a React component `TopAppBar`.
- Implement the "Back to Workflows" header section (Title, ID, Status, Date) inside the page.

## Task 4: Frontend Timeline and Console Components
- Inside the same page, implement the Flow Timeline component based on the HTML mockup. It should accept `steps` data.
- Implement the Execution Logs Console component based on the HTML mockup. It should accept `logs` data.
- Implement the Final Output preview section based on the HTML mockup. It should accept the `response` data.

## Task 5: Frontend Data Fetching Integration
- Update `page.tsx` to fetch the data from the backend endpoint `http://localhost:8000/projects/[projectId]/tasks/[taskId]`.
- Map the fetched `logs`, `steps`, `status`, and `response` to the UI components created in Tasks 3 and 4.
- Handle loading and error states appropriately.
