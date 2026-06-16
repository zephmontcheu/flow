"""
BDD-style tests for Projects, Agents, and Skills API endpoints.

Structure follows Given/When/Then naming using class-based describe blocks:
  class DescribeXEndpoint:
      def test_given_context_when_action_then_outcome(...)
"""
from __future__ import annotations

import json
from collections.abc import Generator
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from src.core.database import get_session
from src.main import app
from src.models.db_models import Agent, Project, Workflow
from src.workflows.engine import WorkflowStatus


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(name="db_engine")
def db_engine_fixture():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SQLModel.metadata.create_all(engine)
    yield engine
    SQLModel.metadata.drop_all(engine)


@pytest.fixture(name="session")
def session_fixture(db_engine) -> Generator[Session, None, None]:
    with Session(db_engine) as s:
        yield s


@pytest.fixture(name="client")
def client_fixture(db_engine) -> Generator[TestClient, None, None]:
    def override_get_session() -> Generator[Session, None, None]:
        with Session(db_engine) as s:
            yield s

    app.dependency_overrides[get_session] = override_get_session
    with TestClient(app, raise_server_exceptions=True) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _create_project(client: TestClient, name: str = "Test Project", description: str = "A test project", status: str = "Active") -> dict:
    resp = client.post(
        "/api/v1/projects",
        json={"name": name, "description": description, "status": status},
    )
    assert resp.status_code == 201
    return resp.json()


def _create_agent(client: TestClient, name: str = "Test Agent") -> dict:
    resp = client.post(
        "/api/v1/agents",
        json={
            "name": name,
            "system_prompt": "You are a test agent.",
            "creativity": 5,
            "autonomous_level": 3,
            "llm_vendor": "OpenAI",
            "llm_model": "gpt-4",
            "skills": ["coding", "planning"],
        },
    )
    assert resp.status_code == 201
    return resp.json()


# ===========================================================================
# PROJECTS — CRUD
# ===========================================================================


class DescribeProjectsListEndpoint:
    """GET /api/v1/projects"""

    def test_given_no_projects_when_list_requested_then_returns_empty_array(
        self, client: TestClient
    ) -> None:
        response = client.get("/api/v1/projects")
        assert response.status_code == 200
        assert response.json() == []

    def test_given_one_project_exists_when_list_requested_then_returns_it(
        self, client: TestClient
    ) -> None:
        _create_project(client, name="Alpha")
        response = client.get("/api/v1/projects")
        assert response.status_code == 200
        projects = response.json()
        assert len(projects) == 1
        assert projects[0]["name"] == "Alpha"

    def test_given_multiple_projects_when_list_requested_then_returns_all(
        self, client: TestClient
    ) -> None:
        _create_project(client, name="Alpha")
        _create_project(client, name="Beta")
        _create_project(client, name="Gamma")
        response = client.get("/api/v1/projects")
        assert response.status_code == 200
        assert len(response.json()) == 3


class DescribeProjectCreateEndpoint:
    """POST /api/v1/projects"""

    def test_given_valid_data_when_project_created_then_returns_201_with_fields(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/projects",
            json={"name": "My Project", "description": "My desc", "status": "Active"},
        )
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "My Project"
        assert data["description"] == "My desc"
        assert data["status"] == "Active"
        assert "id" in data
        assert "created_at" in data
        assert "updated_at" in data

    def test_given_valid_data_with_paused_status_when_created_then_status_is_preserved(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/projects",
            json={"name": "Paused Project", "description": "Paused", "status": "Paused"},
        )
        assert response.status_code == 201
        assert response.json()["status"] == "Paused"

    def test_given_missing_name_when_project_created_then_returns_422(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/projects",
            json={"description": "No name"},
        )
        assert response.status_code == 422

    def test_given_empty_payload_when_project_created_then_returns_422(
        self, client: TestClient
    ) -> None:
        response = client.post("/api/v1/projects", json={})
        assert response.status_code == 422


