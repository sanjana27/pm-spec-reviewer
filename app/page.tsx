"use client";

import { useState, useRef } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, Tooltip,
} from "recharts";
import type {
  SpecReview, DimensionReview, ReviewerPerspective,
  RAIImplication, ActionItem, VaguenessFlag, RegulatoryFlag, MaturityLevel,
} from "@/lib/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor5(score: number): string {
  if (score === -1) return "text-slate-500";
  if (score <= 1.5) return "text-red-400";
  if (score <= 2.5) return "text-orange-400";
  if (score <= 3.5) return "text-yellow-400";
  return "text-emerald-400";
}

function scoreBg5(score: number): string {
  if (score === -1) return "bg-slate-800 border-slate-700";
  if (score <= 1.5) return "bg-red-950/40 border-red-800/50";
  if (score <= 2.5) return "bg-orange-950/40 border-orange-800/50";
  if (score <= 3.5) return "bg-yellow-950/30 border-yellow-800/50";
  return "bg-emerald-950/30 border-emerald-800/50";
}

function scoreBarColor(score: number): string {
  if (score <= 1.5) return "#ef4444";
  if (score <= 2.5) return "#f97316";
  if (score <= 3.5) return "#eab308";
  return "#22c55e";
}

function scoreLabel5(score: number): string {
  if (score === -1) return "N/A";
  if (score <= 1.5) return "Critical Gap";
  if (score <= 2.5) return "Significant Weakness";
  if (score <= 3.5) return "Meets Bar";
  if (score < 5)   return "Strong";
  return "Exemplary";
}

function priorityBadge(priority: string): string {
  if (priority === "critical") return "bg-red-500/20 text-red-300 border-red-500/30";
  if (priority === "important") return "bg-orange-500/20 text-orange-300 border-orange-500/30";
  return "bg-blue-500/20 text-blue-300 border-blue-500/30";
}

function severityBadge(severity: string): string {
  if (severity === "blocking") return "bg-red-500/20 text-red-300 border border-red-500/30";
  if (severity === "major")    return "bg-orange-500/20 text-orange-300 border border-orange-500/30";
  return "bg-slate-500/20 text-slate-300 border border-slate-500/30";
}

const MATURITY_CONFIG: Record<MaturityLevel, { label: string; color: string; bg: string; border: string; icon: string }> = {
  early_draft:       { label: "Early / Draft",      color: "text-red-300",    bg: "bg-red-950/40",    border: "border-red-700/50",    icon: "🔴" },
  beta_ready:        { label: "Beta-Ready",          color: "text-orange-300", bg: "bg-orange-950/30", border: "border-orange-700/50",  icon: "🔧" },
  production_ready:  { label: "Production-Ready",    color: "text-emerald-300",bg: "bg-emerald-950/30",border: "border-emerald-700/50", icon: "✅" },
  world_class:       { label: "World-Class",         color: "text-yellow-300", bg: "bg-yellow-950/30", border: "border-yellow-600/50",  icon: "🏆" },
};

