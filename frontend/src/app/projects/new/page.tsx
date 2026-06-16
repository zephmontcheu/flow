"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewProjectPage() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [task, setTask] = useState("");
    const [llmModel, setLlmModel] = useState("GPT-5.5");
    const [isExecuting, setIsExecuting] = useState(false);

    const vendorModels: Record<string, string[]> = {
        "Google": ["Gemini 3.5 Flash", "Gemini 3.5 Pro", "Gemini 3.1 Pro", "Gemini 3.1 Flash-Lite", "Gemini 3.1 Flash Image"],
        "Anthropic": ["Claude Opus 4.8", "Claude Sonnet 4.6", "Claude Haiku 4.5", "Claude 3.5 Sonnet", "Claude 3.5 Haiku"],
        "OpenAI": ["GPT-5.5", "GPT-5.5 Pro", "GPT-5.5 Instant", "GPT-5.4", "GPT-5.4 Mini"],
        "Meta": ["Llama 3 70B", "Llama 3 8B"]
    };

    const handleStart = async () => {
        setIsExecuting(true);
        try {
            const res = await fetch("http://localhost:8000/api/v1/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, description, status: "Active" })
            });
            if (res.ok) {
                const project = await res.json();

                if (task.trim() !== "") {
                    await fetch(`http://localhost:8000/api/v1/projects/${project.id}/tasks`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ prompt: task, llm_model: llmModel })
                    });
                }
                router.push("/projects");



            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsExecuting(false);
        }
    };

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                .glass-panel-1 {
                    background: rgba(255, 255, 255, 0.7);
                    backdrop-filter: blur(30px);
                    -webkit-backdrop-filter: blur(30px);
                    border: 0.5px solid rgba(255, 255, 255, 0.4);
                    box-shadow: 0 4px 30px rgba(29, 29, 31, 0.05);
                }
                .glass-panel-2 {
                    background: rgba(255, 255, 255, 0.9);
                    backdrop-filter: blur(30px);
                    -webkit-backdrop-filter: blur(30px);
                    border: 0.5px solid rgba(255, 255, 255, 0.6);
                    box-shadow: 0 8px 32px rgba(29, 29, 31, 0.08);
                }
                .input-glass {
                    background: rgba(250, 249, 245, 0.5);
                    border: 1px solid rgba(29, 29, 31, 0.1);
                    transition: all 0.3s ease;
                }
                .input-glass:focus {
                    outline: none;
                    border-color: transparent;
                    background: linear-gradient(#FAF9F5, #FAF9F5) padding-box,
                                linear-gradient(to right, #2A81FF, #A855F7) border-box;
                    border: 1px solid transparent;
                    box-shadow: 0 0 15px rgba(42, 129, 255, 0.1);
                }
                .btn-gradient {
                    background: linear-gradient(to right, #F97316, #EC4899);
                    box-shadow: 0 4px 15px rgba(249, 115, 22, 0.2);
                }
            `}} />

            <header className="h-20 w-full flex items-center justify-between px-gutter bg-background/80 backdrop-blur-md sticky top-0 z-40 border-b border-glass-border">
                <div className="font-headline-md text-headline-md font-extrabold bg-gradient-to-r from-electric-aura-start to-electric-aura-end bg-clip-text text-transparent">Zephflow</div>
                <div className="flex items-center gap-md">
                    <div className="relative w-64 hidden sm:block">
                        <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-muted-slate">search</span>
                        <input className="w-full pl-[36px] pr-sm py-[6px] rounded-full input-glass font-body-md text-body-md text-primary placeholder:text-muted-slate focus-within:ring-2 focus-within:ring-electric-aura-start outline-none" placeholder="Search..." type="text" />
                    </div>
                    <div className="flex items-center gap-sm text-primary dark:text-primary-fixed">
                        <button className="p-xs rounded-full hover:opacity-80 transition-opacity"><span className="material-symbols-outlined">notifications</span></button>
                        <button className="p-xs rounded-full hover:opacity-80 transition-opacity"><span className="material-symbols-outlined">help_outline</span></button>
                        <div className="w-8 h-8 rounded-full bg-surface-tint ml-xs overflow-hidden">
                            {/* Placeholder for profile image */}
                        </div>
                    </div>
                </div>
            </header>

            <main className="flex-1 p-gutter lg:p-xl max-w-container-max mx-auto w-full flex items-start justify-center overflow-y-auto">
                <div className="w-full max-w-3xl glass-panel-1 rounded-4xl p-lg flex flex-col gap-xl">
                    <div className="flex flex-col gap-sm">
                        <h2 className="font-headline-md text-headline-md text-primary">Create Project</h2>
                        <p className="font-body-md text-body-md text-muted-slate">Define your next intelligent workflow.</p>
                    </div>

                    {/* Section 1: Project Identity */}
                    <div className="flex flex-col gap-md">
                        <div className="flex flex-col gap-xs">
                            <label className="font-label-caps text-label-caps text-on-surface-variant">Project Name</label>
                            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-2xl p-sm input-glass font-body-lg text-body-lg text-primary placeholder:text-muted-slate/50" placeholder="e.g. Data Pipeline Refactor" type="text" />
                        </div>
                        <div className="flex flex-col gap-xs">
                            <label className="font-label-caps text-label-caps text-on-surface-variant">Description (Optional)</label>
                            <input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-2xl p-sm input-glass font-body-md text-body-md text-primary placeholder:text-muted-slate/50" placeholder="Briefly describe the goal..." type="text" />
                        </div>
                    </div>

                    {/* Section 2: Task Editor */}
                    <div className="flex flex-col gap-sm">
                        <label className="font-label-caps text-label-caps text-on-surface-variant">Task Definition</label>
                        <div className="glass-panel-2 rounded-3xl p-sm flex flex-col focus-within:ring-2 focus-within:ring-electric-aura-start/30 transition-all">
                            <textarea value={task} onChange={(e) => setTask(e.target.value)} className="w-full h-32 bg-transparent border-none resize-none font-body-md text-body-md text-primary placeholder:text-muted-slate/50 p-sm focus:ring-0 outline-none" placeholder="Describe your task details..."></textarea>
                            <div className="flex items-center justify-between mt-sm p-xs border-t border-glass-border pt-sm">
                                <div className="flex items-center gap-sm">
                                    <button className="p-xs rounded-full hover:bg-surface-variant/50 transition-colors text-muted-slate hover:text-primary">
                                        <span className="material-symbols-outlined">attach_file</span>
                                    </button>
                                    <div className="relative group flex items-center">
                                        <select
                                            value={llmModel}
                                            onChange={(e) => setLlmModel(e.target.value)}
                                            className="appearance-none bg-none flex items-center gap-xs pl-sm pr-8 py-[6px] rounded-full border border-outline-variant bg-white/50 hover:bg-white/80 transition-colors text-sm font-medium text-on-surface-variant cursor-pointer outline-none focus:ring-2 focus:ring-electric-aura-start/50"
                                        >
                                            {Object.entries(vendorModels).map(([vendor, models]) => (
                                                <optgroup key={vendor} label={vendor}>
                                                    {models.map(model => (
                                                        <option key={model} value={model}>{model}</option>
                                                    ))}
                                                </optgroup>
                                            ))}
                                        </select>
                                        <span className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant" style={{ fontSize: '16px' }}>expand_more</span>
                                    </div>
                                </div>
                                <button onClick={handleStart} disabled={isExecuting} className="btn-gradient px-md py-[8px] rounded-full text-white font-label-caps text-label-caps flex items-center gap-xs hover:opacity-90 transition-opacity active:scale-95 disabled:opacity-50">
                                    {isExecuting ? "Executing..." : "Start"}
                                    {!isExecuting && <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_forward</span>}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Section 3: Predefined Workflows */}
                    <div className="flex flex-col gap-md">
                        <label className="font-label-caps text-label-caps text-on-surface-variant">Pick a workflow</label>
                        <div className="flex flex-wrap gap-sm">
                            <button className="flex items-center gap-xs px-sm py-[8px] rounded-full font-caption text-caption transition-all hover:brightness-95 bg-electric-aura-start/10 border border-electric-aura-start/30 text-electric-aura-start">
                                <span className="material-symbols-outlined text-electric-aura-start" style={{ fontSize: '18px', fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                                Auto
                            </button>
                            <button className="flex items-center gap-xs px-sm py-[8px] rounded-full font-caption text-caption transition-all hover:brightness-95 bg-sunset-vibe-start/10 border border-sunset-vibe-start/30 text-sunset-vibe-start">
                                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>bug_report</span>
                                Fix a bug
                            </button>
                            <button className="flex items-center gap-xs px-sm py-[8px] rounded-full font-caption text-caption transition-all hover:brightness-95 bg-electric-aura-end/10 border border-electric-aura-end/30 text-electric-aura-end">
                                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>description</span>
                                Spec first
                            </button>
                            <button className="flex items-center gap-xs px-sm py-[8px] rounded-full font-caption text-caption transition-all hover:brightness-95 bg-emerald-pulse-start/10 border border-emerald-pulse-start/30 text-emerald-pulse-start">
                                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>format_list_bulleted</span>
                                Requirements first
                            </button>
                            <button className="flex items-center gap-xs px-sm py-[8px] rounded-full font-caption text-caption transition-all hover:brightness-95 bg-primary/10 border border-primary/30 text-primary relative pr-md">
                                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>layers</span>
                                Multi-model
                                <span className="absolute -top-1 -right-1 bg-gradient-to-r from-sunset-vibe-start to-sunset-vibe-end text-[8px] font-bold text-white px-1 py-[2px] rounded-sm">BETA</span>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </>
    );
}
