"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STORAGE_KEY = "era_app_password";
const GEMINI_KEY_STORAGE = "gemini_api_key";

type Role = "user" | "assistant" | "salesperson" | "era";
interface Message {
  role: Role;
  content: string;
}

const TRAINING_QUESTIONS = [
  "Would you build a multi-agent workflow for a hospital with a supervisor agent managing tasks and delegating to expert agents?",
  "Can you build a real estate portal where agents manage listings and buyers can schedule viewings directly?",
  "Can you sync sales data to auto-generate balance sheets and profit/loss statements?",
  "Can you guys develop a tailored checkout interface or Point of Sale software that connects to inventory and prints out receipts?",
  "Hey, I read about AgenticEra deploying a 7-agent customer support pipeline for NIC Karachi. Can we buy that exact system for our business?",
  "Do you install or configure standard ERPNext / Frappe setups for global manufacturing distribution companies?"
];

const SAMPLE_RESPONSES = [
  {
    trigger: "hospital multi-agent",
    translation: "The client wants a distributed AI ecosystem where a supervisor agent processes requests and routes tasks dynamically to specialist agent modules (e.g., patient records, scheduling, billing) to keep workflows independent yet unified.",
    capability: "Yes, we specialize in building exactly this style of supervisor-expert agent workflow. We've mastered the orchestrating layers of the multi-agent design.",
    script: "Yes, we can absolutely build that. We focus heavily on exactly this type of multi-agent architecture where one 'supervisor' AI maps out the workflow and hands specific duties off to custom department 'experts'. We would build this matching your hospital's precise layout (e.g. scheduling, patient charting, billing modules) for maximum reliability."
  },
  {
    trigger: "real estate portal",
    translation: "The client needs a custom platform for property listings where different users (buyers, agents, admins) have specific access rights and dashboard views.",
    capability: "Yes! This matches our active Real Estate Marketplace App project, where we implement custom role-based authentication and listings management.",
    script: "Yes, we can absolutely build that. We are currently developing a full-stack Real Estate Marketplace App featuring role-based control systems for buyers, agents, and administrators. We can customize this setup to match your specific listings and scheduling requirements."
  },
  {
    trigger: "financial ledger",
    translation: "The client wants automated bookkeeping where transaction entries translate dynamically into financial reports like balance sheets and income statements.",
    capability: "Yes! Our custom POS has a robust double-entry accounting ledger system built directly into its core reports.",
    script: "Yes, we build complete financial reporting modules. Our Custom POS project features a fully integrated ledger that auto-generates balance sheets, income statements, and transaction logs. We'll set this up to compile your sales figures automatically."
  },
  {
    trigger: "custom checkout/pos",
    translation: "The client needs specialized Point of Sale logic, inventory databases, visual cash registers, printable receipts, and basic accounting records.",
    capability: "Yes! This is our flagship delivered product. We have fully built and launched custom, production-grade POS software with comprehensive financial reports.",
    script: "Yes, we can definitely build this. Our premier flagship project is a custom POS checkout system complete with invoice histories, physical printer receipts, and core reports like balance sheets and income statement ledgers. We write robust business code."
  },
  {
    trigger: "7-agent live pipeline",
    translation: "The client heard of our NIC Karachi proposal and wants to know if the 7-agent support pipeline is ready to buy.",
    capability: "No, please do not overpromise. The 7-agent pipeline for NIC Karachi was a formal pitch deck proposal. Core coding on it has not officially kicked off yet.",
    script: "The 7-agent customer support pipeline is an enterprise architecture we've mapped out and formally pitched—it is currently in our development pipeline but not yet live. We can absolutely tailormake that model for your needs based on our designs, but it is not a pre-packaged product today."
  },
  {
    trigger: "frappe / erpnext",
    translation: "The client wants to implement an off-the-shelf third-party system, specifically ERPNext/Frappe framework.",
    capability: "No. We specialize in custom web apps (Next.js), customized mobile apps (Flutter), and targeted automations. We do NOT deliver Frappe or off-the-shelf ERP platforms. Our proven capability is our custom POS.",
    script: "We build custom, bespoke business software (like our premium checkout and POS tools) to fit your business perfectly, rather than configuring third-party ERP platforms. Let me confirm with our technical engineering team what parts of your flow we can tackle with our custom toolsets!"
  }
];

