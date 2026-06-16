import React from "react";
import Link from "next/link";

export default function WorkflowsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex w-full h-screen overflow-hidden bg-background">
            <nav className="bg-glass-surface dark:bg-glass-surface h-screen w-[280px] sticky left-0 top-0 backdrop-blur-[30px] border-r border-glass-border shadow-[rgba(29,29,31,0.05)_0px_4px_30px] flex flex-col py-lg px-md z-50">
                <div className="mb-xl">
                    <div className="font-headline-sm text-headline-sm font-bold text-primary flex items-center gap-sm">
                        <span className="material-symbols-outlined text-[32px] gradient-text-electric">blur_on</span>
                        Zephflow
                    </div>
                    <p className="font-caption text-caption text-on-surface-variant mt-xs">AI Orchestration</p>
                </div>
                <div className="flex-1 space-y-sm">
                    <Link className="flex items-center gap-sm px-sm py-sm rounded-lg text-on-secondary-container opacity-70 hover:bg-white/10 hover:text-primary transition-colors active:scale-95 duration-200" href="/projects">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>folder_open</span>
                        Projects
                    </Link>
                    <Link className="flex items-center gap-sm px-sm py-sm rounded-lg text-on-secondary-container opacity-70 hover:bg-white/10 hover:text-primary transition-colors active:scale-95 duration-200" href="/agents">
                        <span className="material-symbols-outlined">smart_toy</span>
                        Agents
                    </Link>
                    <Link className="flex items-center gap-sm px-sm py-sm rounded-lg text-primary font-bold border-r-2 border-primary bg-white/10 active:scale-95 duration-200" href="/workflows">
                        <span className="material-symbols-outlined">account_tree</span>
                        Workflow
                    </Link>
                    <Link className="flex items-center gap-sm px-sm py-sm rounded-lg text-on-secondary-container opacity-70 hover:bg-white/10 hover:text-primary transition-colors active:scale-95 duration-200" href="/cloud">
                        <span className="material-symbols-outlined">cloud</span>
                        Cloud
                    </Link>
                    <Link className="flex items-center gap-sm px-sm py-sm rounded-lg text-on-secondary-container opacity-70 hover:bg-white/10 hover:text-primary transition-colors active:scale-95 duration-200" href="/usage">
                        <span className="material-symbols-outlined">bar_chart</span>
                        Usage
                    </Link>
                </div>
                <div className="mt-auto pt-lg border-t border-glass-border">
                    <button className="w-full py-sm px-md rounded-full gradient-bg-electric text-white font-caption text-caption shadow-[0_4px_14px_rgba(42,129,255,0.39)] hover:opacity-90 transition-opacity active:scale-95 duration-200 flex items-center justify-center gap-xs">
                        <span className="material-symbols-outlined text-[18px]">add</span>
                        New Pipeline
                    </button>
                </div>
            </nav>
            <div className="flex-1 h-full flex flex-col overflow-y-auto relative">
                {children}
            </div>
        </div>
    );
}
