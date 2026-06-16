import hashlib
from datetime import datetime
import hmac
import json
import logging
from typing import Annotated, Any

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import Session, select

from src.core.config import settings
from src.core.database import get_session
from src.models.db_models import Agent, Project, ProjectTask, RepositoryConfig, Workflow, WorkflowStep, AgentTask, Skill
from src.workflows.engine import WorkflowEngine, WorkflowStatus
from src.agents.base import BaseAgent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1")

SessionDep = Annotated[Session, Depends(get_session)]


class WorkflowTriggerRequest(BaseModel):
    repository_id: str | None = None
    agent_id: str | None = None
    workflow_type: str
    spec_file_path: str


class WorkflowTriggerResponse(BaseModel):
    id: str
    status: str
    type: str
    spec_path: str
    repo_id: str | None


class WorkflowStepResponse(BaseModel):
    id: str
    title: str
    status: str
    agent_id: str | None


class WorkflowStatusResponse(BaseModel):
    id: str
    status: str
    type: str
    spec_path: str
    steps: list[WorkflowStepResponse]


class AgentCreateRequest(BaseModel):
    name: str
    system_prompt: str
    creativity: int
    autonomous_level: int
    llm_vendor: str
    llm_model: str
    skills: list[str]


class SkillResponse(BaseModel):
    id: str
    name: str
    description: str | None
    is_predefined: bool
    user_id: str | None


class SkillCreateRequest(BaseModel):
    name: str
    description: str | None = None
    is_predefined: bool = False
    user_id: str | None = None


class AgentResponse(BaseModel):
    id: str
    name: str
    system_prompt: str
    creativity: int
    autonomous_level: int
    llm_vendor: str
    llm_model: str
    skills: list[str]


class RepositoryCreateRequest(BaseModel):
    url: str
    branch: str
    local_path: str


class RepositoryResponse(BaseModel):
    id: str
    url: str
    local_path: str
    branch: str


class WebhookResponse(BaseModel):
    workflow_id: str
    message: str


def _verify_github_signature(payload: bytes, signature: str | None) -> bool:
    secret = settings.GITHUB_WEBHOOK_SECRET
    if not secret:
        return True
    if not signature:
        return False
    expected = "sha256=" + hmac.new(
        secret.encode(), payload, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def _run_workflow_background(workflow_id: str, session: Session) -> None:
    try:
        engine = WorkflowEngine(session=session)
        engine.run(workflow_id)
    except Exception:
        logger.exception("Background workflow %s failed", workflow_id)


@router.post("/webhooks/github", response_model=WebhookResponse, status_code=202)
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    session: SessionDep,
    x_hub_signature_256: str | None = Header(default=None),
) -> WebhookResponse:
    payload = await request.body()

    if not _verify_github_signature(payload, x_hub_signature_256):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    body: dict[str, Any] = await request.json()
    event = request.headers.get("X-GitHub-Event", "")

    if event not in ("pull_request", "push"):
        return WebhookResponse(workflow_id="", message=f"Event '{event}' ignored")

    repo_url: str = (
        body.get("repository", {}).get("clone_url", "")
        or body.get("repository", {}).get("html_url", "")
    )
    spec_path = body.get("spec_path", "spec.md")

    repo_config = session.exec(
        select(RepositoryConfig).where(RepositoryConfig.url == repo_url)
    ).first()

    workflow = Workflow(
        repo_id=repo_config.id if repo_config else None,
        spec_path=spec_path,
        status=WorkflowStatus.PENDING,
        type="fix_bug" if event == "push" else "full_sdd",
    )
    session.add(workflow)
    session.commit()
    session.refresh(workflow)

    background_tasks.add_task(_run_workflow_background, workflow.id, session)

    return WebhookResponse(
        workflow_id=workflow.id,
        message="Workflow initiated",
    )