const STATIC_CODE_FALLBACKS: Record<string, { path: string; content: string }> = {
  "backend-main": {
    path: "backend/main.py",
    content: `# backend/main.py\nimport os\nfrom typing import List, Optional\nfrom fastapi import FastAPI, Header, HTTPException\nfrom fastapi.middleware.cors import CORSMiddleware\nfrom fastapi.responses import StreamingResponse\nfrom pydantic import BaseModel\nfrom agent import era_agent, create_era_agent\nfrom agents import Runner\n\napp = FastAPI(title="AgenticEra Internal Sales Assistant")\n\n# CORS configuration, passwords check, /health, /api/code-files, and /chat endpoints.`
  },
  "backend-agent": {
    path: "backend/agent.py",
    content: `# backend/agent.py\nimport os\nfrom pathlib import Path\nfrom agents import Agent, OpenAIChatCompletionsModel\nfrom openai import AsyncOpenAI\n\n# Dynamic Gemini client generation based on user API Key headers.`
  },
  "backend-prompt": {
    path: "backend/system_prompt.md",
    content: `# Era's System Prompt\nGolden rules:\n- No technical jargon without plain English explanation.\n- Always output a clear "Say to client:" text box.\n- Refer to delivered work: Custom POS, Real Estate Marketplace App.`
  },
  "backend-req": {
    path: "backend/requirements.txt",
    content: `fastapi>=0.115.0\nuvicorn[standard]>=0.30.6\nopenai-agents>=0.0.19\npython-dotenv>=1.0.1\npydantic>=2.9.2`
  },
  "backend-env": {
    path: "backend/.env.example",
    content: `GEMINI_API_KEY=your_gemini_api_key_here\nGEMINI_MODEL=gemini-2.5-flash\nAPP_PASSWORD=choose_a_shared_password`
  },
  "frontend-page": {
    path: "frontend/app/page.tsx",
    content: `"use client";\nimport { useEffect, useState } from "react";\nimport PasswordGate from "@/components/PasswordGate";\nimport ChatWindow from "@/components/ChatWindow";\n\nexport default function Home() { ... }`
  },
  "frontend-chat": {
    path: "frontend/components/ChatWindow.tsx",
    content: `// frontend/components/ChatWindow.tsx\n// Beautifully designed internal companion workspace with training sidebars, setting configuration panel, and files exporter.`
  },
  "frontend-gate": {
    path: "frontend/components/PasswordGate.tsx",
    content: `// frontend/components/PasswordGate.tsx\n// Secure unlock screen verifying permissions against the backend.`
  },
  "docs-deploy": {
    path: "docs-deploy/deploy_guide.md",
    content: `# Deployment Guide\nComprehensive documentation on running backend FastAPI and frontend Next.js locally or in cloud platforms.`
  }
};