class DescribeProjectUpdateEndpoint:
    """PUT /api/v1/projects/{project_id}"""

    def test_given_existing_project_when_name_updated_then_returns_new_name(
        self, client: TestClient
    ) -> None:
        project = _create_project(client, name="Old Name")
        response = client.put(
            f"/api/v1/projects/{project['id']}",
            json={"name": "New Name"},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "New Name"

    def test_given_existing_project_when_description_updated_then_returns_new_description(
        self, client: TestClient
    ) -> None:
        project = _create_project(client)
        response = client.put(
            f"/api/v1/projects/{project['id']}",
            json={"description": "Updated description"},
        )
        assert response.status_code == 200
        assert response.json()["description"] == "Updated description"

    def test_given_existing_project_when_status_updated_then_returns_new_status(
        self, client: TestClient
    ) -> None:
        project = _create_project(client, status="Active")
        response = client.put(
            f"/api/v1/projects/{project['id']}",
            json={"status": "Finished"},
        )
        assert response.status_code == 200
        assert response.json()["status"] == "Finished"

    def test_given_existing_project_when_partial_update_then_unchanged_fields_preserved(
        self, client: TestClient
    ) -> None:
        project = _create_project(client, name="Original", description="Original desc")
        response = client.put(
            f"/api/v1/projects/{project['id']}",
            json={"name": "Changed"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Changed"
        assert data["description"] == "Original desc"

    def test_given_nonexistent_project_when_update_requested_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.put(
            "/api/v1/projects/nonexistent-uuid",
            json={"name": "Ghost"},
        )
        assert response.status_code == 404


class DescribeProjectDeleteEndpoint:
    """DELETE /api/v1/projects/{project_id}"""

    def test_given_existing_project_when_deleted_then_returns_204(
        self, client: TestClient
    ) -> None:
        project = _create_project(client)
        response = client.delete(f"/api/v1/projects/{project['id']}")
        assert response.status_code == 204

    def test_given_existing_project_when_deleted_then_no_longer_in_list(
        self, client: TestClient
    ) -> None:
        project = _create_project(client, name="To Delete")
        client.delete(f"/api/v1/projects/{project['id']}")
        projects = client.get("/api/v1/projects").json()
        assert all(p["id"] != project["id"] for p in projects)

    def test_given_nonexistent_project_when_deleted_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.delete("/api/v1/projects/nonexistent-uuid")
        assert response.status_code == 404


# ===========================================================================
# PROJECT TASKS
# ===========================================================================


class DescribeProjectTaskEndpoint:
    """POST /api/v1/projects/{project_id}/tasks"""

    def test_given_existing_project_when_task_submitted_then_returns_task_id_and_response(
        self, client: TestClient
    ) -> None:
        project = _create_project(client)

        mock_agent = MagicMock()
        mock_agent.run.return_value = {"response": "AI completed the task"}

        with patch("src.api.router.TaskAgent", return_value=mock_agent):
            response = client.post(
                f"/api/v1/projects/{project['id']}/tasks",
                json={"prompt": "Do something useful", "llm_model": "gpt-4"},
            )

        assert response.status_code == 200
        data = response.json()
        assert "task_id" in data
        assert data["response"] == "AI completed the task"

    def test_given_agent_raises_when_task_submitted_then_returns_error_response(
        self, client: TestClient
    ) -> None:
        project = _create_project(client)

        mock_agent = MagicMock()
        mock_agent.run.side_effect = RuntimeError("LLM is down")

        with patch("src.api.router.TaskAgent", return_value=mock_agent):
            response = client.post(
                f"/api/v1/projects/{project['id']}/tasks",
                json={"prompt": "Do something", "llm_model": "gpt-4"},
            )

        assert response.status_code == 200
        data = response.json()
        assert "Error" in data["response"]

    def test_given_nonexistent_project_when_task_submitted_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/projects/nonexistent-uuid/tasks",
            json={"prompt": "Do something", "llm_model": "gpt-4"},
        )
        assert response.status_code == 404


# ===========================================================================
# AGENTS — CRUD (gaps in coverage)
# ===========================================================================


class DescribeAgentGetByIdEndpoint:
    """GET /api/v1/agents/{agent_id}"""

    def test_given_existing_agent_when_get_by_id_then_returns_agent_fields(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client, name="Fetch Me")
        response = client.get(f"/api/v1/agents/{agent['id']}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == agent["id"]
        assert data["name"] == "Fetch Me"
        assert data["llm_vendor"] == "OpenAI"
        assert isinstance(data["skills"], list)

    def test_given_nonexistent_agent_when_get_by_id_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.get("/api/v1/agents/nonexistent-uuid")
        assert response.status_code == 404


class DescribeAgentUpdateEndpoint:
    """PUT /api/v1/agents/{agent_id}"""

    def test_given_existing_agent_when_updated_then_returns_new_fields(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client, name="Old Agent")
        response = client.put(
            f"/api/v1/agents/{agent['id']}",
            json={
                "name": "Updated Agent",
                "system_prompt": "New prompt",
                "creativity": 8,
                "autonomous_level": 7,
                "llm_vendor": "Anthropic",
                "llm_model": "claude-3-5-sonnet",
                "skills": ["research"],
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "Updated Agent"
        assert data["system_prompt"] == "New prompt"
        assert data["creativity"] == 8
        assert data["llm_vendor"] == "Anthropic"
        assert "research" in data["skills"]

    def test_given_name_unchanged_when_updated_then_no_conflict(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client, name="Same Name Agent")
        response = client.put(
            f"/api/v1/agents/{agent['id']}",
            json={
                "name": "Same Name Agent",  # same name, should be fine
                "system_prompt": "New prompt",
                "creativity": 3,
                "autonomous_level": 3,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        assert response.status_code == 200

    def test_given_duplicate_name_when_agent_updated_then_returns_409(
        self, client: TestClient
    ) -> None:
        _create_agent(client, name="Alpha Agent")
        beta = _create_agent(client, name="Beta Agent")
        response = client.put(
            f"/api/v1/agents/{beta['id']}",
            json={
                "name": "Alpha Agent",  # name collision
                "system_prompt": "prompt",
                "creativity": 5,
                "autonomous_level": 5,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        assert response.status_code == 409

    def test_given_nonexistent_agent_when_update_requested_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.put(
            "/api/v1/agents/nonexistent-uuid",
            json={
                "name": "Ghost",
                "system_prompt": "prompt",
                "creativity": 5,
                "autonomous_level": 5,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        assert response.status_code == 404


class DescribeAgentDeleteEndpoint:
    """DELETE /api/v1/agents/{agent_id}"""

    def test_given_existing_agent_when_deleted_then_returns_204(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client)
        response = client.delete(f"/api/v1/agents/{agent['id']}")
        assert response.status_code == 204

    def test_given_deleted_agent_when_get_by_id_then_returns_404(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client)
        client.delete(f"/api/v1/agents/{agent['id']}")
        response = client.get(f"/api/v1/agents/{agent['id']}")
        assert response.status_code == 404

    def test_given_nonexistent_agent_when_deleted_then_returns_404(
        self, client: TestClient
    ) -> None:
        response = client.delete("/api/v1/agents/nonexistent-uuid")
        assert response.status_code == 404

    def test_given_agent_with_linked_workflows_when_deleted_then_workflows_remain_but_unlinked(
        self, client: TestClient, session: Session
    ) -> None:
        agent = _create_agent(client)

        workflow = Workflow(
            spec_path="spec.md",
            status=WorkflowStatus.PENDING,
            type="fix_bug",
            agent_id=agent["id"],
        )
        session.add(workflow)
        session.commit()
        session.refresh(workflow)

        response = client.delete(f"/api/v1/agents/{agent['id']}")
        assert response.status_code == 204

        # Workflow must still exist, but agent_id must be None
        session.refresh(workflow)
        assert workflow.agent_id is None


class DescribeAgentWorkflowsEndpoint:
    """GET /api/v1/agents/{agent_id}/workflows"""

    def test_given_agent_with_no_workflows_when_queried_then_returns_empty_list(
        self, client: TestClient
    ) -> None:
        agent = _create_agent(client)
        response = client.get(f"/api/v1/agents/{agent['id']}/workflows")
        assert response.status_code == 200
        assert response.json() == []

    def test_given_agent_with_workflows_when_queried_then_returns_them(
        self, client: TestClient, session: Session
    ) -> None:
        agent = _create_agent(client)

        for wf_type in ("fix_bug", "refactor"):
            wf = Workflow(
                spec_path="spec.md",
                status=WorkflowStatus.PENDING,
                type=wf_type,
                agent_id=agent["id"],
            )
            session.add(wf)
        session.commit()

        response = client.get(f"/api/v1/agents/{agent['id']}/workflows")
        assert response.status_code == 200
        workflows = response.json()
        assert len(workflows) == 2
        types = {w["type"] for w in workflows}
        assert "fix_bug" in types
        assert "refactor" in types

    def test_given_agent_workflows_response_includes_steps_field(
        self, client: TestClient, session: Session
    ) -> None:
        agent = _create_agent(client)
        wf = Workflow(
            spec_path="spec.md",
            status=WorkflowStatus.PENDING,
            type="fix_bug",
            agent_id=agent["id"],
        )
        session.add(wf)
        session.commit()

        response = client.get(f"/api/v1/agents/{agent['id']}/workflows")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert "steps" in data[0]
        assert data[0]["steps"] == []


class DescribeAgentCreateUniqueName:
    """POST /api/v1/agents — name uniqueness"""

    def test_given_existing_agent_when_same_name_created_then_returns_409(
        self, client: TestClient
    ) -> None:
        _create_agent(client, name="Unique Agent")
        response = client.post(
            "/api/v1/agents",
            json={
                "name": "Unique Agent",
                "system_prompt": "prompt",
                "creativity": 5,
                "autonomous_level": 3,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        assert response.status_code == 409

    def test_given_different_names_when_two_agents_created_then_both_succeed(
        self, client: TestClient
    ) -> None:
        r1 = client.post(
            "/api/v1/agents",
            json={
                "name": "Agent One",
                "system_prompt": "p",
                "creativity": 5,
                "autonomous_level": 5,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        r2 = client.post(
            "/api/v1/agents",
            json={
                "name": "Agent Two",
                "system_prompt": "p",
                "creativity": 5,
                "autonomous_level": 5,
                "llm_vendor": "OpenAI",
                "llm_model": "gpt-4",
                "skills": [],
            },
        )
        assert r1.status_code == 201
        assert r2.status_code == 201


# ===========================================================================
# SKILLS
# ===========================================================================


class DescribeSkillsRefactorEndpoint:
    """POST /api/v1/skills/refactor"""

    def test_given_text_input_when_refactor_called_then_returns_200_with_refactored_text(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/skills/refactor",
            json={"text": "do this task"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "refactored_text" in data
        assert "do this task" in data["refactored_text"]

    def test_given_empty_text_when_refactor_called_then_returns_200(
        self, client: TestClient
    ) -> None:
        response = client.post(
            "/api/v1/skills/refactor",
            json={"text": ""},
        )
        assert response.status_code == 200
        assert "refactored_text" in response.json()

    def test_given_missing_text_field_when_refactor_called_then_returns_422(
        self, client: TestClient
    ) -> None:
        response = client.post("/api/v1/skills/refactor", json={})
        assert response.status_code == 422