@router.post(
    "/workflows/trigger",
    response_model=WorkflowTriggerResponse,
    status_code=201,
)
def trigger_workflow(
    body: WorkflowTriggerRequest,
    background_tasks: BackgroundTasks,
    session: SessionDep,
) -> WorkflowTriggerResponse:
    if body.workflow_type not in ("full_sdd", "fix_bug", "refactor", "custom_task"):
        raise HTTPException(
            status_code=422,
            detail=f"Invalid workflow_type '{body.workflow_type}'",
        )

    if body.repository_id:
        repo = session.get(RepositoryConfig, body.repository_id)
        if repo is None:
            raise HTTPException(
                status_code=404,
                detail=f"Repository '{body.repository_id}' not found",
            )

    workflow = Workflow(
        repo_id=body.repository_id,
        agent_id=body.agent_id,
        spec_path=body.spec_file_path,
        status=WorkflowStatus.PENDING,
        type=body.workflow_type,
    )
    session.add(workflow)
    session.commit()
    session.refresh(workflow)

    background_tasks.add_task(_run_workflow_background, workflow.id, session)

    return WorkflowTriggerResponse(
        id=workflow.id,
        status=workflow.status,
        type=workflow.type,
        spec_path=workflow.spec_path,
        repo_id=workflow.repo_id,
    )


@router.get("/workflows/{workflow_id}", response_model=WorkflowStatusResponse)
def get_workflow_status(
    workflow_id: str, session: SessionDep
) -> WorkflowStatusResponse:
    workflow = session.get(Workflow, workflow_id)
    if workflow is None:
        raise HTTPException(
            status_code=404, detail=f"Workflow '{workflow_id}' not found"
        )

    steps = session.exec(
        select(WorkflowStep).where(WorkflowStep.workflow_id == workflow_id)
    ).all()

    return WorkflowStatusResponse(
        id=workflow.id,
        status=workflow.status,
        type=workflow.type,
        spec_path=workflow.spec_path,
        steps=[
            WorkflowStepResponse(
                id=s.id,
                title=s.title,
                status=s.status,
                agent_id=s.agent_id,
            )
            for s in steps
        ],
    )


@router.post("/repositories", response_model=RepositoryResponse, status_code=201)
def create_repository(
    body: RepositoryCreateRequest, session: SessionDep
) -> RepositoryResponse:
    repo = RepositoryConfig(
        url=body.url,
        local_path=body.local_path,
        branch=body.branch,
    )
    session.add(repo)
    session.commit()
    session.refresh(repo)

    return RepositoryResponse(
        id=repo.id,
        url=repo.url,
        local_path=repo.local_path,
        branch=repo.branch,
    )


@router.get("/repositories", response_model=list[RepositoryResponse])
def list_repositories(session: SessionDep) -> list[RepositoryResponse]:
    repos = session.exec(select(RepositoryConfig)).all()
    return [
        RepositoryResponse(
            id=r.id,
            url=r.url,
            local_path=r.local_path,
            branch=r.branch,
        )
        for r in repos
    ]


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest, session: SessionDep
) -> AgentResponse:
    existing_agent = session.exec(select(Agent).where(Agent.name == body.name)).first()
    if existing_agent:
        raise HTTPException(status_code=409, detail=f"An agent with the name '{body.name}' already exists.")

    agent = Agent(
        name=body.name,
        system_prompt=body.system_prompt,
        creativity=body.creativity,
        autonomous_level=body.autonomous_level,
        llm_vendor=body.llm_vendor,
        llm_model=body.llm_model,
        skills=json.dumps(body.skills),
    )
    session.add(agent)
    session.commit()
    session.refresh(agent)

    return AgentResponse(
        id=agent.id,
        name=agent.name,
        system_prompt=agent.system_prompt,
        creativity=agent.creativity,
        autonomous_level=agent.autonomous_level,
        llm_vendor=agent.llm_vendor,
        llm_model=agent.llm_model,
        skills=json.loads(agent.skills),
    )


