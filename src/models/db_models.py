import uuid
from datetime import datetime
from typing import ClassVar

from sqlmodel import Field, Relationship, SQLModel

##Représente un agent IA (nom, prompt système, créativité, modèle LLM, compétences).
class Agent(SQLModel, table=True):
    __tablename__: ClassVar[str] = "agent"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str
    system_prompt: str
    creativity: int
    autonomous_level: int
    llm_vendor: str = Field(default="Google")
    llm_model: str = Field(default="Gemini 1.5 Pro")
    skills: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

##Représente une compétence (Skill) qu'un agent peut posséder
class Skill(SQLModel, table=True):
    __tablename__: ClassVar[str] = "skill"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str
    description: str | None = Field(default=None)
    is_predefined: bool = Field(default=False)
    user_id: str | None = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)


##onfiguration d'un dépôt de code (URL, branche, chemin local).
class RepositoryConfig(SQLModel, table=True):
    __tablename__: ClassVar[str] = "repository_config"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    url: str
    local_path: str
    branch: str

    workflows: list["Workflow"] = Relationship(back_populates="repository")

## Représente un flux de travail global exécuté sur un dépôt
class Workflow(SQLModel, table=True):
    __tablename__: ClassVar[str] = "workflow"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    repo_id: str | None = Field(default=None, foreign_key="repository_config.id")
    agent_id: str | None = Field(default=None, foreign_key="agent.id")
    spec_path: str
    status: str
    type: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    repository: RepositoryConfig | None = Relationship(back_populates="workflows")
    steps: list["WorkflowStep"] = Relationship(back_populates="workflow")

##Une étape spécifique au sein d'un workflow.
class WorkflowStep(SQLModel, table=True):
    __tablename__: ClassVar[str] = "workflow_step"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    workflow_id: str | None = Field(default=None, foreign_key="workflow.id")
    title: str
    status: str
    agent_id: str | None = Field(default=None)
    started_at: datetime | None = Field(default=None)
    completed_at: datetime | None = Field(default=None)

    workflow: Workflow | None = Relationship(back_populates="steps")
    agent_tasks: list["AgentTask"] = Relationship(back_populates="step")

##Une session isolée (ex: conteneur Docker) liée à l'exécution d'une tâche par l'agent.
class AgentTask(SQLModel, table=True):
    __tablename__: ClassVar[str] = "agent_task"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    step_id: str | None = Field(default=None, foreign_key="workflow_step.id")
    prompt: str
    response: str | None = Field(default=None)
    error_logs: str | None = Field(default=None)
    status: str

    step: WorkflowStep | None = Relationship(back_populates="agent_tasks")
    sandbox_sessions: list["SandboxSession"] = Relationship(back_populates="agent_task")


class SandboxSession(SQLModel, table=True):
    __tablename__: ClassVar[str] = "sandbox_session"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    task_id: str | None = Field(default=None, foreign_key="agent_task.id")
    container_id: str | None = Field(default=None)
    status: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    agent_task: AgentTask | None = Relationship(back_populates="sandbox_sessions")

## Représente un projet global
class Project(SQLModel, table=True):
    __tablename__: ClassVar[str] = "project"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    name: str
    description: str | None = Field(default=None)
    status: str = Field(default="Active")  # Active, Blocked, Paused, Finished
    efficiency: int | None = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    tasks: list["ProjectTask"] = Relationship(back_populates="project")

## Représente une tâche spécifique au sein d'un projet
class ProjectTask(SQLModel, table=True):
    __tablename__: ClassVar[str] = "project_task"

    id: str = Field(default_factory=lambda: str(uuid.uuid4()), primary_key=True)
    project_id: str | None = Field(default=None, foreign_key="project.id")
    title: str
    description: str | None = Field(default=None)
    response: str | None = Field(default=None)
    logs: str | None = Field(default=None)
    steps: str | None = Field(default=None)
    status: str = Field(default="Pending")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    project: Project | None = Relationship(back_populates="tasks")
