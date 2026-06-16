import React from "react";
import Link from "next/link";

export default function ProjectsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex w-full h-screen overflow-hidden bg-background">
            {/* Persistent Left Sidebar */}
            <aside className="w-[280px] h-full flex-shrink-0 flex flex-col justify-between py-lg px-md border-r border-outline-variant/30 bg-surface z-20 relative">
                <div>
                    <div className="px-base mb-xl flex items-center gap-sm">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-electric-aura-start to-electric-aura-end flex items-center justify-center shadow-[0_0_15px_rgba(42,129,255,0.3)]">
                            <span className="material-symbols-outlined text-white text-[18px]">surgical</span>
                        </div>
                        <span className="font-headline-sm text-headline-sm font-bold tracking-tight">Zephflow</span>
                    </div>
                    <nav className="space-y-sm">
                        <Link className="flex items-center gap-sm px-base py-sm rounded-lg text-primary bg-primary-container/5 font-body-md text-body-md font-medium relative overflow-hidden group" href="/projects">
                            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-gradient-to-b from-electric-aura-start to-electric-aura-end"></div>
                            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>folder_copy</span>
                            Projects
                        </Link>
                        <a className="flex items-center gap-sm px-base py-sm rounded-lg text-muted-slate hover:text-primary hover:bg-surface-container transition-colors font-body-md text-body-md" href="/agents">
                            <span className="material-symbols-outlined">group</span>
                            Agents
                        </a>
                        <a className="flex items-center gap-sm px-base py-sm rounded-lg text-muted-slate hover:text-primary hover:bg-surface-container transition-colors font-body-md text-body-md" href="#">
                            <span className="material-symbols-outlined">account_tree</span>
                            Workflows
                        </a>
                        <a className="flex items-center gap-sm px-base py-sm rounded-lg text-muted-slate hover:text-primary hover:bg-surface-container transition-colors font-body-md text-body-md" href="#">
                            <span className="material-symbols-outlined">cloud</span>
                            Cloud
                        </a>
                        <a className="flex items-center gap-sm px-base py-sm rounded-lg text-muted-slate hover:text-primary hover:bg-surface-container transition-colors font-body-md text-body-md" href="#">
                            <span className="material-symbols-outlined">data_usage</span>
                            Usage
                        </a>
                    </nav>
                </div>
                <div className="mt-auto space-y-sm border-t border-outline-variant/30 pt-md">
                    <a className="flex items-center gap-sm px-base py-sm rounded-lg text-muted-slate hover:text-primary hover:bg-surface-container transition-colors font-body-md text-body-md" href="#">
                        <span className="material-symbols-outlined">settings</span>
                        Settings
                    </a>
                    <div className="flex items-center gap-sm px-base py-sm mt-sm">
                        <img alt="User Avatar" className="w-8 h-8 rounded-full object-cover border border-outline-variant/50" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDOJP0Zy4izQmvNd8KcYQI3wQzC0JfHRm2sjkJuP5J6TbFKGcArWLerT__QHuiIysDUQYTONrgeFpW4Ne6YhdrbsIEUaAEQ7d5v1xqIOb4Q7reNsM8N_vbPIHSRYi8vBpdVaI2RVO3ljCoh-2j2RhyMHNbyXxDqm829jQkAEcbvoudUnWv67-FOreTzypiQsYL1u5VO1Ci2KxLuurw7iygrJLHaVnZGPdPOXR_IesgfbBbzjLEgOg9eTk4b9RbyhYlGjClTQ9BgfDk" />
                        <div className="flex flex-col">
                            <span className="font-caption text-caption font-semibold">Elena Rostova</span>
                            <span className="font-caption text-[11px] text-muted-slate">Pro Plan</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 h-full flex flex-col overflow-hidden relative">
                {children}
            </div>
        </div>
    );
}