const SPEC_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  copilot_feature:     { label: "Copilot Feature",    color: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  agent_feature:       { label: "Agent Feature",      color: "bg-purple-500/20 text-purple-300 border-purple-500/30" },
  ai_product:          { label: "AI Product",         color: "bg-violet-500/20 text-violet-300 border-violet-500/30" },
  platform_ai:         { label: "AI Platform",        color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30" },
  traditional_with_ai: { label: "Traditional + AI",   color: "bg-teal-500/20 text-teal-300 border-teal-500/30" },
  traditional_software:{ label: "Traditional Software",color: "bg-slate-500/20 text-slate-300 border-slate-500/30" },
  unclear:             { label: "Unclear",             color: "bg-gray-500/20 text-gray-300 border-gray-500/30" },
};

const LOADING_STEPS = [
  "Parsing spec structure...",
  "Evaluating Problem Definition & Goals...",
  "Reviewing UX & Human-AI Interaction...",
  "Checking AI Architecture & Design...",
  "Analyzing Data Strategy...",
  "Running Evaluation Framework check — 'Evals are the new specs'...",
  "Auditing Responsible AI & RAIS 14 goals...",
  "Checking Security & Privacy (prompt injection, PII)...",
  "Assessing Operational Readiness & staged rollout...",
  "Simulating the 6-person Review Panel...",
  "Scanning for vague AI language...",
  "Calculating maturity level & weighted score...",
];

const SAMPLE_SPEC = `# Feature Spec: Smart Meeting Follow-Up in Teams

## Problem Statement
After meetings, people forget action items. We think adding AI follow-up would help.

## Goals
- Help users be more productive
- Make Teams more useful
- Use AI to summarize meetings

## Non-Goals
TBD

## Proposed Solution
After each meeting ends, an AI will automatically analyze the transcript and send a follow-up email with:
- A summary of what was discussed
- Action items for each participant
- Key decisions made

The AI should be smart enough to understand context and figure out who is responsible for what. It should work for all meeting types.

## Success Metrics
- User satisfaction should improve
- More people should use Teams for meetings

## Technical Approach
We'll use an LLM to process the transcript. The model will be given the transcript and asked to extract the relevant information. We'll send the output to users via email.

## Timeline
Q2 2025`;

const RAI_ICONS: Record<string, string> = {
  accountability: "⚖️", transparency: "🔍", fairness: "⚡",
  reliability_safety: "🛡️", privacy_security: "🔒", inclusiveness: "🌍",
};

// ─── Score Ring ───────────────────────────────────────────────────────────────

function overallScoreColor(s: number) {
  if (s < 40) return "#ef4444";
  if (s < 60) return "#f97316";
  if (s < 75) return "#eab308";
  return "#22c55e";
}

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = overallScoreColor(score);
  return (
    <div className="relative inline-flex items-center justify-center w-36 h-36">
      <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round" strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.2s ease-out" }} />
      </svg>
      <div className="flex flex-col items-center justify-center">
        <span className="text-4xl font-bold text-white">{score}</span>
        <span className="text-xs text-slate-400 mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

// ─── Radar Chart ─────────────────────────────────────────────────────────────

