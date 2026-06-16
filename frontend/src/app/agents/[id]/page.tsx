"use client";

import { useState, useRef, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function EditAgentPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [name, setName] = useState("");
    const [systemPrompt, setSystemPrompt] = useState("");
    const [creativity, setCreativity] = useState(50);
    const [autonomousLevel, setAutonomousLevel] = useState(80);
    const [skills, setSkills] = useState<string[]>(["Code Analysis", "Data Mining"]);
    const [showCustomPanel, setShowCustomPanel] = useState(false);
    const [customSkillName, setCustomSkillName] = useState("");
    const [customSkillText, setCustomSkillText] = useState("");
    const [isRefactoring, setIsRefactoring] = useState(false);
    const [availableSkills, setAvailableSkills] = useState<{name: string, description: string | null}[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);

    const [llmVendor, setLlmVendor] = useState("Google");
    const [llmModel, setLlmModel] = useState("Gemini 3.5 Flash");

    const vendorModels: Record<string, string[]> = {
        "Google": ["Gemini 3.5 Flash", "Gemini 3.5 Pro", "Gemini 3.1 Pro", "Gemini 3.1 Flash-Lite", "Gemini 3.1 Flash Image"],
        "Anthropic": ["Claude Opus 4.8", "Claude Sonnet 4.6", "Claude Haiku 4.5", "Claude 3.5 Sonnet", "Claude 3.5 Haiku"],
        "OpenAI": ["GPT-5.5", "GPT-5.5 Pro", "GPT-5.5 Instant", "GPT-5.4", "GPT-5.4 Mini"],
        "Meta": ["Llama 3 70B", "Llama 3 8B"]
    };

    useEffect(() => {
        async function fetchData() {
            try {
                // Fetch skills
                const skillsRes = await fetch("http://localhost:8000/api/v1/skills");
                let fetchedSkills: {name: string, description: string | null}[] = [];
                if (skillsRes.ok) {
                    fetchedSkills = await skillsRes.json();
                    setAvailableSkills(fetchedSkills);
                }

                const res = await fetch(`http://localhost:8000/api/v1/agents/${id}`);
                if (res.ok) {
                    const data = await res.json();
                    setName(data.name);
                    setSystemPrompt(data.system_prompt);
                    setCreativity(data.creativity);
                    setAutonomousLevel(data.autonomous_level);
                    setLlmVendor(data.llm_vendor);
                    setLlmModel(data.llm_model);
                    setSkills(data.skills);
                    
                    const availableSkillNames = fetchedSkills.map(s => s.name);
                    const customSkill = data.skills.find((s: string) => !availableSkillNames.includes(s));
                    if (customSkill) {
                        setShowCustomPanel(true);
                        setCustomSkillName(customSkill.length > 50 ? "Legacy Custom Skill" : customSkill);
                        setCustomSkillText(customSkill.length > 50 ? customSkill : "");
                        setSkills([]);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch data", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [id]);

    const handleVendorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newVendor = e.target.value;
        setLlmVendor(newVendor);
        setLlmModel(vendorModels[newVendor][0]);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const content = event.target?.result as string;
            setCustomSkillText(content);
        };
        reader.readAsText(file);
        
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRefactor = async () => {
        if (!customSkillText.trim()) return;
        setIsRefactoring(true);
        try {
            const res = await fetch("http://localhost:8000/api/v1/skills/refactor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: customSkillText })
            });
            if (res.ok) {
                const data = await res.json();
                setCustomSkillText(data.refactored_text);
            }
        } catch (e) {
            console.error("Refactor failed", e);
        } finally {
            setIsRefactoring(false);
        }
    };

    const toggleSkill = (skill: string) => {
        if (showCustomPanel) setShowCustomPanel(false);
        setSkills(prev => {
            if (prev.includes(skill)) {
                return prev.filter(s => s !== skill);
            } else {
                if (prev.length >= 2) {
                    return [prev[1], skill];
                }
                return [...prev, skill];
            }
        });
    };

    const handleDeploy = async () => {
        setIsSubmitting(true);
        try {
            const res = await fetch(`http://localhost:8000/api/v1/agents/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    system_prompt: systemPrompt,
                    creativity: parseInt(creativity.toString()),
                    autonomous_level: parseInt(autonomousLevel.toString()),
                    llm_vendor: llmVendor,
                    llm_model: llmModel,
                    skills: showCustomPanel && customSkillName.trim() ? [customSkillName] : skills
                })
            });
            
            // Save custom skill to the DB
            if (showCustomPanel && customSkillName.trim()) {
                try {
                    await fetch("http://localhost:8000/api/v1/skills", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            name: customSkillName,
                            description: customSkillText,
                            is_predefined: false
                        })
                    });
                } catch (e) {
                    console.error("Failed to save custom skill", e);
                }
            }
            if (res.ok) {
                router.push("/agents");
            } else if (res.status === 409) {
                alert(`An agent named "${name}" already exists. Please choose a different name.`);
            } else {
                alert("Failed to update agent");
            }
        } catch (e) {
            console.error(e);
            alert("Error updating agent");
        } finally {
            setIsSubmitting(false);
        }
    };


    if (loading) {
        return <div className="h-screen flex items-center justify-center font-body-md text-primary">Loading...</div>;
    }

    return (
        <>
            {/* SideNavBar Component */}
            <nav className="hidden md:flex flex-col h-full py-md px-sm bg-surface/70 dark:bg-surface-container-low/70 font-headline-sm text-headline-sm font-label-caps text-label-caps docked left-0 h-screen w-[280px] backdrop-blur-[30px] border-r border-glass-border shadow-[4px_0_24px_rgba(29,29,31,0.05)] z-20 absolute">
                {/* Brand/Header */}
                <div className="flex items-center gap-sm px-sm mb-xl mt-sm">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-electric-aura-start to-electric-aura-end flex items-center justify-center text-white shadow-lg">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                    </div>
                    <div>
                        <h1 className="font-headline-md text-headline-md font-bold text-primary dark:text-surface-bright leading-tight">Nexus AI</h1>
                        <p className="font-caption text-caption text-on-surface-variant/60">Enterprise Tier</p>
                    </div>
                </div>
                {/* Primary Actions */}
                <div className="px-sm mb-lg">
                    <a href="/agents/new" className="w-full flex items-center justify-center gap-sm bg-primary text-on-primary py-sm rounded-xl font-body-md text-body-md font-medium hover:bg-primary/90 transition-colors shadow-md">
                        <span className="material-symbols-outlined text-sm">add</span>
                        New Agent
                    </a>
                </div>
                {/* Navigation Tabs */}
                <div className="flex-1 flex flex-col gap-xs">
                    <Link className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 dark:text-on-secondary-fixed-variant hover:bg-white/10 transition-colors duration-200" href="/projects">
                        <span className="material-symbols-outlined">folder_open</span>
                        <span className="font-body-md text-body-md">Projects</span>
                    </Link>
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-primary dark:text-surface-bright font-bold border-r-2 border-electric-aura-start bg-white/5 active:scale-95 transition-transform" href="/agents">
                        <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                        <span className="font-body-md text-body-md">Agents</span>
                    </a>
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 dark:text-on-secondary-fixed-variant hover:bg-white/10 transition-colors duration-200" href="#">
                        <span className="material-symbols-outlined">account_tree</span>
                        <span className="font-body-md text-body-md">Workflows</span>
                    </a>
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 dark:text-on-secondary-fixed-variant hover:bg-white/10 transition-colors duration-200" href="#">
                        <span className="material-symbols-outlined">cloud_queue</span>
                        <span className="font-body-md text-body-md">Cloud</span>
                    </a>
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 dark:text-on-secondary-fixed-variant hover:bg-white/10 transition-colors duration-200" href="#">
                        <span className="material-symbols-outlined">data_usage</span>
                        <span className="font-body-md text-body-md">Usage</span>
                    </a>
                </div>
                {/* Footer Tabs */}
                <div className="flex flex-col gap-xs mt-auto pt-lg border-t border-glass-border">
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 hover:bg-white/10 transition-colors duration-200" href="#">
                        <span className="material-symbols-outlined">description</span>
                        <span className="font-caption text-caption">Documentation</span>
                    </a>
                    <a className="flex items-center gap-md px-md py-sm rounded-lg text-on-surface-variant/60 hover:bg-white/10 transition-colors duration-200" href="#">
                        <span className="material-symbols-outlined">help_outline</span>
                        <span className="font-caption text-caption">Support</span>
                    </a>
                    {/* User Profile Snippet */}
                    <div className="mt-md flex items-center gap-sm px-sm py-sm rounded-xl bg-surface-variant/30">
                        <img alt="User Profile Avatar" className="w-8 h-8 rounded-full border border-glass-border" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC7wzdRtPvOyalnjaopFvjmfrL0oSPNaFqn1YxGaDX7atNdsX8RPWXlmcmdyNcX3XvprUKy8Zry0mpPcrqM1QYlT0PoMVKoN8bOf4g4NkH09He2hUkMNCJIJpCnQOW5VBsdb3LO0VoMCz02p4TMxFrEp1a5-jf2mdmakIY8lI-FNj3pQYXV52ufZFZ3fZlRRh-zMXn5QLJwWgHy4cPJDgqt4xCgFxFC82aUiDcJu2gvpYqmN5GJhcgt_SJd-LYqB_9fnbvUs5DprhA" />
                        <div className="flex-1 overflow-hidden">
                            <p className="font-caption text-caption font-semibold truncate">Alex Morgan</p>
                            <p className="text-[10px] text-on-surface-variant/60 truncate">alex@nexus.ai</p>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Workspace Area */}
            <div className="flex-1 flex flex-col md:ml-[280px] h-screen overflow-hidden relative">
                {/* TopAppBar Component */}
                <header className="flex justify-between items-center h-16 px-md bg-surface/70 dark:bg-surface-container-low/70 font-body-md text-body-md font-headline-sm text-headline-sm docked top-0 full-width backdrop-blur-[30px] border-b border-glass-border shadow-[0_4px_24px_rgba(29,29,31,0.05)] z-10 sticky">
                    <div className="flex items-center gap-lg">
                        <h2 className="font-headline-sm text-headline-sm font-extrabold bg-gradient-to-r from-electric-aura-start to-electric-aura-end bg-clip-text text-transparent">Agent Studio</h2>
                        {/* Desktop Nav Links */}
                        <nav className="hidden lg:flex items-center gap-md ml-xl">
                            <a className="text-on-surface-variant/70 dark:text-on-secondary-fixed-variant hover:text-primary dark:hover:text-surface-bright transition-all font-body-md text-body-md" href="#">Dashboard</a>
                            <a className="text-primary dark:text-surface-bright border-b-2 border-electric-aura-start pb-1 font-body-md text-body-md font-medium" href="#">Analytics</a>
                            <a className="text-on-surface-variant/70 dark:text-on-secondary-fixed-variant hover:text-primary dark:hover:text-surface-bright transition-all font-body-md text-body-md" href="#">Logs</a>
                        </nav>
                    </div>
                    {/* Search */}
                    <div className="hidden md:flex flex-1 max-w-md mx-xl relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50">search</span>
                        <input className="w-full bg-surface-variant/30 border border-glass-border rounded-full py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-electric-aura-start focus:ring-opacity-50 transition-all outline-none" placeholder="Search agents, skills..." type="text" />
                    </div>
                    {/* Trailing Actions */}
                    <div className="flex items-center gap-md">
                        <button className="text-on-surface-variant/70 hover:text-primary transition-all p-2 rounded-full hover:bg-surface-variant/50">
                            <span className="material-symbols-outlined">notifications</span>
                        </button>
                        <button className="text-on-surface-variant/70 hover:text-primary transition-all p-2 rounded-full hover:bg-surface-variant/50">
                            <span className="material-symbols-outlined">dark_mode</span>
                        </button>
                        <button className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-electric-aura-start to-electric-aura-end text-white px-4 py-2 rounded-lg font-body-md text-body-md font-medium shadow-md hover:shadow-lg transition-all hover:opacity-90">
                            Deploy Agent
                        </button>
                        <img alt="User avatar" className="w-8 h-8 rounded-full border border-glass-border cursor-pointer md:hidden" src="https://lh3.googleusercontent.com/aida-public/AB6AXuD3Rj6jPZQaKk2oHp0PAZVzdka04Zqv4cbSfehrke1jwyJYJnCaLqP0naomOdKaF5B7ZbziDwmz1mFXumcWvNyE34ZP5VP_VuSYrWd-eMRMQVIEJyeN8xBXrvWTikHJxmtBZsIua9QZ0qER90Bj4KEWOPMbK2GIjtjt8bWAy_4yRnOTJm79TUf9cpi3Yooc6WiUp6vbqqA10aH6oQXgGt1i2D1vUs0fWAHfqf-9kZ2D073LdXLNo_uh5cjl3XnWt5gBCQdYwItKnq4" />
                    </div>
                </header>

                {/* Main Content Canvas */}
                <main className="flex-1 overflow-y-auto p-4 md:p-xl flex justify-center pb-24">
                    <div className="w-full max-w-[800px] flex flex-col gap-lg">
                        {/* Page Header */}
                        <div className="mb-2">
                            <h1 className="font-headline-lg text-headline-lg text-primary">Edit Agent</h1>
                            <p className="font-body-lg text-body-lg text-on-surface-variant mt-2">Configure a specialized autonomous agent for your workflow.</p>
                        </div>
                        
                        {/* Wizard Progress */}
                        <div className="flex items-center gap-4 mb-4">
                            <div className={`flex items-center gap-2 ${currentStep !== 1 ? 'opacity-50' : ''}`}>
                                <div className={`w-8 h-8 rounded-full ${currentStep === 1 ? 'bg-gradient-to-r from-electric-aura-start to-electric-aura-end text-white shadow-md' : 'bg-surface-variant text-on-surface-variant'} flex items-center justify-center font-bold text-sm`}>1</div>
                                <span className={`font-caption text-caption font-semibold ${currentStep === 1 ? 'text-primary' : ''}`}>Identity</span>
                            </div>
                            <div className="h-[2px] w-12 bg-surface-variant"></div>
                            <div className={`flex items-center gap-2 ${currentStep !== 2 ? 'opacity-50' : ''}`}>
                                <div className={`w-8 h-8 rounded-full ${currentStep === 2 ? 'bg-gradient-to-r from-electric-aura-start to-electric-aura-end text-white shadow-md' : 'bg-surface-variant text-on-surface-variant'} flex items-center justify-center font-bold text-sm`}>2</div>
                                <span className={`font-caption text-caption font-semibold ${currentStep === 2 ? 'text-primary' : ''}`}>Model</span>
                            </div>
                            <div className="h-[2px] w-12 bg-surface-variant"></div>
                            <div className={`flex items-center gap-2 ${currentStep !== 3 ? 'opacity-50' : ''}`}>
                                <div className={`w-8 h-8 rounded-full ${currentStep === 3 ? 'bg-gradient-to-r from-electric-aura-start to-electric-aura-end text-white shadow-md' : 'bg-surface-variant text-on-surface-variant'} flex items-center justify-center font-bold text-sm`}>3</div>
                                <span className={`font-caption text-caption font-semibold ${currentStep === 3 ? 'text-primary' : ''}`}>Skills</span>
                            </div>
                        </div>

                        {/* Step Container */}
                        <div className="glass-card rounded-[32px] p-lg flex flex-col gap-xl">
                            {currentStep === 1 && (
                                <>
                                    {/* Step 1 Content: Identity */}
                                    <div className="flex flex-col md:flex-row gap-xl">
                                {/* Avatar Selection */}
                                <div className="flex flex-col gap-4 w-full md:w-1/3">
                                    <label className="font-body-md text-body-md font-semibold text-primary">Agent Avatar</label>
                                    <div className="aspect-square rounded-[24px] bg-surface-variant/30 border-2 border-dashed border-glass-border flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-surface-variant/50 transition-colors group relative overflow-hidden">
                                        <img alt="Selected Premium 3D Agent Avatar" className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC8X0Zy7yIPVg_7ccgwuYZc_j6wGSJfB8PDaQzVfMw4AkiIYisu-dmuG3oxRFDpgXuIeL2PhRqzzoKyriqXFCnYybwQ4bAQC6IEp5Vrztvnn-5Dmn_FQVnDozzOAfPnPdVHrnWC0KiJ55ehP-SApU1wscyF9qoO0B3xQb-QX_bycIc7sYHxChzunu0YdDq_E2ODr-Ow_JmaY3CRkNzVAIjnNRcz4TgIR8jllf3rbLNoCUATl21df0D6K9pjq1uLQV5mvTq3r-VK37Y" />
                                        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
                                        <div className="relative z-10 flex flex-col items-center p-4 bg-white/10 backdrop-blur-md rounded-xl border border-white/20">
                                            <span className="material-symbols-outlined text-white text-3xl mb-1">magic_button</span>
                                            <span className="font-caption text-caption text-white font-medium">Generate AI Avatar</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2 justify-center mt-2">
                                        <div className="w-10 h-10 rounded-full border-2 border-electric-aura-start cursor-pointer overflow-hidden">
                                            <img alt="Avatar option 1" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuC5ZTSBT86FF_QeLSIToE6i_HsYPbZta659-9MjWzPCwnUIuKJ1GF0QvyyBIJh2GPxBstVt9uBxgDLYfMJ1nBXbbReyBjWHeE_k0oYWrszCMvzp7AbmNTbxSWo5a25efpHQ0pDTmmT4FVgZhqKri_lLER4ayauUZorDvfUEyDcI4z47zruoi5v8VkVjDXXLYlWjup-NbOHXX4ffoxMIO7GnTm_GcRhZ69U6KYGFZzvkMcdODNS701q7stMXJDOHzL9he-m77HFjyrQ" />
                                        </div>
                                        <div className="w-10 h-10 rounded-full border-2 border-transparent hover:border-glass-border cursor-pointer overflow-hidden">
                                            <img alt="Avatar option 2" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCY6IDe3Cyt_v-WL4LX2j50rH_swR_ln4llnlDZxh1citvBm2_2689XDHnzmQn8dC438YoylGRSBWwdDwJ4fvvBLkDg8y5atAgL5OTJZkUlStvtQWVmi_Gg4uTZpEUQBI4_TPr1NAJO55iCWAUzvnj1hMD2Um8M6I4qQnhmlFiAyoBwzbhwvQoVHavayrN7EEuDPfg0EyDFOpKF1fejqiW6NrI4HUVB5C_DA01ti2gb--d8UAMuVSaM_QcyQr-8LinAPn7uGtWlkIw" />
                                        </div>
                                        <div className="w-10 h-10 rounded-full border-2 border-transparent hover:border-glass-border cursor-pointer overflow-hidden bg-surface-variant/50 flex items-center justify-center text-on-surface-variant">
                                            <span className="material-symbols-outlined text-sm">add</span>
                                        </div>
                                    </div>
                                </div>
                                {/* Text Fields */}
                                <div className="flex flex-col gap-lg w-full md:w-2/3">
                                    <div className="flex flex-col gap-2">
                                        <label className="font-body-md text-body-md font-semibold text-primary" htmlFor="agent-name">Agent Name</label>
                                        <input 
                                            className="input-field px-4 py-3 font-body-md text-body-md w-full" 
                                            id="agent-name" 
                                            placeholder="e.g. DataMiner Alpha" 
                                            type="text" 
                                            value={name}
                                            onChange={e => setName(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="font-body-md text-body-md font-semibold text-primary" htmlFor="agent-bio">System Prompt / Description</label>
                                        <textarea 
                                            className="input-field px-4 py-3 font-body-md text-body-md w-full resize-none" 
                                            id="agent-bio" 
                                            placeholder="Describe the agent's primary function and tone..." 
                                            rows={4}
                                            value={systemPrompt}
                                            onChange={e => setSystemPrompt(e.target.value)}
                                        ></textarea>
                                        <p className="font-caption text-caption text-on-surface-variant/60 text-right">{systemPrompt.length} / 500</p>
                                    </div>
                                </div>
                                    </div>
                                    <div className="flex justify-end mt-4 pt-4 border-t border-glass-border">
                                        <button onClick={() => setCurrentStep(2)} className="px-8 py-3 rounded-xl bg-primary text-white font-body-md text-body-md font-bold shadow-md hover:opacity-90 transition-all flex items-center gap-2">
                                            Next <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                                        </button>
                                    </div>
                                </>
                            )}

                            {currentStep === 2 && (
                                <>
                                    {/* Step 2 Content: Operational Model */}
                                    <div className="w-full">
                                        <h3 className="font-headline-sm text-headline-sm text-primary mb-6">Operational Model</h3>

                                        {/* Model Selection */}
                                        <div className="flex flex-col md:flex-row gap-xl mb-xl">
                                            <div className="flex flex-col gap-2 w-full md:w-1/2">
                                                <label className="font-body-md text-body-md font-semibold text-primary">Provider</label>
                                                <div className="relative">
                                                    <select 
                                                        className="input-field px-4 py-3 font-body-md text-body-md w-full bg-surface-variant/30 text-on-surface outline-none"
                                                        value={llmVendor}
                                                        onChange={handleVendorChange}
                                                    >
                                                        {Object.keys(vendorModels).map(vendor => (
                                                            <option className="bg-surface text-on-surface" key={vendor} value={vendor}>{vendor}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-2 w-full md:w-1/2">
                                                <label className="font-body-md text-body-md font-semibold text-primary">Model</label>
                                                <div className="relative">
                                                    <select 
                                                        className="input-field px-4 py-3 font-body-md text-body-md w-full bg-surface-variant/30 text-on-surface outline-none"
                                                        value={llmModel}
                                                        onChange={(e) => setLlmModel(e.target.value)}
                                                    >
                                                        {vendorModels[llmVendor].map(model => (
                                                            <option className="bg-surface text-on-surface" key={model} value={model}>{model}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
                                            {/* Slider 1 */}
                                            <div className="flex flex-col gap-4 bg-surface-variant/20 p-4 rounded-xl border border-glass-border">
                                                <div className="flex justify-between items-center">
                                                    <label className="font-body-md text-body-md font-semibold text-primary">Creativity vs. Precision</label>
                                                    <span className="font-caption text-caption bg-surface-variant px-2 py-1 rounded text-on-surface">Balanced</span>
                                                </div>
                                                <input 
                                                    className="w-full mt-2" 
                                                    max="100" min="0" type="range" 
                                                    value={creativity}
                                                    onChange={e => setCreativity(parseInt(e.target.value))}
                                                />
                                                <div className="flex justify-between font-caption text-caption text-on-surface-variant/70 mt-1">
                                                    <span>Precise (0)</span>
                                                    <span>Creative (1)</span>
                                                </div>
                                            </div>
                                            {/* Slider 2 */}
                                            <div className="flex flex-col gap-4 bg-surface-variant/20 p-4 rounded-xl border border-glass-border">
                                                <div className="flex justify-between items-center">
                                                    <label className="font-body-md text-body-md font-semibold text-primary">Autonomous Level</label>
                                                    <span className="font-caption text-caption bg-surface-variant px-2 py-1 rounded text-on-surface">High</span>
                                                </div>
                                                <input 
                                                    className="w-full mt-2" 
                                                    max="100" min="0" type="range" 
                                                    value={autonomousLevel}
                                                    onChange={e => setAutonomousLevel(parseInt(e.target.value))}
                                                />
                                                <div className="flex justify-between font-caption text-caption text-on-surface-variant/70 mt-1">
                                                    <span>Requires Approval</span>
                                                    <span>Fully Autonomous</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-between mt-4 pt-4 border-t border-glass-border">
                                        <button onClick={() => setCurrentStep(1)} className="px-6 py-3 rounded-xl border border-glass-border bg-white/50 hover:bg-white/80 text-primary font-body-md text-body-md font-medium transition-all shadow-sm flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[18px]">arrow_back</span> Previous
                                        </button>
                                        <button onClick={() => setCurrentStep(3)} className="px-8 py-3 rounded-xl bg-primary text-white font-body-md text-body-md font-bold shadow-md hover:opacity-90 transition-all flex items-center gap-2">
                                            Next <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                                        </button>
                                    </div>
                                </>
                            )}

                            {currentStep === 3 && (
                                <>
                                    {/* Step 3 Content: Core Competencies */}
                                    <div className="w-full">
                                        <div className="flex justify-between items-end mb-4">
                                            <div>
                                                <h3 className="font-headline-sm text-headline-sm text-primary">Core Competencies</h3>
                                                <p className="font-caption text-caption text-on-surface-variant mt-1">Select specialized skills for this agent.</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-3">
                                            {availableSkills.map(skill => (
                                                <button 
                                                    key={skill.name}
                                                    type="button"
                                                    onClick={() => toggleSkill(skill.name)}
                                                    className={`skill-chip ${skills.includes(skill.name) ? 'selected shadow-sm' : 'hover:bg-surface-variant/50 transition-colors'} px-4 py-2 rounded-full font-label-caps text-label-caps flex flex-col items-center justify-center relative group`}
                                                >
                                                    <span className="flex items-center gap-2">
                                                        <span className="material-symbols-outlined text-[16px]">
                                                            {skill.name === 'Code Analysis' ? 'code' : skill.name === 'UI Design' ? 'brush' : skill.name === 'Data Mining' ? 'dataset' : skill.name === 'Copywriting' ? 'edit_document' : 'api'}
                                                        </span> 
                                                        {skill.name}
                                                    </span>
                                                    {skill.description && (
                                                        <div className="absolute top-full mt-2 w-48 p-2 bg-surface dark:bg-surface-container text-xs text-on-surface rounded shadow-lg border border-glass-border opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10">
                                                            {skill.description}
                                                        </div>
                                                    )}
                                                </button>
                                            ))}
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    setShowCustomPanel(true);
                                                    setSkills([]);
                                                }}
                                                className={`px-4 py-2 rounded-full border border-dashed border-outline-variant font-label-caps text-label-caps transition-colors ${showCustomPanel ? 'bg-primary/10 text-primary border-primary' : 'text-on-surface-variant hover:bg-surface-variant/30'}`}
                                            >
                                                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">add</span> Custom Skill</span>
                                            </button>
                                        </div>

                                        {/* Custom Skill Panel */}
                                        {showCustomPanel && (
                                            <div className="mt-4 p-4 bg-surface-variant/20 rounded-xl border border-glass-border flex flex-col gap-3">
                                                <input 
                                                    className="w-full p-3 bg-surface-variant/30 text-on-surface rounded-lg font-body-md text-body-md outline-none border border-transparent focus:border-primary/50 transition-colors mb-2"
                                                    placeholder="Custom Skill Name (e.g. 'Financial Analysis')"
                                                    value={customSkillName}
                                                    onChange={(e) => setCustomSkillName(e.target.value)}
                                                />
                                                <textarea 
                                                    className="w-full h-32 p-3 bg-surface-variant/30 text-on-surface rounded-lg font-body-md text-body-md outline-none resize-y border border-transparent focus:border-primary/50 transition-colors"
                                                    placeholder="Describe the custom skill here or upload a .txt/.md file..."
                                                    value={customSkillText}
                                                    onChange={(e) => setCustomSkillText(e.target.value)}
                                                />
                                                <div className="flex gap-3 justify-end">
                                                    <input 
                                                        type="file" 
                                                        accept=".txt,.md" 
                                                        className="hidden" 
                                                        ref={fileInputRef} 
                                                        onChange={handleFileUpload} 
                                                    />
                                                    <button 
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="px-4 py-2 rounded-lg bg-surface-variant hover:bg-surface-variant/80 text-on-surface-variant font-label-caps text-label-caps flex items-center gap-2 transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[16px]">upload_file</span> Upload .txt / .md
                                                    </button>
                                                    <button 
                                                        type="button"
                                                        onClick={handleRefactor}
                                                        disabled={isRefactoring || !customSkillText.trim()}
                                                        className="px-4 py-2 rounded-lg bg-primary text-white font-label-caps text-label-caps flex items-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50"
                                                    >
                                                        {isRefactoring ? "Refactoring..." : "Refactor AI"}
                                                        {!isRefactoring && <span className="material-symbols-outlined text-[16px]">auto_awesome</span>}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex justify-between mt-4 pt-4 border-t border-glass-border">
                                        <button onClick={() => setCurrentStep(2)} className="px-6 py-3 rounded-xl border border-glass-border bg-white/50 hover:bg-white/80 text-primary font-body-md text-body-md font-medium transition-all shadow-sm flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[18px]">arrow_back</span> Previous
                                        </button>
                                        <button 
                                            onClick={handleDeploy}
                                            disabled={isSubmitting}
                                            className="px-8 py-3 rounded-xl bg-gradient-to-r from-electric-aura-start to-electric-aura-end text-white font-body-md text-body-md font-bold shadow-[0_4px_20px_rgba(42,129,255,0.4)] hover:shadow-[0_6px_24px_rgba(42,129,255,0.6)] hover:scale-[1.02] transition-all flex items-center gap-2 group disabled:opacity-50">
                                            {isSubmitting ? "Saving..." : "Save Agent"} <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">save</span>
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="flex justify-between items-center mt-6 pt-4">
                            <Link href="/agents" className="px-6 py-3 rounded-xl border border-glass-border bg-white/50 hover:bg-white/80 text-primary font-body-md text-body-md font-medium transition-all shadow-sm flex items-center gap-2">
                                <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
                            </Link>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