@router.get("/agents", response_model=list[AgentResponse])
def list_agents(session: SessionDep) -> list[AgentResponse]:
    agents = session.exec(select(Agent)).all()
    return [
        AgentResponse(
            id=a.id,
            name=a.name,
            system_prompt=a.system_prompt,
            creativity=a.creativity,
            autonomous_level=a.autonomous_level,
            llm_vendor=a.llm_vendor,
            llm_model=a.llm_model,
            skills=json.loads(a.skills),
        )
        for a in agents
    ]


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, session: SessionDep):
    agent = session.get(Agent, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
        
    # Unlink agent from any workflows to satisfy foreign key constraint
    workflows = session.exec(select(Workflow).where(Workflow.agent_id == agent_id)).all()
    for wf in workflows:
        wf.agent_id = None
        session.add(wf)
        
    session.delete(agent)
    session.commit()
    return None


@router.get("/skills", response_model=list[SkillResponse])
def list_skills(session: SessionDep) -> list[SkillResponse]:
    skills = session.exec(select(Skill)).all()
    return [
        SkillResponse(
            id=skill.id,
            name=skill.name,
            description=skill.description,
            is_predefined=skill.is_predefined,
            user_id=skill.user_id,
        )
        for skill in skills
    ]


@router.post("/skills", response_model=SkillResponse, status_code=201)
def create_skill(body: SkillCreateRequest, session: SessionDep) -> SkillResponse:
    # Check if a skill with this name already exists
    existing_skill = session.exec(select(Skill).where(Skill.name == body.name)).first()
    if existing_skill:
        raise HTTPException(status_code=400, detail="A skill with this name already exists")
        
    skill = Skill(
        name=body.name,
        description=body.description,
        is_predefined=body.is_predefined,
        user_id=body.user_id,
    )
    session.add(skill)
    session.commit()
    session.refresh(skill)
    return SkillResponse(
        id=skill.id,
        name=skill.name,
        description=skill.description,
        is_predefined=skill.is_predefined,
        user_id=skill.user_id,
    )


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, session: SessionDep) -> AgentResponse:
    agent = session.get(Agent, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return AgentResponse(
        id=agent.id,
        name=agent.name,
        system_prompt=agent.system_prompt,
        creativity=agent.creativity,
        autonomous_level=agent.autonomous_level,
        llm_vendor=agent.llm_vendor,
        llm_model=agent.llm_model,
        skills=json.loads(agent.skills) if agent.skills else [],
    )


@router.get("/agents/{agent_id}/workflows", response_model=list[WorkflowStatusResponse])
def get_agent_workflows(agent_id: str, session: SessionDep) -> list[WorkflowStatusResponse]:
    workflows = session.exec(
        select(Workflow).where(Workflow.agent_id == agent_id)
    ).all()
    
    response = []
    for workflow in workflows:
        steps = session.exec(
            select(WorkflowStep).where(WorkflowStep.workflow_id == workflow.id)
        ).all()
        response.append(WorkflowStatusResponse(
            id=workflow.id,
            status=workflow.status,
            type=workflow.type,
            spec_path=workflow.spec_path,
            steps=[
                WorkflowStepResponse(
                    id=s.id,
                    title=s.title,
                    status=s.status,
                    agent_id=s.agent_id,
                )
                for s in steps
            ],
        ))
    return response


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str, body: AgentCreateRequest, session: SessionDep
) -> AgentResponse:
    agent = session.get(Agent, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    # Check for name uniqueness if name is changed
    if agent.name != body.name:
        existing_agent = session.exec(select(Agent).where(Agent.name == body.name)).first()
        if existing_agent:
            raise HTTPException(status_code=409, detail=f"An agent with the name '{body.name}' already exists.")

    agent.name = body.name
    agent.system_prompt = body.system_prompt
    agent.creativity = body.creativity
    agent.autonomous_level = body.autonomous_level
    agent.llm_vendor = body.llm_vendor
    agent.llm_model = body.llm_model
    agent.skills = json.dumps(body.skills)

    session.add(agent)
    session.commit()
    session.refresh(agent)

    return AgentResponse(
        id=agent.id,
        name=agent.name,
        system_prompt=agent.system_prompt,
        creativity=agent.creativity,
        autonomous_level=agent.autonomous_level,
        llm_vendor=agent.llm_vendor,
        llm_model=agent.llm_model,
        skills=json.loads(agent.skills),
    )


class ProjectCreateRequest(BaseModel):
    name: str
    description: str | None = None
    status: str = "Active"

class ProjectUpdateRequest(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: str | None = None
    status: str
    created_at: datetime
    updated_at: datetime

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, session: SessionDep) -> ProjectResponse:
    project = Project(
        name=body.name,
        description=body.description,
        status=body.status,
    )
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@router.get("/projects", response_model=list[ProjectResponse])
def list_projects(session: SessionDep) -> list[ProjectResponse]:
    projects = session.exec(select(Project)).all()
    return projects

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, session: SessionDep) -> ProjectResponse:
    project = session.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if body.name is not None:
        project.name = body.name
    if body.description is not None:
        project.description = body.description
    if body.status is not None:
        project.status = body.status
    project.updated_at = datetime.utcnow()
    
    session.add(project)
    session.commit()
    session.refresh(project)
    return project

