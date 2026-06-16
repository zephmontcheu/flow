"use client";
import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

export default function ProjectsPage() {
    const [projects, setProjects] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Modals
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    
    const [currentProject, setCurrentProject] = useState<any>(null);
    const [formData, setFormData] = useState({ name: "", description: "", status: "Active" });

    const fetchProjects = async () => {
        try {
            const res = await fetch("http://localhost:8000/api/v1/projects");
            if (res.ok) {
                const data = await res.json();
                setProjects(data);
            }
        } catch (error) {
            console.error("Failed to fetch projects", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch("http://localhost:8000/api/v1/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                setIsCreateModalOpen(false);
                setFormData({ name: "", description: "", status: "Active" });
                fetchProjects();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentProject) return;
        try {
            const res = await fetch(`http://localhost:8000/api/v1/projects/${currentProject.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                setIsEditModalOpen(false);
                setCurrentProject(null);
                setFormData({ name: "", description: "", status: "Active" });
                fetchProjects();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!currentProject) return;
        try {
            const res = await fetch(`http://localhost:8000/api/v1/projects/${currentProject.id}`, {
                method: "DELETE"
            });
            if (res.ok) {
                setIsDeleteModalOpen(false);
                setCurrentProject(null);
                fetchProjects();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const openEdit = (project: any) => {
        setCurrentProject(project);
        setFormData({ name: project.name, description: project.description, status: project.status });
        setIsEditModalOpen(true);
    };

    const openDelete = (project: any) => {
        setCurrentProject(project);
        setIsDeleteModalOpen(true);
    };

    return (
        <>
            <style dangerouslySetInnerHTML={{__html: `
                .gradient-electric {
                    background: linear-gradient(135deg, #2A81FF 0%, #A855F7 100%);
                }
                .gradient-text-electric {
                    background: linear-gradient(135deg, #2A81FF 0%, #A855F7 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                .gradient-emerald {
                    background: linear-gradient(135deg, #10B981 0%, #14B8A6 100%);
                }
                .gradient-sunset {
                    background: linear-gradient(135deg, #F97316 0%, #EC4899 100%);
                }
                .search-input::placeholder {
                    color: #6B7280;
                }
                .scrollable-content {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(29, 29, 31, 0.1) transparent;
                }
                .scrollable-content::-webkit-scrollbar {
                    width: 6px;
                }
                .scrollable-content::-webkit-scrollbar-thumb {
                    background-color: rgba(29, 29, 31, 0.1);
                    border-radius: 9999px;
                }
                /* Override body background to match mockup */
                body {
                    background-color: #FAF9F5;
                }
            `}} />


            {/* Main Content Area */}
            <main className="flex-1 h-full flex flex-col overflow-hidden relative">
                {/* Decorative Background Elements */}
                <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-electric-aura-start/5 blur-[100px] pointer-events-none"></div>
                <div className="absolute bottom-[-10%] left-[20%] w-[30%] h-[30%] rounded-full bg-sunset-vibe-start/5 blur-[100px] pointer-events-none"></div>
                
                {/* Top Header */}
                <header className="h-[100px] flex-shrink-0 flex items-center justify-between px-xl border-b border-outline-variant/10 bg-[#FAF9F5]/80 backdrop-blur-md z-10 sticky top-0">
                    <div>
                        <h1 className="font-headline-lg text-headline-lg font-extrabold tracking-tight text-primary">Projects</h1>
                        <p className="font-body-md text-body-md text-muted-slate mt-1">Manage and monitor your active autonomous workflows.</p>
                    </div>
                    <div className="flex items-center gap-md">
                        <button className="w-10 h-10 rounded-full flex items-center justify-center bg-surface border border-outline-variant/30 text-primary hover:bg-surface-container transition-colors relative">
                            <span className="material-symbols-outlined">notifications</span>
                            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-sunset-vibe-start border border-surface"></span>
                        </button>
                        <Link href="/projects/new" className="gradient-electric text-white font-body-md text-body-md font-medium px-md py-sm rounded-xl shadow-[0_4px_14px_rgba(42,129,255,0.25)] hover:shadow-[0_6px_20px_rgba(42,129,255,0.4)] hover:scale-[1.02] transition-all duration-200 flex items-center gap-sm">
                            <span className="material-symbols-outlined text-[20px]">add</span>
                            New Project
                        </Link>
                    </div>
                </header>

                {/* Scrollable Content Canvas */}
                <div className="flex-1 overflow-y-auto scrollable-content px-xl py-lg">
                    {/* Toolbar (Search & Filters) */}
                    <div className="flex items-center justify-between mb-lg">
                        <div className="relative w-[320px]">
                            <div className="absolute inset-y-0 left-0 pl-sm flex items-center pointer-events-none">
                                <span className="material-symbols-outlined text-muted-slate text-[20px]">search</span>
                            </div>
                            <input className="w-full bg-[#FAF9F5]/50 border border-outline-variant/30 text-primary font-body-md text-body-md rounded-xl py-sm pl-10 pr-sm focus:outline-none focus:ring-1 focus:ring-electric-aura-start focus:border-electric-aura-start transition-all search-input glass-panel" placeholder="Search projects..." type="text" />
                        </div>
                        <div className="flex items-center gap-sm">
                            <button className="flex items-center gap-xs px-sm py-sm rounded-xl border border-outline-variant/30 bg-surface/50 hover:bg-surface transition-colors font-body-md text-body-md text-primary">
                                <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
                            </button>
                            <button className="flex items-center gap-xs px-sm py-sm rounded-xl border border-outline-variant/30 bg-surface/50 hover:bg-surface transition-colors font-body-md text-body-md text-primary">
                                <span className="material-symbols-outlined text-[18px]">sort</span> Sort by: Recent
                            </button>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center items-center py-24">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : projects.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-24 text-center mt-xl glass-panel rounded-3xl mx-2 border border-outline-variant/20 shadow-sm">
                            <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-6 shadow-inner">
                                <span className="material-symbols-outlined text-[40px] text-muted-slate">folder_open</span>
                            </div>
                            <h3 className="font-headline-md text-headline-md font-bold text-primary mb-2">No projects yet</h3>
                            <p className="font-body-lg text-body-lg text-muted-slate max-w-md mb-8">You haven't created any autonomous workflows yet. Start by creating a new project.</p>
                            <Link href="/projects/new" className="gradient-electric text-white font-body-md text-body-md font-medium px-lg py-sm rounded-xl shadow-[0_4px_14px_rgba(42,129,255,0.25)] hover:shadow-[0_6px_20px_rgba(42,129,255,0.4)] hover:scale-[1.02] transition-all duration-200 flex items-center gap-sm">
                                <span className="material-symbols-outlined text-[20px]">add</span>
                                New Project
                            </Link>
                        </div>
                    ) : (
                        <div className="mt-lg">
                            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-gutter mb-xl">
                                {projects.slice(0, 3).map((p) => (
                                    <article key={p.id} className="glass-panel rounded-[2rem] p-lg flex flex-col group relative overflow-hidden transition-all duration-300 hover:shadow-[0_8px_32px_-4px_rgba(29,29,31,0.08)] hover:-translate-y-1">
                                        <div className="absolute top-4 right-4 flex items-center gap-2">
                                            <button onClick={() => openEdit(p)} className="p-1 rounded-full hover:bg-surface-variant/50 text-secondary transition-colors"><span className="material-symbols-outlined text-[18px]">edit</span></button>
                                            <button onClick={() => openDelete(p)} className="p-1 rounded-full hover:bg-red-500/10 text-red-500 transition-colors"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                                        </div>
                                        <div className="flex items-start gap-sm mb-md mt-6">
                                            <div>
                                                <h3 className="font-headline-sm text-headline-sm font-bold tracking-tight text-primary mb-1">{p.name}</h3>
                                                <p className="font-body-md text-body-md text-muted-slate line-clamp-2 mb-md">{p.description}</p>
                                            </div>
                                        </div>
                                        <div className="mt-auto flex items-center gap-xs">
                                            <span className={`px-sm py-xs rounded-full font-caption text-[11px] font-bold uppercase ${p.status === 'Active' ? 'bg-emerald-pulse-start/10 text-emerald-pulse-start' : p.status === 'Blocked' ? 'bg-sunset-vibe-start/10 text-sunset-vibe-start' : p.status === 'Finished' ? 'bg-electric-aura-start/10 text-electric-aura-start' : 'bg-outline-variant/20 text-muted-slate'}`}>
                                                {p.status}
                                            </span>
                                        </div>
                                    </article>
                                ))}
                            </div>
                            
                            <h2 className="font-headline-sm text-headline-sm font-bold text-primary mb-md">All Projects</h2>
                            <div className="glass-panel rounded-2xl overflow-hidden border border-outline-variant/20">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low border-b border-outline-variant/20">
                                            <th className="px-md py-sm font-caption text-caption font-semibold text-muted-slate uppercase tracking-wider">Project Name</th>
                                            <th className="px-md py-sm font-caption text-caption font-semibold text-muted-slate uppercase tracking-wider">Status</th>
                                            <th className="px-md py-sm font-caption text-caption font-semibold text-muted-slate uppercase tracking-wider text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant/10">
                                        {projects.map((p) => (
                                            <tr key={p.id} className="hover:bg-surface-container/50 transition-colors">
                                                <td className="px-md py-md">
                                                    <div className="font-body-md text-body-md font-medium text-primary">{p.name}</div>
                                                    <div className="font-caption text-caption text-muted-slate truncate max-w-sm">{p.description}</div>
                                                </td>
                                                <td className="px-md py-md">
                                                    <span className={`px-sm py-xs rounded-full font-caption text-[11px] font-bold uppercase ${p.status === 'Active' ? 'bg-emerald-pulse-start/10 text-emerald-pulse-start' : p.status === 'Blocked' ? 'bg-sunset-vibe-start/10 text-sunset-vibe-start' : p.status === 'Finished' ? 'bg-electric-aura-start/10 text-electric-aura-start' : 'bg-outline-variant/20 text-muted-slate'}`}>
                                                        {p.status}
                                                    </span>
                                                </td>
                                                <td className="px-md py-md text-right">
                                                    <button onClick={() => openEdit(p)} className="p-2 rounded-full hover:bg-surface-variant/50 text-secondary transition-colors inline-flex"><span className="material-symbols-outlined text-[18px]">edit</span></button>
                                                    <button onClick={() => openDelete(p)} className="p-2 rounded-full hover:bg-red-500/10 text-red-500 transition-colors inline-flex ml-1"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            
            {/* Create/Edit Modal */}
            {(isCreateModalOpen || isEditModalOpen) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface dark:bg-surface-container rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-glass-border">
                        <h2 className="font-headline-md text-primary mb-6">{isCreateModalOpen ? "New Project" : "Edit Project"}</h2>
                        <form onSubmit={isCreateModalOpen ? handleCreate : handleUpdate} className="space-y-6">
                            <div>
                                <label className="block font-body-sm text-secondary mb-2">Project Name</label>
                                <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full glass-input rounded-xl px-4 py-3 text-primary focus:ring-2 focus:ring-primary/50 outline-none" placeholder="e.g. E-Commerce Backend" />
                            </div>
                            <div>
                                <label className="block font-body-sm text-secondary mb-2">Description</label>
                                <textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full glass-input rounded-xl px-4 py-3 text-primary focus:ring-2 focus:ring-primary/50 outline-none min-h-[100px]" placeholder="Brief description of the project..."></textarea>
                            </div>
                            <div>
                                <label className="block font-body-sm text-secondary mb-2">Status</label>
                                <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full glass-input rounded-xl px-4 py-3 text-primary focus:ring-2 focus:ring-primary/50 outline-none">
                                    <option value="Active">Active</option>
                                    <option value="Paused">Paused</option>
                                    <option value="Blocked">Blocked</option>
                                    <option value="Finished">Finished</option>
                                </select>
                            </div>
                            <div className="flex justify-end gap-3 mt-8">
                                <button type="button" onClick={() => { setIsCreateModalOpen(false); setIsEditModalOpen(false); }} className="px-6 py-2.5 rounded-full font-medium text-secondary hover:bg-surface-variant/50 transition-colors">Cancel</button>
                                <button type="submit" className="gradient-electric text-white px-6 py-2.5 rounded-full font-medium shadow-md hover:shadow-lg transition-all">{isCreateModalOpen ? "Create Project" : "Save Changes"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface dark:bg-surface-container rounded-3xl max-w-md w-full p-8 shadow-2xl border border-glass-border text-center">
                        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6 text-red-500">
                            <span className="material-symbols-outlined text-[32px]">warning</span>
                        </div>
                        <h2 className="font-headline-sm font-bold text-primary mb-3">Delete Project?</h2>
                        <p className="text-secondary mb-8">Are you sure you want to delete <strong className="text-primary">{currentProject?.name}</strong>? This action cannot be undone.</p>
                        <div className="flex justify-center gap-3">
                            <button onClick={() => setIsDeleteModalOpen(false)} className="px-6 py-2.5 rounded-full font-medium text-secondary hover:bg-surface-variant/50 transition-colors">Cancel</button>
                            <button onClick={handleDelete} className="bg-red-500 text-white px-6 py-2.5 rounded-full font-medium shadow-md hover:bg-red-600 transition-colors">Delete</button>
                        </div>
                    </div>
                </div>
            )}

            </main>
        </>
    );
}