function DimensionRadarChart({ dimensions }: { dimensions: DimensionReview[] }) {
  const data = dimensions
    .filter(d => d.score !== -1)
    .map(d => ({ dimension: d.shortName, score: d.score, fullMark: 5 }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RadarChart data={data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
        <PolarGrid stroke="#1e3254" strokeDasharray="3 3" />
        <PolarAngleAxis
          dataKey="dimension"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          stroke="#1e3254"
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 5]}
          tick={{ fill: "#475569", fontSize: 9 }}
          axisLine={false}
          tickCount={4}
        />
        <Radar
          name="Score"
          dataKey="score"
          stroke="#0078d4"
          fill="#0078d4"
          fillOpacity={0.25}
          strokeWidth={2}
          dot={{ fill: "#0078d4", r: 3 }}
        />
        <Tooltip
          contentStyle={{ background: "#0a1628", border: "1px solid #1e3254", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#e2e8f0" }}
          formatter={(v: number) => [`${v}/5`, "Score"]}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────

function DimensionBarChart({ dimensions }: { dimensions: DimensionReview[] }) {
  const sorted = [...dimensions]
    .filter(d => d.score !== -1)
    .sort((a, b) => a.score - b.score);

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={sorted} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 4 }}>
        <XAxis type="number" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]}
          tick={{ fill: "#475569", fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis dataKey="shortName" type="category" width={90}
          tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ background: "#0a1628", border: "1px solid #1e3254", borderRadius: 8, fontSize: 12 }}
          formatter={(v: number) => [`${v}/5`, "Score"]}
          labelStyle={{ color: "#e2e8f0" }}
        />
        <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {sorted.map((entry, i) => (
            <Cell key={i} fill={scoreBarColor(entry.score)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Maturity Badge ───────────────────────────────────────────────────────────

function MaturityBadge({ level, label, description, weightedScore }: {
  level: MaturityLevel; label: string; description: string; weightedScore: number;
}) {
  const cfg = MATURITY_CONFIG[level] || MATURITY_CONFIG.beta_ready;
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border ${cfg.bg} ${cfg.border}`}>
      <span className="text-2xl mt-0.5">{cfg.icon}</span>
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-sm font-bold ${cfg.color}`}>{label}</span>
          <span className="text-xs text-slate-500">·</span>
          <span className="text-xs text-slate-400">{weightedScore.toFixed(1)} / 5.0</span>
        </div>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

// ─── Dimension Card ───────────────────────────────────────────────────────────

function DimensionCard({ dim }: { dim: DimensionReview }) {
  const [expanded, setExpanded] = useState(false);
  const isNA = dim.score === -1;
  return (
    <div
      className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 hover:border-slate-500 ${scoreBg5(dim.score)}`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-100">{dim.name}</span>
            <span className={`text-xs font-bold ${scoreColor5(dim.score)}`}>
              {isNA ? "N/A" : `${dim.score}/5`}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${scoreColor5(dim.score)} bg-black/20`}>
              {scoreLabel5(dim.score)}
            </span>
            <span className="text-xs text-slate-600 ml-auto hidden sm:block">{Math.round(dim.weight * 100)}% weight</span>
          </div>
          {!expanded && (
            <p className="text-xs text-slate-400 mt-1 line-clamp-1">{dim.feedback}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isNA && (
            <div className="w-14 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${(dim.score / 5) * 100}%`,
                  background: scoreBarColor(dim.score)
                }}
              />
            </div>
          )}
          <span className="text-slate-500 text-xs">{expanded ? "▲" : "▼"}</span>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 animate-fade-in">
          <div className="border-t border-white/5 pt-3">
            <p className="text-xs text-slate-300 leading-relaxed">{dim.feedback}</p>
          </div>
          {dim.evidence && (
            <div className="bg-black/30 rounded-lg p-3 border border-white/5">
              <p className="text-xs text-slate-500 mb-1 font-medium uppercase tracking-wide">From your spec</p>
              <p className="text-xs text-slate-300 italic">"{dim.evidence}"</p>
            </div>
          )}
          {dim.suggestedFix && (
            <div className="bg-blue-950/30 rounded-lg p-3 border border-blue-800/30">
              <p className="text-xs text-blue-400 mb-1 font-medium uppercase tracking-wide">Suggested fix</p>
              <p className="text-xs text-slate-200">{dim.suggestedFix}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Persona Card ─────────────────────────────────────────────────────────────

function PersonaCard({ reviewer }: { reviewer: ReviewerPerspective }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 cursor-pointer hover:border-slate-500 transition-all duration-200"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl flex-shrink-0 mt-0.5">{reviewer.personaIcon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-100">{reviewer.personaName}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${severityBadge(reviewer.severity)}`}>
              {reviewer.severity}
            </span>
            <span className="text-slate-500 text-xs ml-auto">{expanded ? "▲" : "▼"}</span>
          </div>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed italic">"{reviewer.topConcern}"</p>
        </div>
      </div>
      {expanded && reviewer.specificQuestions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/5 animate-fade-in">
          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-2">Questions they'll ask in your review meeting</p>
          <ul className="space-y-2">
            {reviewer.specificQuestions.map((q, i) => (
              <li key={i} className="flex gap-2 text-xs text-slate-300">
                <span className="text-slate-500 flex-shrink-0 mt-0.5">→</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── RAI Card ─────────────────────────────────────────────────────────────────

function RAICard({ rai }: { rai: RAIImplication }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div
      className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 hover:border-slate-500 ${rai.triggered ? "bg-amber-950/30 border-amber-700/40" : "bg-slate-800/30 border-slate-700/30"}`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center gap-3">
        <span className="text-xl">{RAI_ICONS[rai.principle] || "🔷"}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-100">{rai.principleLabel}</span>
            {rai.triggered && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">Triggered</span>
            )}
            {rai.requiresFullAssessment && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-medium">Full Assessment</span>
            )}
            <span className="text-slate-500 text-xs ml-auto">{expanded ? "▲" : "▼"}</span>
          </div>
          {!expanded && <p className="text-xs text-slate-400 mt-1 line-clamp-1">{rai.reason}</p>}
        </div>
      </div>
      {expanded && (
        <div className="mt-3 pt-3 border-t border-white/5 space-y-3 animate-fade-in">
          <p className="text-xs text-slate-300 leading-relaxed">{rai.reason}</p>
          {rai.questionsForPM.length > 0 && (
            <div className="bg-black/20 rounded-lg p-3">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-2">Questions to address in your spec</p>
              <ul className="space-y-1.5">
                {rai.questionsForPM.map((q, i) => (
                  <li key={i} className="flex gap-2 text-xs text-slate-300">
                    <span className="text-amber-500 flex-shrink-0">?</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Collapsible Section ──────────────────────────────────────────────────────

function Section({ id, title, subtitle, icon, expanded, onToggle, children }: {
  id: string; title: string; subtitle?: string; icon: string;
  expanded: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="bg-[#0a1628] border border-white/8 rounded-2xl overflow-hidden" id={id}>
      <button
        className="w-full flex items-center justify-between p-5 hover:bg-white/2 transition-colors text-left"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          <span className="text-lg">{icon}</span>
          <div>
            <span className="text-sm font-semibold text-white">{title}</span>
            {subtitle && <span className="text-xs text-slate-500 ml-2">{subtitle}</span>}
          </div>
        </div>
        <span className="text-slate-500 text-sm">{expanded ? "▲" : "▼"}</span>
      </button>
      {expanded && <div className="px-5 pb-5 animate-fade-in">{children}</div>}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [spec, setSpec]   = useState("");
  const [phase, setPhase] = useState<"input" | "loading" | "results">("input");
  const [review, setReview]   = useState<SpecReview | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [sections, setSections] = useState<Record<string, boolean>>({
    charts: true, mustFix: true, dimensions: true,
    panel: false, vagueness: false, rai: false, regulatory: false, strengths: false,
  });
  const topRef = useRef<HTMLDivElement>(null);

  const toggle = (k: string) => setSections(p => ({ ...p, [k]: !p[k] }));

  const handleReview = async () => {
    if (spec.trim().length < 100) {
      setError("Please provide at least a paragraph or two.");
      return;
    }
    setError(null);
    setPhase("loading");
    setLoadingStep(0);

    const stepInterval = setInterval(() => {
      setLoadingStep(prev => {
        if (prev >= LOADING_STEPS.length - 2) { clearInterval(stepInterval); return prev; }
        return prev + 1;
      });
    }, 3000);

    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec }),
      });
      clearInterval(stepInterval);
      setLoadingStep(LOADING_STEPS.length - 1);
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Review failed. Please try again.");
        setPhase("input");
        return;
      }
      setReview(data.review);
      setPhase("results");
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch {
      clearInterval(stepInterval);
      setError("Network error. Is your dev server running with a valid API key?");
      setPhase("input");
    }
  };

  const handleReset = () => { setPhase("input"); setReview(null); setError(null); setSpec(""); };

  return (
    <div className="min-h-screen bg-[#050d1a] text-slate-200" ref={topRef}>
      {/* Header */}
      <header className="border-b border-white/5 bg-[#050d1a]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0078d4] flex items-center justify-center text-white font-bold text-sm">PM</div>
            <div>
              <span className="font-semibold text-white text-sm">Spec Reviewer</span>
              <span className="text-slate-500 text-xs ml-2">Microsoft AI-Era Advisor</span>
            </div>
          </div>
          {phase === "results" && (
            <button onClick={handleReset} className="text-xs text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500">
              ← Review Another Spec
            </button>
          )}
        </div>
      </header>

      {/* ── INPUT ────────────────────────────────────────────────────────── */}
      {phase === "input" && (
        <main className="max-w-4xl mx-auto px-6 py-16">
          <div className="text-center mb-12 animate-fade-in">
            <div className="inline-flex items-center gap-2 text-xs text-[#0078d4] bg-[#0078d4]/10 border border-[#0078d4]/20 rounded-full px-4 py-1.5 mb-6">
              <span className="w-1.5 h-1.5 bg-[#0078d4] rounded-full animate-pulse" />
              Microsoft AI PM Framework · 10-Dimension Review
            </div>
            <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
              Your spec, reviewed by<br />
              <span className="text-[#0078d4]">the toughest panel in the room.</span>
            </h1>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed">
              Powered by the Microsoft AI PM Playbook, the "Evals are the new specs" framework,
              and RAIS 14 goals. Get a maturity level, radar chart, and 6 reviewer perspectives — in 60 seconds.
            </p>
          </div>

          <div className="bg-[#0a1628] border border-white/8 rounded-2xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-slate-300">Paste your spec</label>
              <div className="flex items-center gap-3">
                <label className={`text-xs cursor-pointer transition-colors border rounded-lg px-3 py-1.5 ${parsing ? "text-slate-600 border-slate-800 cursor-wait" : "text-slate-500 hover:text-slate-300 border-slate-700 hover:border-slate-500"}`}>
                  {parsing ? "Parsing…" : "Upload .docx / .txt / .md"}
                  <input
                    type="file"
                    accept=".docx,.txt,.md,.markdown"
                    className="hidden"
                    disabled={parsing}
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      // Plain text files — read in browser
                      if (file.name.endsWith(".txt") || file.name.endsWith(".md") || file.name.endsWith(".markdown")) {
                        const reader = new FileReader();
                        reader.onload = ev => setSpec(ev.target?.result as string || "");
                        reader.readAsText(file);
                        return;
                      }
                      // .docx — send to server-side parser
                      setParsing(true);
                      setError(null);
                      try {
                        const form = new FormData();
                        form.append("file", file);
                        const res = await fetch("/api/parse-doc", { method: "POST", body: form });
                        const data = await res.json();
                        if (!res.ok || data.error) { setError(data.error || "Failed to parse document"); return; }
                        setSpec(data.text);
                      } catch {
                        setError("Failed to read the file. Try copy-pasting the content instead.");
                      } finally {
                        setParsing(false);
                      }
                    }}
                  />
                </label>
                <button onClick={() => setSpec(SAMPLE_SPEC)} className="text-xs text-[#0078d4] hover:text-blue-300 transition-colors border border-[#0078d4]/30 hover:border-[#0078d4]/60 rounded-lg px-3 py-1.5">
                  Try example
                </button>
              </div>
            </div>
            <textarea
              value={spec}
              onChange={e => setSpec(e.target.value)}
              placeholder="Paste your product spec — problem statement, goals, solution design, success metrics, AI behavior, data strategy, evaluation plan, RAI considerations..."
              className="w-full h-72 bg-[#050d1a] border border-white/8 rounded-xl p-4 text-sm text-slate-200 placeholder-slate-600 resize-none focus:outline-none focus:border-[#0078d4]/50 focus:ring-1 focus:ring-[#0078d4]/20 transition-all font-mono leading-relaxed"
            />
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>{spec.length > 0 ? `${spec.length.toLocaleString()} chars` : "Min ~100 chars"}</span>
                <span className="hidden sm:block">· Works best with full spec drafts</span>
              </div>
              <button
                onClick={handleReview}
                disabled={spec.trim().length < 100}
                className="flex items-center gap-2 bg-[#0078d4] hover:bg-[#2899f5] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-[#0078d4]/20"
              >
                Review My Spec →
              </button>
            </div>
            {error && (
              <div className="mt-3 text-xs text-red-400 bg-red-950/30 border border-red-800/30 rounded-lg px-4 py-2.5">{error}</div>
            )}
          </div>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 animate-slide-up">
            {[
              ["📊", "10-Dimension Review", "Microsoft AI PM Playbook framework"],
              ["🎯", "Maturity Level", "Draft → Beta → Production → World-Class"],
              ["⚖️", "RAI + RAIS 14 Goals", "Full responsible AI compliance check"],
              ["🤖", "Evals Are the New Specs", "Is your spec evaluable?"],
              ["🌐", "EU AI Act Radar", "Regulatory classification & obligations"],
              ["👥", "6-Person Review Panel", "Engineers, RAI, Legal, Users & more"],
            ].map(([icon, title, desc]) => (
              <div key={title} className="bg-[#0a1628] border border-white/5 rounded-xl p-4">
                <div className="text-xl mb-2">{icon}</div>
                <div className="text-xs font-semibold text-slate-200 mb-1">{title}</div>
                <div className="text-xs text-slate-500">{desc}</div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* ── LOADING ───────────────────────────────────────────────────────── */}
      {phase === "loading" && (
        <main className="max-w-2xl mx-auto px-6 py-32 text-center">
          <div className="animate-fade-in">
            <div className="w-16 h-16 mx-auto mb-8 relative">
              <div className="absolute inset-0 rounded-full border-2 border-[#0078d4]/20 animate-ping" />
              <div className="relative w-16 h-16 rounded-full bg-[#0078d4]/10 border border-[#0078d4]/30 flex items-center justify-center text-2xl">🔍</div>
            </div>
            <h2 className="text-xl font-semibold text-white mb-3">Reviewing your spec</h2>
            <p className="text-slate-400 text-sm mb-8">Running the Microsoft AI PM framework across 10 dimensions.</p>
            <div className="bg-[#0a1628] border border-white/8 rounded-xl p-6 text-left">
              {LOADING_STEPS.map((step, i) => (
                <div key={i} className={`flex items-center gap-3 py-2 transition-all duration-500 ${i === loadingStep ? "opacity-100" : i < loadingStep ? "opacity-40" : "opacity-15"}`}>
                  <span className="text-sm">{i < loadingStep ? "✓" : i === loadingStep ? "›" : "·"}</span>
                  <span className={`text-sm ${i === loadingStep ? "text-white font-medium" : "text-slate-400"}`}>{step}</span>
                  {i === loadingStep && (
                    <span className="ml-auto flex gap-1">
                      {[0,1,2].map(d => (
                        <span key={d} className="w-1 h-1 bg-[#0078d4] rounded-full animate-bounce" style={{ animationDelay: `${d*0.15}s` }} />
                      ))}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* ── RESULTS ───────────────────────────────────────────────────────── */}
      {phase === "results" && review && (
        <main className="max-w-5xl mx-auto px-6 py-10 space-y-6 animate-fade-in">

          {/* Score Header */}
          <div className="bg-[#0a1628] border border-white/8 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <ScoreRing score={review.overallScore} />
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold text-white">Spec Review Complete</h2>
                  {(() => {
                    const st = SPEC_TYPE_LABELS[review.specType] || SPEC_TYPE_LABELS.unclear;
                    return <span className={`text-xs px-3 py-1 rounded-full border font-medium ${st.color}`}>{st.label}</span>;
                  })()}
                </div>

                <MaturityBadge
                  level={review.maturityLevel}
                  label={review.maturityLabel}
                  description={review.maturityDescription}
                  weightedScore={review.weightedScore}
                />

                <p className="text-slate-300 text-sm leading-relaxed">{review.executiveSummary}</p>

                {/* Eval readiness callout */}
                <div className="bg-[#050d1a] border border-[#0078d4]/20 rounded-xl px-4 py-3">
                  <p className="text-xs text-[#0078d4] font-medium mb-1">📐 Evals Readiness — "Evals are the new specs"</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{review.evalReadiness}</p>
                </div>

                <div className="flex gap-4 flex-wrap">
                  {[
                    { label: "Critical Issues", value: review.topMustFix.filter(i => i.priority === "critical").length, color: "text-red-400" },
                    { label: "RAI Flags", value: review.raiImplications.filter(r => r.triggered).length, color: "text-amber-400" },
                    { label: "Vague Phrases", value: review.vaguenessFlags.length, color: "text-orange-400" },
                    { label: "Strengths", value: review.strengths.length, color: "text-emerald-400" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-black/30 rounded-lg px-3 py-2 text-center">
                      <div className={`text-lg font-bold ${color}`}>{value}</div>
                      <div className="text-xs text-slate-500">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <Section id="charts" title="Visual Overview" subtitle="Radar + score breakdown" icon="📊"
            expanded={sections.charts} onToggle={() => toggle("charts")}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-3">Dimension Radar</p>
                <div className="bg-[#050d1a] rounded-xl border border-white/5 p-2">
                  <DimensionRadarChart dimensions={review.dimensions} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-3">Scores by Dimension (sorted lowest → highest)</p>
                <div className="bg-[#050d1a] rounded-xl border border-white/5 p-2">
                  <DimensionBarChart dimensions={review.dimensions} />
                </div>
              </div>
            </div>

            {/* Weight legend */}
            <div className="mt-4 pt-4 border-t border-white/5">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-3">Dimension Weights (Microsoft AI PM Framework)</p>
              <div className="flex flex-wrap gap-2">
                {review.dimensions.filter(d => d.score !== -1).map(d => (
                  <div key={d.id} className="flex items-center gap-1.5 text-xs">
                    <div className="w-2 h-2 rounded-full" style={{ background: scoreBarColor(d.score) }} />
                    <span className="text-slate-400">{d.shortName}</span>
                    <span className="text-slate-600">{Math.round(d.weight * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </Section>

          {/* Must Fix */}
          <Section id="mustFix" title="Must Fix" subtitle={`${review.topMustFix.length} priority actions`} icon="🚨"
            expanded={sections.mustFix} onToggle={() => toggle("mustFix")}>
            <div className="space-y-3">
              {review.topMustFix.map((item: ActionItem, i) => (
                <div key={i} className="bg-[#050d1a] border border-white/5 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <span className={`text-xs px-2 py-1 rounded-md border font-semibold flex-shrink-0 mt-0.5 ${priorityBadge(item.priority)}`}>
                      {item.priority.toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white mb-1">{item.title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          {/* 10-Dimension Review */}
          <Section id="dimensions" title="10-Dimension Review" subtitle="Click any dimension to expand" icon="🔬"
            expanded={sections.dimensions} onToggle={() => toggle("dimensions")}>
            <div className="space-y-3">
              {review.dimensions.map(dim => <DimensionCard key={dim.id} dim={dim} />)}
            </div>
          </Section>

          {/* Review Panel */}
          <Section id="panel" title="The Review Panel" subtitle="6 perspectives on your spec" icon="👥"
            expanded={sections.panel} onToggle={() => toggle("panel")}>
            <div className="space-y-3">
              {review.reviewPanel.map(r => <PersonaCard key={r.persona} reviewer={r} />)}
            </div>
          </Section>

          {/* Vagueness Radar */}
          {review.vaguenessFlags.length > 0 && (
            <Section id="vagueness" title="Vagueness Radar" subtitle={`${review.vaguenessFlags.length} imprecise phrases`} icon="🎯"
              expanded={sections.vagueness} onToggle={() => toggle("vagueness")}>
              <div className="space-y-4">
                {review.vaguenessFlags.map((flag: VaguenessFlag, i) => (
                  <div key={i} className="border border-white/5 rounded-xl overflow-hidden">
                    <div className="bg-orange-950/20 border-b border-orange-800/20 px-4 py-3">
                      <p className="text-xs text-orange-300 font-medium uppercase tracking-wide mb-1">Vague phrase</p>
                      <p className="text-sm text-slate-200 italic">"{flag.quote}"</p>
                    </div>
                    <div className="px-4 py-3 space-y-2">
                      <p className="text-xs text-slate-400">{flag.issue}</p>
                      <div className="bg-emerald-950/20 border border-emerald-800/20 rounded-lg p-3">
                        <p className="text-xs text-emerald-400 font-medium mb-1">Try instead</p>
                        <p className="text-xs text-slate-200">{flag.suggestedRevision}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* RAI Check */}
          <Section id="rai" title="Responsible AI Check" subtitle={`${review.raiImplications.filter(r => r.triggered).length} of 6 RAIS principles triggered`} icon="🛡️"
            expanded={sections.rai} onToggle={() => toggle("rai")}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {review.raiImplications.map((rai: RAIImplication) => <RAICard key={rai.principle} rai={rai} />)}
            </div>
          </Section>

          {/* Regulatory */}
          {review.regulatoryFlags.length > 0 && (
            <Section id="regulatory" title="Regulatory Flags" subtitle="EU AI Act, GDPR & compliance" icon="⚖️"
              expanded={sections.regulatory} onToggle={() => toggle("regulatory")}>
              <div className="space-y-3">
                {review.regulatoryFlags.map((flag: RegulatoryFlag, i) => (
                  <div key={i} className="bg-[#050d1a] border border-white/5 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <span className={`text-xs px-2 py-1 rounded-md font-semibold border flex-shrink-0 ${
                        flag.riskLevel === "high_risk" || flag.riskLevel === "potentially_prohibited"
                          ? "bg-red-500/20 text-red-300 border-red-500/30"
                          : flag.riskLevel === "limited_risk"
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                          : "bg-slate-500/20 text-slate-300 border-slate-500/30"
                      }`}>{flag.regulationLabel}</span>
                      <div className="flex-1">
                        <p className="text-xs text-slate-400 mb-2">{flag.reason}</p>
                        <div className="bg-blue-950/20 border border-blue-800/20 rounded-lg p-2.5">
                          <p className="text-xs text-blue-300 font-medium mb-0.5">Action required</p>
                          <p className="text-xs text-slate-300">{flag.action}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Strengths */}
          {review.strengths.length > 0 && (
            <Section id="strengths" title="What's Working" subtitle="Genuinely strong elements" icon="✨"
              expanded={sections.strengths} onToggle={() => toggle("strengths")}>
              <ul className="space-y-2">
                {review.strengths.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-slate-300 bg-emerald-950/20 border border-emerald-800/20 rounded-xl px-4 py-3">
                    <span className="text-emerald-400 flex-shrink-0">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <div className="text-center py-8 text-xs text-slate-600">
            <p>PM Spec Reviewer · Microsoft AI PM Framework · 10 Dimensions · Maturity Levels</p>
            <button onClick={handleReset} className="mt-3 text-[#0078d4] hover:text-blue-300 transition-colors">
              Review another spec →
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
