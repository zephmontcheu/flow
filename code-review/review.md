# Change summary: Added agent and project models, CRUD endpoints, integrated custom agent workflows, and added CORS middleware.

## File: src/main.py
### L40: [CRITICAL] Starlette throws an AssertionError on startup when `allow_origins=["*"]` is combined with `allow_credentials=True`.

FastAPI/Starlette explicitly forbids using wildcard origins when credentials are allowed, as it is a major security risk. The application will fail to start.

Suggested change:
```python
 app.add_middleware(
     CORSMiddleware,
-    allow_origins=["*"],  # Allows all origins for development
+    allow_origins=["http://localhost:3000"],  # Replace with specific origins or use allow_origin_regex
     allow_credentials=True,
     allow_methods=["*"],  # Allows all methods
     allow_headers=["*"],  # Allows all headers
 )
```

## File: src/api/router.py
### L486: [HIGH] Deleting a project with existing tasks will cause a Foreign Key Constraint violation.

There is no cascade deletion or manual unlinking of `ProjectTask`s associated with the project. Deleting a project that has tasks will result in a 500 Internal Server Error due to an `IntegrityError`.

Suggested change:
```python
 @router.delete("/projects/{project_id}", status_code=204)
 def delete_project(project_id: str, session: SessionDep):
     project = session.get(Project, project_id)
     if not project:
         raise HTTPException(status_code=404, detail="Project not found")
+
+    for task in project.tasks:
+        session.delete(task)
+
     session.delete(project)
     session.commit()
     return None
```