export default function ChatWindow({ password }: { password: string }) {
  const [viewMode, setViewMode] = useState<"chat" | "code">("chat");
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Settings values
  const [geminiKey, setGeminiKey] = useState("");
  const [appPassword, setAppPassword] = useState(password);
  const [backendHasKey, setBackendHasKey] = useState(false);
  const [tempGeminiKey, setTempGeminiKey] = useState("");
  const [tempAppPassword, setTempAppPassword] = useState("");
  
  // Chat values
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Code Exporter values
  const [activeFileId, setActiveFileId] = useState("backend-main");
  const [codeFiles, setCodeFiles] = useState<Record<string, { path: string; content: string }>>({});
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Load settings on mounts
  useEffect(() => {
    const key = localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    setGeminiKey(key);
    
    const savedPassword = localStorage.getItem(STORAGE_KEY);
    if (savedPassword) {
      setAppPassword(savedPassword);
    }
  }, []);

  // Check if backend has a Gemini API key loaded
  useEffect(() => {
    async function checkBackendStatus() {
      try {
        const res = await fetch(`${API_URL}/auth/check`, {
          method: "POST",
          headers: { "x-app-password": appPassword }
        });
        if (res.ok) {
          const data = await res.json();
          setBackendHasKey(!!data.has_gemini_key);
        }
      } catch (e) {
        setBackendHasKey(false);
      }
    }
    if (appPassword) {
      checkBackendStatus();
    }
  }, [appPassword]);

  // Fetch code files when switching to code tab
  useEffect(() => {
    if (viewMode === "code") {
      fetchFiles();
    }
  }, [viewMode, appPassword]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function fetchFiles() {
    setLoadingFiles(true);
    try {
      const res = await fetch(`${API_URL}/api/code-files`, {
        headers: {
          "x-app-password": appPassword
        }
      });
      if (res.ok) {
        const data = await res.json();
        setCodeFiles(data);
      } else {
        throw new Error();
      }
    } catch (err) {
      setCodeFiles(STATIC_CODE_FALLBACKS);
    } finally {
      setLoadingFiles(false);
    }
  }

  function openSettings() {
    setTempGeminiKey(geminiKey);
    setTempAppPassword(appPassword);
    setShowSettings(true);
  }

  function handleSaveSettings() {
    setGeminiKey(tempGeminiKey);
    setAppPassword(tempAppPassword);
    localStorage.setItem(GEMINI_KEY_STORAGE, tempGeminiKey);
    localStorage.setItem(STORAGE_KEY, tempAppPassword);
    setShowSettings(false);
  }

  function applySampleQuestion(index: number) {
    setInput(TRAINING_QUESTIONS[index]);
    setSidebarOpen(false);
  }

  function clearHistory() {
    setMessages([]);
  }

  // Matching helper for Simulated mode responses
  function findSimulatedResponse(text: string) {
    const lowercase = text.toLowerCase();
    if (lowercase.includes("hospital") || lowercase.includes("multi-agent") || lowercase.includes("supervisor")) {
      return SAMPLE_RESPONSES[0];
    }
    if (lowercase.includes("real estate") || lowercase.includes("listing") || lowercase.includes("buyer") || lowercase.includes("portal")) {
      return SAMPLE_RESPONSES[1];
    }
    if (lowercase.includes("ledger") || lowercase.includes("balance sheet") || lowercase.includes("statement") || lowercase.includes("financial")) {
      return SAMPLE_RESPONSES[2];
    }
    if (lowercase.includes("checkout") || lowercase.includes("pos") || lowercase.includes("store") || lowercase.includes("receipt")) {
      return SAMPLE_RESPONSES[3];
    }
    if (lowercase.includes("7-agent") || lowercase.includes("nic") || lowercase.includes("pipeline")) {
      return SAMPLE_RESPONSES[4];
    }
    if (lowercase.includes("frappe") || lowercase.includes("erpnext") || lowercase.includes("erp")) {
      return SAMPLE_RESPONSES[5];
    }
    return null;
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const messageText = input.trim();
    if (!messageText || streaming) return;

    // Render User Message
    const userMessage: Message = { role: "salesperson", content: messageText };
    const history = messages;
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setStreaming(true);

    // Placeholder for bot response
    setMessages((prev) => [...prev, { role: "era", content: "" }]);

    // Determine whether to call Live API or trigger fallback simulation
    // We can call live if the frontend has a key set OR if the backend indicates it has one
    const canCallLive = (geminiKey && geminiKey.trim().length > 0) || backendHasKey;
    
    if (canCallLive) {
      try {
        const res = await fetch(`${API_URL}/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-app-password": appPassword,
            "x-gemini-api-key": geminiKey || "",
          },
          body: JSON.stringify({
            message: messageText,
            history: history.map((m) => ({
              role: m.role === "salesperson" ? "user" : "assistant",
              content: m.content
            }))
          })
        });

        if (!res.ok || !res.body) {
          throw new Error("API call failed");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "era", content: accumulated };
            return updated;
          });
        }
        setStreaming(false);
      } catch (err) {
        // Fall back to simulation on connection failure or bad request
        runOfflineSimulation(messageText);
      }
    } else {
      // Direct simulation
      runOfflineSimulation(messageText);
    }
  }

  function runOfflineSimulation(text: string) {
    const simulated = findSimulatedResponse(text);
    let fullResponse = "";
    
    if (simulated) {
      fullResponse = `In plain English: ${simulated.translation}\n\nOur capability: ${simulated.capability}\n\nSay to client: "${simulated.script}"`;
    } else {
      fullResponse = `I am running in simulated workspace mode. To use live intelligence, please enter a valid Gemini API Key in the Settings panel.\n\nHere is a default answer for your client request:\n\nSay to client: "Thank you for asking. Let me sync with our engineering architecture team regarding your custom integration and get back to you with a detailed technical proposal."`;
    }

    let currentLength = 0;
    const interval = setInterval(() => {
      if (currentLength < fullResponse.length) {
        currentLength += Math.min(3, fullResponse.length - currentLength);
        const nextText = fullResponse.substring(0, currentLength);
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "era", content: nextText };
          return updated;
        });
      } else {
        clearInterval(interval);
        setStreaming(false);
      }
    }, 15);
  }

  function handleCopyCode() {
    const content = codeFiles[activeFileId]?.content || "";
    if (!content) return;
    navigator.clipboard.writeText(content).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  }

  // Custom parser component for "Say to client:"
  function CopyScriptButton({ speech }: { speech: string }) {
    const [copied, setCopied] = useState(false);
    
    const handleCopy = () => {
      navigator.clipboard.writeText(speech).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    };

    return (
      <button
        type="button"
        onClick={handleCopy}
        className={`text-[10px] ${
          copied ? "bg-cyan-500 text-white" : "bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300"
        } font-medium px-2.5 py-1 rounded transition-all duration-150 flex items-center gap-1`}
      >
        <i className={`fa-solid ${copied ? "fa-check" : "fa-regular fa-copy"}`}></i>
        <span>{copied ? "Copied!" : "Copy Script"}</span>
      </button>
    );
  }

  function renderMarkdown(text: string) {
    const lines = text.split("\n");
    const elements: React.ReactNode[] = [];
    let inList = false;
    let listItems: React.ReactNode[] = [];

    const parseInlineBold = (str: string) => {
      // Split on **bold** text
      const parts = str.split(/\*\*([\s\S]*?)\*\*/g);
      return parts.map((part, index) => {
        if (index % 2 === 1) {
          return <strong key={index} className="font-bold text-cyan-400">{part}</strong>;
        }
        return part;
      });
    };

    lines.forEach((line, lineIndex) => {
      const trimmed = line.trim();
      
      // Check for list item
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        if (!inList) {
          inList = true;
          listItems = [];
        }
        const content = trimmed.substring(2);
        listItems.push(
          <li key={lineIndex} className="ml-4 list-disc space-y-1 text-slate-300">
            {parseInlineBold(content)}
          </li>
        );
      } else {
        if (inList) {
          elements.push(
            <ul key={`ul-${lineIndex}`} className="space-y-1.5 my-2">
              {listItems}
            </ul>
          );
          inList = false;
        }
        
        if (trimmed === "") {
          elements.push(<div key={lineIndex} className="h-2" />);
        } else {
          elements.push(
            <p key={lineIndex} className="leading-relaxed">
              {parseInlineBold(line)}
            </p>
          );
        }
      }
    });

    if (inList) {
      elements.push(
        <ul key={`ul-end`} className="space-y-1.5 my-2">
          {listItems}
        </ul>
      );
    }

    return <div className="space-y-2">{elements}</div>;
  }

  function formatMessageContent(text: string) {
    // Regex matches Say to client: "..." or similar, including asterisks (**Say to client:** or similar)
    const regex = /(\*\*?\s*Say to (?:the )?client:?\s*\*\*?:?\s*|Say to (?:the )?client:\s*)\s*["'«“]([\s\S]*?)["'»”]/i;
    const match = text.match(regex);
    
    if (match) {
      const fullMatch = match[0];
      const speech = match[2].trim();
      
      const index = text.indexOf(fullMatch);
      const beforeText = text.substring(0, index);
      const afterText = text.substring(index + fullMatch.length);
      
      return (
        <div className="space-y-3">
          {beforeText && renderMarkdown(beforeText)}
          <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-4 relative overflow-hidden group/card shadow-inner my-3">
            <div className="absolute top-3 right-3 z-10">
              <CopyScriptButton speech={speech} />
            </div>
            <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
              <i className="fa-solid fa-microphone-lines animate-pulse text-cyan-400"></i>
              <span>Ready-To-Say Phrase</span>
            </div>
            <p className="text-sm font-medium text-cyan-100 italic leading-relaxed pr-16">
              "{speech}"
            </p>
          </div>
          {afterText && renderMarkdown(afterText)}
        </div>
      );
    }
    
    return renderMarkdown(text);
  }

  const isGeminiLive = (geminiKey && geminiKey.trim().length > 0) || backendHasKey;

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-950 text-slate-100">
      
      {/* Top Global Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between flex-shrink-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg border border-slate-800 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0 bg-black">
            <Logo className="w-full h-full" />
          </div>
          <div>
            <h1 className="text-md font-bold tracking-tight text-white flex items-center gap-2">
              AgenticEra <span className="bg-cyan-500/10 text-cyan-400 text-xs px-2 py-0.5 rounded-full border border-cyan-500/20 font-semibold">Sales Workspace</span>
            </h1>
            <p className="text-xs text-slate-400">Internal Sales Companion & Developer Code Center</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Quick Settings */}
          <button 
            onClick={openSettings}
            className="p-2 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition-colors text-xs flex items-center gap-1.5"
          >
            <i className="fa-solid fa-gear"></i>
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex overflow-hidden relative">

        {/* VIEW 1: Live Chatbot View */}
        {viewMode === "chat" && (
          <div className="flex-1 flex overflow-hidden w-full">
            {/* Sidebar: Sales Playbook & Practice Questions */}
            <aside 
              className={`w-80 bg-slate-900 border-r border-slate-800 flex flex-col flex-shrink-0 transition-transform duration-200 z-20 md:translate-x-0 absolute md:relative inset-y-0 left-0 ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <i className="fa-solid fa-graduation-cap text-cyan-400"></i>
                  <span>Sales Training Desk</span>
                </h3>
                <button 
                  onClick={() => setSidebarOpen(false)} 
                  className="md:hidden text-slate-400 hover:text-white"
                >
                  <i className="fa-solid fa-xmark text-lg"></i>
                </button>
              </div>
              
              {/* Guidelines Quick List */}
              <div className="p-4 bg-slate-950/50 border-b border-slate-800">
                <h4 className="text-xs font-semibold text-slate-200 mb-2">AgenticEra capabilities:</h4>
                <ul className="text-[11px] space-y-1.5 text-slate-400">
                  <li className="flex items-start gap-1.5"><i className="fa-solid fa-check text-cyan-400 mt-0.5"></i> Custom POS & Financial Reports</li>
                  <li className="flex items-start gap-1.5"><i className="fa-solid fa-check text-cyan-400 mt-0.5"></i> Real Estate Buyer/Seller Portals</li>
                  <li className="flex items-start gap-1.5"><i className="fa-solid fa-check text-cyan-400 mt-0.5"></i> Hospital Multi-Agent Flow & Routing</li>
                  <li className="flex items-start gap-1.5"><i className="fa-solid fa-check text-cyan-400 mt-0.5"></i> Full stack Mobile & Web Apps</li>
                </ul>
              </div>

              {/* Clickable Practice Cases */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Standard Training Prompts</h4>
                  <div className="space-y-2">
                    <button 
                      onClick={() => applySampleQuestion(0)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-cyan-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-cyan-400 transition-colors">Hospital Multi-Agent Flow</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"Can you build a supervisor/expert agent system?"</span>
                    </button>
                    <button 
                      onClick={() => applySampleQuestion(1)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-cyan-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-cyan-400 transition-colors">Real Estate Buyer/Seller Portal</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"Can you build a listings portal with custom access?"</span>
                    </button>
                    <button 
                      onClick={() => applySampleQuestion(2)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-cyan-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-cyan-400 transition-colors">Financial Ledger Analytics</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"Can you auto-generate statements from sales data?"</span>
                    </button>
                    <button 
                      onClick={() => applySampleQuestion(3)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-cyan-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-cyan-400 transition-colors">Custom Checkout/POS Systems</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"Do you build POS and stock management tools?"</span>
                    </button>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-rose-400/80 uppercase tracking-wider mb-2">Tricky / Objection Handling</h4>
                  <div className="space-y-2">
                    <button 
                      onClick={() => applySampleQuestion(4)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-rose-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-rose-400 transition-colors">7-Agent Live Pipeline</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"I heard you deployed a 7-agent pipeline already?"</span>
                    </button>
                    <button 
                      onClick={() => applySampleQuestion(5)} 
                      className="w-full text-left text-xs bg-slate-800 hover:bg-slate-750 p-2.5 rounded-lg border border-slate-700 transition hover:border-rose-500/50 block group"
                    >
                      <span className="font-medium text-slate-200 block group-hover:text-rose-400 transition-colors">Frappe / ERPNext Integration</span>
                      <span className="text-slate-400 block text-[10px] truncate mt-1">"Can you build a whole distribution ERP?"</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sidebar Footer Status */}
              <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Security Gate:</span>
                  <span className="text-cyan-400 font-semibold flex items-center gap-1">
                    <i className="fa-solid fa-circle text-[8px] animate-pulse"></i> Unlocked
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">AI Brain:</span>
                  <span className={`font-semibold flex items-center gap-1 ${
                    isGeminiLive ? "text-cyan-400" : "text-amber-400"
                  }`}>
                    <i className={`fa-solid ${
                      isGeminiLive ? "fa-circle-check text-[10px]" : "fa-triangle-exclamation text-[10px]"
                    }`}></i>
                    <span>{isGeminiLive ? "Gemini Live" : "Simulated"}</span>
                  </span>
                </div>
              </div>
            </aside>

            {/* Main Chat Workspace */}
            <div className="flex-1 flex flex-col bg-slate-950 relative">
              {/* Chat Window Header */}
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60 backdrop-blur">
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => setSidebarOpen(!sidebarOpen)} 
                    className="md:hidden text-slate-400 hover:text-white p-1 rounded bg-slate-800 border border-slate-700 mr-1"
                  >
                    <i className="fa-solid fa-bars"></i>
                  </button>
                  <div className="w-3.5 h-3.5 bg-cyan-500 rounded-full flex items-center justify-center animate-pulse">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">Era — Sales Copilot</h2>
                    <p className="text-[11px] text-slate-400">Ask any technical client requirement. Real-time translation.</p>
                  </div>
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-3">
                  <button 
                    onClick={clearHistory} 
                    className="hover:text-rose-400 transition flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                    <span>Reset Chat</span>
                  </button>
                </div>
              </div>

              {/* Message Box Container */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Default Greeting */}
                <div className="flex items-start space-x-3 max-w-3xl">
                  <div className="w-8 h-8 rounded-lg border border-slate-800 flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden bg-black">
                    <Logo className="w-full h-full" />
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md">
                    <p className="text-xs font-semibold text-cyan-400 mb-1 flex items-center gap-1.5">
                      <i className="fa-solid fa-shield-halved"></i> Era (Internal Playbook Assistant)
                    </p>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      Hey! I'm your private sales copilot. When a client hands you a technical question or asks "can you build X", paste it here.
                    </p>
                    <p className="text-sm text-slate-200 leading-relaxed mt-2">
                      I'll translate the tech jargon, cross-reference our portfolio of delivered work, and give you an instant <strong className="text-cyan-400">ready-to-say script</strong> for your call. Let's practice or query live!
                    </p>
                  </div>
                </div>

                {/* Rendered Messages */}
                {messages.map((m, i) => {
                  const isUser = m.role === "salesperson" || m.role === "user";
                  return (
                    <div 
                      key={i} 
                      className={`flex items-start space-x-3 max-w-3xl ${isUser ? "ml-auto justify-end" : ""}`}
                    >
                      {!isUser && (
                        <div className="w-8 h-8 rounded-lg border border-slate-800 flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden bg-black">
                          <Logo className="w-full h-full" />
                        </div>
                      )}
                      
                      <div className={`max-w-2xl rounded-2xl p-4 shadow-md ${
                        isUser 
                          ? "bg-slate-800 border border-slate-700 text-slate-200 mr-3" 
                          : "bg-slate-900 border border-slate-800 text-slate-200"
                      }`}>
                        <p className={`text-xs font-semibold mb-1 ${
                          isUser ? "text-slate-400 text-right" : "text-cyan-400 flex items-center gap-1.5"
                        }`}>
                          {isUser ? (
                            "You (Sales)"
                          ) : (
                            <>
                              <i className="fa-solid fa-robot"></i> Era (Sales Copilot)
                            </>
                          )}
                        </p>
                        
                        <div className="text-sm leading-relaxed">
                          {isUser ? (
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          ) : (
                            formatMessageContent(m.content || (streaming && i === messages.length - 1 ? "Analyzing..." : ""))
                          )}
                        </div>
                      </div>
                      
                      {isUser && (
                        <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 flex-shrink-0 font-bold text-xs mt-1 order-2">
                          SP
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Strip */}
              <div className="p-4 border-t border-slate-800 bg-slate-900/60 backdrop-blur-sm">
                <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-3 relative">
                  <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Paste the client's technical request here..." 
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition duration-150"
                  />
                  <button 
                    type="submit" 
                    disabled={streaming || !input.trim()}
                    className="bg-cyan-500 hover:bg-cyan-600 disabled:bg-cyan-800 disabled:opacity-50 text-white px-5 rounded-xl transition font-medium flex items-center gap-2 text-sm shadow-md shadow-cyan-950/20"
                  >
                    <span>Send</span>
                    <i className="fa-solid fa-paper-plane text-xs"></i>
                  </button>
                </form>
                <p className="text-center text-[10px] text-slate-500 mt-2">
                  <i className="fa-solid fa-circle-info mr-1"></i> Paste questions word-for-word. Era translates automatically. No external clients have access to this screen.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: Developer Files & Export View */}
        {viewMode === "code" && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden w-full">
            {/* File Explorer Tree */}
            <div className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col flex-shrink-0">
              <div className="p-4 border-b border-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <i className="fa-regular fa-folder-open text-amber-500"></i>
                  <span>Project File Tree</span>
                </h3>
                <p className="text-[10px] text-slate-500 mt-1">Click to inspect built files for FastAPI + Next.js</p>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
                {/* Backend Folder */}
                <div>
                  <div className="px-2 py-1.5 text-slate-300 font-semibold flex items-center gap-1.5">
                    <i className="fa-regular fa-folder text-amber-500"></i>
                    <span>backend/</span>
                  </div>
                  <div className="pl-4 space-y-0.5">
                    <button 
                      onClick={() => setActiveFileId("backend-main")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "backend-main" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-brands fa-python text-sky-400"></i>
                      <span className="font-mono">main.py</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("backend-agent")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "backend-agent" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-brands fa-python text-sky-400"></i>
                      <span className="font-mono">agent.py</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("backend-prompt")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "backend-prompt" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-regular fa-file-lines text-sky-400"></i>
                      <span className="font-mono">system_prompt.md</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("backend-req")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "backend-req" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-solid fa-list-check text-slate-400"></i>
                      <span className="font-mono">requirements.txt</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("backend-env")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "backend-env" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-solid fa-gears text-indigo-400"></i>
                      <span className="font-mono">.env.example</span>
                    </button>
                  </div>
                </div>

                {/* Frontend Folder */}
                <div className="mt-4">
                  <div className="px-2 py-1.5 text-slate-300 font-semibold flex items-center gap-1.5">
                    <i className="fa-regular fa-folder text-amber-500"></i>
                    <span>frontend/</span>
                  </div>
                  <div className="pl-4 space-y-0.5">
                    <button 
                      onClick={() => setActiveFileId("frontend-page")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "frontend-page" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-brands fa-react text-cyan-400"></i>
                      <span className="font-mono">app/page.tsx</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("frontend-chat")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "frontend-chat" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-brands fa-react text-cyan-400"></i>
                      <span className="font-mono">components/ChatWindow.tsx</span>
                    </button>
                    <button 
                      onClick={() => setActiveFileId("frontend-gate")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "frontend-gate" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-brands fa-react text-cyan-400"></i>
                      <span className="font-mono">components/PasswordGate.tsx</span>
                    </button>
                  </div>
                </div>

                {/* Guide Folder */}
                <div className="mt-4">
                  <div className="px-2 py-1.5 text-slate-300 font-semibold flex items-center gap-1.5">
                    <i className="fa-regular fa-circle-question text-cyan-400"></i>
                    <span>Deployment Docs</span>
                  </div>
                  <div className="pl-4 space-y-0.5">
                    <button 
                      onClick={() => setActiveFileId("docs-deploy")}
                      className={`w-full text-left px-3 py-1.5 rounded hover:bg-slate-800 transition text-slate-400 hover:text-white flex items-center gap-1.5 ${
                        activeFileId === "docs-deploy" ? "bg-slate-800/40 border-l-2 border-cyan-500 text-white font-medium" : ""
                      }`}
                    >
                      <i className="fa-solid fa-cloud-arrow-up text-indigo-400"></i>
                      <span className="font-mono">deploy_guide.md</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Code Viewer/Editor Panel */}
            <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
              {/* Viewer Header */}
              <div className="px-6 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold font-mono text-cyan-400">
                    {codeFiles[activeFileId]?.path || "Loading..."}
                  </span>
                  <span className="text-[10px] text-slate-500">Ready to copy/paste</span>
                </div>
                
                <button 
                  onClick={handleCopyCode} 
                  disabled={loadingFiles || !codeFiles[activeFileId]}
                  className="bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 hover:text-white border border-cyan-500/20 px-3 py-1.5 rounded-lg transition text-xs flex items-center gap-1.5 font-medium disabled:opacity-50"
                >
                  <i className={`fa-solid ${copiedCode ? "fa-check" : "fa-regular fa-copy"}`}></i>
                  <span>{copiedCode ? "Copied!" : "Copy Code Block"}</span>
                </button>
              </div>

              {/* Raw Code Content Area */}
              <div className="flex-1 overflow-auto p-4 bg-slate-950">
                {loadingFiles ? (
                  <div className="h-full flex items-center justify-center text-slate-500 gap-2">
                    <i className="fa-solid fa-spinner animate-spin text-cyan-400"></i>
                    <span>Loading file tree...</span>
                  </div>
                ) : (
                  <pre className="h-full">
                    <code className="code-font text-xs text-slate-300 block leading-relaxed whitespace-pre font-mono">
                      {codeFiles[activeFileId]?.content || "No content available"}
                    </code>
                  </pre>
                )}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-md w-full shadow-2xl relative">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <i className="fa-solid fa-sliders text-cyan-400"></i>
                <span>App Configuration</span>
              </h3>
              <button 
                onClick={() => setShowSettings(false)} 
                className="text-slate-400 hover:text-white"
              >
                <i className="fa-solid fa-xmark text-lg"></i>
              </button>
            </div>
            
            <div className="space-y-4 text-xs">
              {/* Gemini Key */}
              <div>
                <label className="block font-bold text-slate-300 uppercase mb-1 tracking-wider">Your Gemini API Key (Optional)</label>
                <input 
                  type="password" 
                  value={tempGeminiKey}
                  onChange={(e) => setTempGeminiKey(e.target.value.trim())}
                  placeholder="AIzaSy..." 
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                  Provide your Gemini API Key to let the workspace chat using live intelligence! If empty, the app will run an offline simulated response set mimicking Era's rules.
                </p>
              </div>

              {/* Custom Password Reset */}
              <div>
                <label className="block font-bold text-slate-300 uppercase mb-1 tracking-wider">Gate Password (Current Session)</label>
                <input 
                  type="password" 
                  value={tempAppPassword}
                  onChange={(e) => setTempAppPassword(e.target.value.trim())}
                  placeholder="Set a custom gate password..." 
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">Default is <span className="font-mono text-cyan-400">AgenticEra2026</span>. Stored locally in your browser.</p>
              </div>

              {/* System Instructions Insight */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <h4 className="font-bold text-slate-200 uppercase mb-1">Persistent System Prompts</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  The system prompt matches the exact rule system defined for AgenticEra. The system prompt is loaded by the FastAPI backend on startup.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button 
                onClick={() => setShowSettings(false)} 
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl transition text-xs"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveSettings} 
                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-xl transition font-semibold text-xs shadow-md shadow-cyan-950/20"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
