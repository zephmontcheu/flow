"use client";

import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";

interface Agent {
  id: string;
  name: string;
  system_prompt: string;
  creativity: number;
  autonomous_level: number;
  llm_vendor: string;
  llm_model: string;
  skills: string[];
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentAgent, setCurrentAgent] = useState<Agent | null>(null);
  const [workflowsInUse, setWorkflowsInUse] = useState<any[]>([]);
  const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(false);

  const getSkillColor = (index: number) => {
    const colors = [
      "bg-emerald-pulse-start/10 text-emerald-pulse-start border border-emerald-pulse-start/20",
      "bg-electric-aura-start/10 text-electric-aura-start border border-electric-aura-start/20",
      "bg-sunset-vibe-start/10 text-sunset-vibe-start border border-sunset-vibe-start/20",
      "bg-primary-container/20 text-on-primary-container border border-primary-container/30",
    ];
    return colors[index % colors.length];
  };

  const fetchAgents = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/agents");
      if (response.ok) {
        const data = await response.json();
        setAgents(data);
      } else {
        console.error("Failed to fetch agents");
      }
    } catch (error) {
      console.error("Error fetching agents:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleDelete = async () => {
    if (!currentAgent) return;
    try {
      const res = await fetch(`http://localhost:8000/api/v1/agents/${currentAgent.id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setIsDeleteModalOpen(false);
        setCurrentAgent(null);
        fetchAgents();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const openDelete = async (agent: Agent) => {
    setCurrentAgent(agent);
    setIsDeleteModalOpen(true);
    setWorkflowsInUse([]);
    setIsLoadingWorkflows(true);
    try {
      const response = await fetch(`http://localhost:8000/api/v1/agents/${agent.id}/workflows`);
      if (response.ok) {
        const data = await response.json();
        setWorkflowsInUse(data);
      }
    } catch (error) {
      console.error("Error fetching agent workflows:", error);
    } finally {
      setIsLoadingWorkflows(false);
    }
  };

  return (
    <div className="font-body-md text-body-md antialiased h-screen w-full overflow-y-auto flex flex-col page-background">
      {/* TopNavBar */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-glass-surface/70 dark:bg-surface-container/70 backdrop-blur-md border-b border-glass-border dark:border-outline-variant/20 shadow-sm transition-all duration-300">
        <div className="max-w-container-max mx-auto px-lg py-md flex items-center justify-between">
          <div className="flex items-center gap-md">
            <a
              className="font-headline-sm text-headline-sm font-bold tracking-tight text-primary dark:text-primary-fixed hover:opacity-80 transition-opacity duration-300 active:scale-95 transition-transform duration-200"
              href="#"
            >
              Zephflow
            </a>
            <div className="hidden md:flex gap-md ml-xl">
              <a
                className="text-secondary dark:text-secondary-fixed-dim hover:text-primary dark:hover:text-primary-fixed font-body-md text-body-md font-medium hover:opacity-80 transition-opacity duration-300 active:scale-95 transition-transform duration-200"
                href="#"
              >
                Features
              </a>
              <a
                className="text-secondary dark:text-secondary-fixed-dim hover:text-primary dark:hover:text-primary-fixed font-body-md text-body-md font-medium hover:opacity-80 transition-opacity duration-300 active:scale-95 transition-transform duration-200"
                href="#"
              >
                Pricing
              </a>
              <a
                className="text-secondary dark:text-secondary-fixed-dim hover:text-primary dark:hover:text-primary-fixed font-body-md text-body-md font-medium hover:opacity-80 transition-opacity duration-300 active:scale-95 transition-transform duration-200"
                href="#"
              >
                Community
              </a>
            </div>
          </div>
          <div className="flex items-center gap-sm">
            <button className="hidden md:flex font-body-md text-body-md font-medium text-secondary hover:text-primary transition-colors duration-300 px-sm py-xs rounded-full hover:bg-surface-variant/50">
              Sign In
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-grow pt-[88px] flex max-w-container-max mx-auto w-full px-gutter">
        {/* Sidebar Dock */}
        <aside className="hidden lg:flex w-[280px] flex-col gap-md py-xl pr-gutter shrink-0 border-r border-outline-variant/30 min-h-[calc(100vh-88px)]">
          <nav className="flex flex-col gap-xs">
            <Link
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="/projects"
            >
              <span className="material-symbols-outlined text-[20px]">
                folder_open
              </span>
              <span className="font-body-md font-medium">Projects</span>
            </Link>
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg bg-primary-container text-on-primary-container"
              href="/agents"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                smart_toy
              </span>
              <span className="font-body-md font-medium">Agents</span>
            </a>
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="#"
            >
              <span className="material-symbols-outlined text-[20px]">
                account_tree
              </span>
              <span className="font-body-md font-medium">Workflows</span>
            </a>
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="#"
            >
              <span className="material-symbols-outlined text-[20px]">
                cloud
              </span>
              <span className="font-body-md font-medium">Cloud</span>
            </a>
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="#"
            >
              <span className="material-symbols-outlined text-[20px]">
                data_usage
              </span>
              <span className="font-body-md font-medium">Usage</span>
            </a>
          </nav>
          <div className="mt-auto flex flex-col gap-xs">
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="#"
            >
              <span className="material-symbols-outlined text-[20px]">
                help_outline
              </span>
              <span className="font-body-md font-medium">Support</span>
            </a>
            <a
              className="flex items-center gap-sm px-sm py-sm rounded-lg text-secondary hover:bg-surface-variant/50 transition-colors"
              href="#"
            >
              <span className="material-symbols-outlined text-[20px]">
                settings
              </span>
              <span className="font-body-md font-medium">Settings</span>
            </a>
          </div>
        </aside>

        {/* Main Workspace Area */}
        <main className="flex-grow py-xl pl-0 lg:pl-gutter w-full">
          {/* Header Section */}
          <header className="mb-lg flex flex-col md:flex-row md:items-end justify-between gap-md">
            <div>
              <h1 className="font-headline-md text-headline-md text-primary mb-xs">
                Agents
              </h1>
              <p className="font-body-md text-body-md text-secondary">
                Manage and deploy your specialized AI workforce.
              </p>
            </div>
            <div className="flex items-center gap-sm">
              <Link href="/agents/new" className="flex items-center gap-xs px-md py-sm rounded-full glass-panel text-primary font-body-md font-medium hover:bg-white/90 transition-colors">
                <span className="material-symbols-outlined text-[18px]">add</span>
                New Agent
              </Link>
            </div>
          </header>

          {/* Search and Filter Bar */}
          <div className="glass-panel rounded-2xl p-sm mb-lg flex flex-col md:flex-row gap-sm items-center justify-between">
            <div className="relative w-full md:w-[320px] glass-input rounded-xl flex items-center px-sm py-2">
              <span className="material-symbols-outlined text-secondary mr-sm">
                search
              </span>
              <input
                className="w-full bg-transparent border-none focus:ring-0 text-primary placeholder-secondary/70 font-body-md p-0"
                placeholder="Search agents..."
                type="text"
              />
            </div>
            <div className="flex flex-wrap items-center gap-xs w-full md:w-auto">
              <button className="chip-active px-sm py-1.5 rounded-full border font-caption text-caption font-medium transition-all">
                All
              </button>
              <button className="chip-inactive px-sm py-1.5 rounded-full border font-caption text-caption font-medium transition-all">
                Design
              </button>
              <button className="chip-inactive px-sm py-1.5 rounded-full border font-caption text-caption font-medium transition-all">
                Data
              </button>
              <button className="chip-inactive px-sm py-1.5 rounded-full border font-caption text-caption font-medium transition-all">
                Code
              </button>
              <div className="h-6 w-px bg-outline-variant/50 mx-xs"></div>
              <button className="flex items-center gap-xs text-secondary hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-[18px]">
                  filter_list
                </span>
                <span className="font-caption text-caption font-medium">
                  Filters
                </span>
              </button>
            </div>
          </div>

          {/* Agent Grid */}
          {loading ? (
            <div className="text-secondary font-body-md">Loading agents...</div>
          ) : agents.length === 0 ? (
            <div className="text-secondary font-body-md">No agents found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
              {agents.map((agent) => (
                <article
                  key={agent.id}
                  className="glass-panel rounded-2xl p-lg flex flex-col relative group hover:-translate-y-1 transition-transform duration-300"
                >
                  <div className="absolute top-4 right-4 flex items-center gap-2">
                    <Link href={`/agents/${agent.id}`} className="p-1 rounded-full hover:bg-surface-variant/50 text-secondary transition-colors inline-flex">
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </Link>
                    <button onClick={() => openDelete(agent)} className="p-1 rounded-full hover:bg-red-500/10 text-red-500 transition-colors inline-flex">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>

                  <div className="flex items-start gap-sm mb-md">
                    <div className="w-12 h-12 rounded-xl bg-surface-variant/50 flex items-center justify-center shrink-0 border border-outline-variant/30">
                      <span className="material-symbols-outlined text-secondary text-[24px]">
                        smart_toy
                      </span>
                    </div>
                    <div>
                      <h3 className="font-headline-sm text-headline-sm text-primary mb-1">
                        {agent.name}
                      </h3>
                      <p className="font-caption text-caption text-secondary line-clamp-1">
                        {agent.system_prompt || "Specialized Agent"}
                      </p>
                    </div>
                  </div>

                  <div className="mb-lg flex-grow">
                    <div className="font-label-caps text-label-caps text-secondary mb-xs uppercase tracking-wider">
                      Core Skills
                    </div>
                    <div className="flex flex-wrap gap-xs">
                      {agent.skills && agent.skills.length > 0 ? (
                        agent.skills.map((skill, index) => (
                          <span
                            key={index}
                            className={`px-2 py-1 rounded-md font-caption text-[11px] ${getSkillColor(index)}`}
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-secondary text-[11px] font-caption">No skills specified</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-sm border-t border-outline-variant/20">
                    <div className="flex items-center gap-xs text-secondary">
                      <span className="material-symbols-outlined text-[16px]">
                        schedule
                      </span>
                      <span className="font-caption text-caption text-[12px]">
                        Available
                      </span>
                    </div>
                    <button className="glass-panel text-primary border border-outline-variant/50 px-md py-sm rounded-full font-body-md font-medium text-[14px] hover:bg-white/80 transition-colors">
                      Launch
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-auto bg-surface dark:bg-surface-container-lowest border-t border-surface-variant dark:border-outline-variant w-full py-xl px-lg">
        <div className="max-w-container-max mx-auto grid grid-cols-1 md:grid-cols-2 gap-md items-center">
          <div>
            <a
              className="font-headline-sm text-headline-sm font-bold text-primary dark:text-primary-fixed mb-xs block"
              href="#"
            >
              Zephflow
            </a>
            <p className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim">
              © 2024 Zephflow. Built for the autonomous creative era.
            </p>
          </div>
          <div className="flex flex-wrap gap-sm md:justify-end">
            <a
              className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim hover:text-primary transition-colors cursor-pointer"
              href="#"
            >
              Privacy Policy
            </a>
            <a
              className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim hover:text-primary transition-colors cursor-pointer"
              href="#"
            >
              Terms of Service
            </a>
            <a
              className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim hover:text-primary transition-colors cursor-pointer"
              href="#"
            >
              Twitter
            </a>
            <a
              className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim hover:text-primary transition-colors cursor-pointer"
              href="#"
            >
              Github
            </a>
            <a
              className="font-caption text-caption text-secondary dark:text-secondary-fixed-dim hover:text-primary transition-colors cursor-pointer"
              href="#"
            >
              Discord
            </a>
          </div>
        </div>
      </footer>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-surface dark:bg-surface-container rounded-3xl max-w-md w-full p-8 shadow-2xl border border-glass-border text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6 text-red-500">
              <span className="material-symbols-outlined text-[32px]">warning</span>
            </div>
            <h2 className="font-headline-sm font-bold text-primary mb-3">Delete Agent?</h2>
            <p className="text-secondary mb-4">Are you sure you want to delete <strong className="text-primary">{currentAgent?.name}</strong>? This action cannot be undone.</p>
            
            {isLoadingWorkflows ? (
              <div className="text-secondary text-sm mb-6 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined animate-spin">progress_activity</span> Checking workflows...
              </div>
            ) : workflowsInUse.length > 0 ? (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 text-left mb-6">
                <p className="text-yellow-600 font-medium text-sm flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-[18px]">warning</span>
                  This agent is used by {workflowsInUse.length} workflow(s):
                </p>
                <ul className="list-disc list-inside text-sm text-yellow-600/80 max-h-32 overflow-y-auto">
                  {workflowsInUse.map((w) => (
                    <li key={w.id}>{w.type || "Workflow"} ({w.id.substring(0, 8)})</li>
                  ))}
                </ul>
                <p className="text-xs text-yellow-600 mt-2 font-semibold">Deleting will unlink this agent from these workflows.</p>
              </div>
            ) : null}

            <div className="flex justify-center gap-3">
              <button onClick={() => setIsDeleteModalOpen(false)} className="px-6 py-2.5 rounded-full font-medium text-secondary hover:bg-surface-variant/50 transition-colors">Cancel</button>
              <button onClick={handleDelete} className="bg-red-500 text-white px-6 py-2.5 rounded-full font-medium shadow-md hover:bg-red-600 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
