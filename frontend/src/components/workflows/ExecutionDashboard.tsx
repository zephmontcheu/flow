"use client";

import React, { useEffect, useState } from "react";

export default function ExecutionDashboard({ workflowId, initialData }: { workflowId: string, initialData: any }) {
    const [data, setData] = useState(initialData);

    useEffect(() => {
        const interval = setInterval(() => {
            fetch(`http://127.0.0.1:8000/api/v1/workflows/${workflowId}`)
                .then(res => res.json())
                .then(json => {
                    if (json.id) setData(json);
                })
                .catch(err => console.error(err));
        }, 3000);
        return () => clearInterval(interval);
    }, [workflowId]);

    const isRunning = data.status === "PENDING" || data.status === "RUNNING";

    return (
        <main className="flex-1 max-w-container-max mx-auto p-xl w-full">
            {/* Header Section */}
            <header className="mb-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-md">
                <div>
                    <div className="flex items-center gap-sm mb-xs">
                        <h1 className="font-headline-lg text-headline-lg text-primary">{data.type === 'fix_bug' ? 'Bug Fix Workflow' : 'System Design Workflow'}</h1>
                        <span className={`inline-flex items-center px-sm py-xs rounded-full font-label-caps text-label-caps border ${isRunning ? 'bg-electric-aura-start/10 text-electric-aura-start border-electric-aura-start/20' : 'bg-emerald-pulse-start/10 text-emerald-pulse-start border-emerald-pulse-start/20'}`}>
                            {isRunning && <span className="w-2 h-2 rounded-full bg-electric-aura-start mr-2 animate-pulse"></span>}
                            {data.status}
                        </span>
                    </div>
                    <p className="font-body-md text-body-md text-on-surface-variant">Execution ID: #{data.id?.substring(0, 8).toUpperCase()}</p>
                </div>
                <div className="flex gap-md">
                    <div className="text-right">
                        <p className="font-label-caps text-label-caps text-on-surface-variant mb-xs">TOTAL TASKS</p>
                        <p className="font-headline-sm text-headline-sm text-primary">{data.steps?.length || 0}</p>
                    </div>
                    <div className="w-px h-10 bg-outline-variant self-center mx-sm"></div>
                    <div className="text-right">
                        <p className="font-label-caps text-label-caps text-on-surface-variant mb-xs">TOTAL COST</p>
                        <p className="font-headline-sm text-headline-sm text-primary">$--</p>
                    </div>
                </div>
            </header>

            {/* Resource Usage Dashboard */}
            <section className="mb-xl">
                <h2 className="font-headline-sm text-headline-sm text-primary mb-md">Resource Usage</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                    <div className="glass-card rounded-3xl p-lg col-span-2">
                        <div className="flex justify-between items-center mb-md">
                            <h3 className="font-body-lg text-body-lg font-semibold text-primary">Token Consumption</h3>
                            <span className="material-symbols-outlined text-outline">data_usage</span>
                        </div>
                        <div className="space-y-lg mt-md">
                            <div>
                                <div className="flex justify-between text-caption font-caption mb-xs">
                                    <span className="text-on-surface-variant">Tokens In (Context)</span>
                                    <span className="text-primary font-bold">Mocked Data</span>
                                </div>
                                <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden">
                                    <div className="h-full bg-secondary w-[75%] rounded-full"></div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between text-caption font-caption mb-xs">
                                    <span className="text-on-surface-variant">Tokens Out (Generated)</span>
                                    <span className="text-primary font-bold">Mocked Data</span>
                                </div>
                                <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden">
                                    <div className="h-full gradient-bg-electric w-[45%] rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card rounded-3xl p-lg">
                        <div className="flex justify-between items-center mb-md">
                            <h3 className="font-body-lg text-body-lg font-semibold text-primary">Provider Split</h3>
                            <span className="material-symbols-outlined text-outline">pie_chart</span>
                        </div>
                        <div className="space-y-sm mt-md">
                            <div className="flex items-center justify-between p-sm rounded-xl bg-white/50 border border-white/20">
                                <div className="flex items-center gap-sm">
                                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-caption">OAI</div>
                                    <span className="font-caption text-caption font-semibold">OpenAI (GPT-4o)</span>
                                </div>
                                <span className="font-caption text-caption text-on-surface-variant">--</span>
                            </div>
                            <div className="flex items-center justify-between p-sm rounded-xl bg-white/50 border border-white/20">
                                <div className="flex items-center gap-sm">
                                    <div className="w-8 h-8 rounded-full bg-surface-tint flex items-center justify-center text-white text-caption">ANT</div>
                                    <span className="font-caption text-caption font-semibold">Anthropic (Opus)</span>
                                </div>
                                <span className="font-caption text-caption text-on-surface-variant">--</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Task Execution List */}
            <section>
                <div className="flex justify-between items-center mb-md">
                    <h2 className="font-headline-sm text-headline-sm text-primary">Task Execution</h2>
                    <div className="flex gap-sm">
                        <button className="px-sm py-xs rounded-full border border-outline-variant bg-white/50 font-caption text-caption text-on-surface flex items-center gap-xs hover:bg-white transition-colors">
                            Status <span className="material-symbols-outlined text-[16px]">arrow_drop_down</span>
                        </button>
                    </div>
                </div>
                <div className="glass-card rounded-3xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-glass-border bg-white/30 font-label-caps text-label-caps text-on-surface-variant">
                                <th className="p-md font-semibold">Task Name</th>
                                <th className="p-md font-semibold">Agent</th>
                                <th className="p-md font-semibold">Status</th>
                                <th className="p-md font-semibold">Duration</th>
                                <th className="p-md font-semibold">Tokens</th>
                                <th className="p-md font-semibold">Cost</th>
                            </tr>
                        </thead>
                        <tbody className="font-caption text-caption text-on-background divide-y divide-glass-border">
                            {data.steps && data.steps.map((step: any) => (
                                <tr key={step.id} className="hover:bg-white/40 transition-colors group">
                                    <td className="p-md font-medium flex items-center gap-sm">
                                        <span className={`material-symbols-outlined text-outline-variant transition-colors ${step.status === 'FAILED' ? 'group-hover:text-error' : step.status === 'COMPLETED' ? 'group-hover:text-emerald-pulse-start' : 'group-hover:text-electric-aura-start'}`}>
                                            {step.status === 'FAILED' ? 'error' : step.status === 'COMPLETED' ? 'check_circle' : 'terminal'}
                                        </span>
                                        {step.title}
                                    </td>
                                    <td className="p-md text-on-surface-variant">{step.agent_id || 'System'}</td>
                                    <td className="p-md">
                                        {step.status === 'PENDING' || step.status === 'RUNNING' ? (
                                            <span className="inline-flex items-center px-sm py-xs rounded-full bg-electric-aura-start/10 text-electric-aura-start font-label-caps text-[10px] border border-electric-aura-start/20">
                                                <span className="material-symbols-outlined text-[12px] mr-1 animate-spin">sync</span> Running
                                            </span>
                                        ) : step.status === 'FAILED' ? (
                                            <span className="inline-flex items-center px-sm py-xs rounded-full bg-error/10 text-error font-label-caps text-[10px] border border-error/20">
                                                Failed
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-sm py-xs rounded-full bg-emerald-pulse-start/10 text-emerald-pulse-start font-label-caps text-[10px] border border-emerald-pulse-start/20">
                                                Success
                                            </span>
                                        )}
                                    </td>
                                    <td className="p-md text-on-surface-variant">--</td>
                                    <td className="p-md text-on-surface-variant">--</td>
                                    <td className="p-md text-on-surface-variant">--</td>
                                </tr>
                            ))}
                            {(!data.steps || data.steps.length === 0) && (
                                <tr><td colSpan={6} className="p-md text-center text-on-surface-variant">No tasks found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </main>
    );
}