@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, session: SessionDep):
    project = session.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    tasks = session.exec(select(ProjectTask).where(ProjectTask.project_id == project_id)).all()
    for task in tasks:
        session.delete(task)
        
    session.delete(project)
    try:
        session.commit()
    except Exception as e:
        session.rollback()
        raise HTTPException(status_code=500, detail="Failed to delete project")
    return None

class ProjectTaskRequest(BaseModel):
    prompt: str
    llm_model: str

class ProjectTaskResponse(BaseModel):
    task_id: str
    response: str

class TaskAgent(BaseAgent):
    def run(self, input_data: dict[str, Any]) -> dict[str, Any]:
        prompt = input_data.get("prompt", "")
        system_prompt = "You are a helpful AI assistant executing an initial project task."
        response = self._call_llm(system_prompt, prompt)
        return {"response": response}

@router.post("/projects/{project_id}/tasks", response_model=ProjectTaskResponse)
def run_project_task(project_id: str, body: ProjectTaskRequest, session: SessionDep) -> ProjectTaskResponse:
    project = session.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Create task as pending
    task = ProjectTask(
        project_id=project.id,
        title="Automated Task",
        description=body.prompt,
        status="Pending",
        created_at=datetime.utcnow()
    )
    session.add(task)
    session.commit()
    session.refresh(task)

    agent = TaskAgent(model_name=body.llm_model, temperature=0.7)
    
    try:
        result = agent.run({"prompt": body.prompt})
        response_text = result.get("response", "")
        task.response = response_text
        task.status = "Completed"
    except Exception as e:
        logger.exception("Failed to run task agent")
        task.response = f"Error: {str(e)}"
        task.status = "Failed"
        response_text = task.response

    session.add(task)
    session.commit()
    session.refresh(task)

    return ProjectTaskResponse(task_id=task.id, response=response_text)


class RefactorSkillRequest(BaseModel):
    text: str

class RefactorSkillResponse(BaseModel):
    refactored_text: str

@router.post("/skills/refactor", response_model=RefactorSkillResponse)
def refactor_skill(body: RefactorSkillRequest) -> RefactorSkillResponse:
    # Simulate an AI refactoring (mocking it for now)
    # In a real scenario, we would call an LLM here.
    refactored = f"Refactored: {body.text}\n\n(Enhanced with advanced instructions and structured format for optimal agent execution.)"
    return RefactorSkillResponse(refactored_text=refactored)
