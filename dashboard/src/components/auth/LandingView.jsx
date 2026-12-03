import React from 'react';
import {
  Mic,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  FileText,
  Layers,
  CheckCircle2,
  Volume2,
  Camera,
  Scale,
  PackageCheck,
  Lock,
  ChevronDown,
  Zap,
  Settings,
} from 'lucide-react';
import { Button } from '@ui-sdk/react/button';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion';

const WORKSPACE_SCENARIOS = [
  {
    id: 'hinglish',
    label: 'Hinglish Split Sale',
    langBadge: 'Hinglish • Noise Filter On',
    latency: '420ms',
    utterance: '"Ramesh ko 4 bags cement diya, ₹1200 UPI aur ₹800 udhaar"',
    steps: [
      'Split Payment Validated (₹1,200 UPI + ₹800 Udhaar)',
      'Stock Deducted (-4 Cement Bags)',
      'Double-Entry SQL Ledger & KMS Signed',
    ],
    invoiceParty: 'Ramesh Traders',
    invoiceItem: 'Cement (50kg) × 4 Bags',
    invoiceTotal: '₹2,000',
    invoiceSplit: '₹1,200 UPI | ₹800 Udhaar',
    stockBefore: 50,
    stockAfter: 46,
    stockDelta: '-4',
    stockName: 'Cement (50kg)',
  },
  {
    id: 'telugu',
    label: 'Telugu Credit Guardrail',
    langBadge: 'Telugu • HITL Guardrail',
    latency: '510ms',
    utterance: '"Suresh ki 10 kg rice ivvu, motham khata lo raayi"',
    steps: [
      'Party Credit Limit Checked (₹4,200 / ₹5,000)',
      '3s Spoken Read-Back Confirmed',
      'Atomic Ledger Posted & WhatsApp Receipt Queued',
    ],
    invoiceParty: 'Suresh',
    invoiceItem: 'Sona Masoori Rice × 10 kg',
    invoiceTotal: '₹620',
    invoiceSplit: '₹620 Udhaar (Approved)',
    stockBefore: 120,
    stockAfter: 110,
    stockDelta: '-10',
    stockName: 'Sona Masoori Rice (1kg)',
  },
  {
    id: 'vision',
    label: 'Kacha Bill Camera Scan',
    langBadge: 'Vision + Voice • Schema 1.1',
    latency: '640ms',
    utterance: 'Camera frame: Handwritten supplier challan + "Add to inward stock"',
    steps: [
      'Handwritten Line Items Extracted (3 SKUs)',
      'Supplier Payable Journal Drafted',
      'Inventory Incremented After Merchant Confirm',
    ],
    invoiceParty: 'Sri Lakshmi Wholesale',
    invoiceItem: 'Toor Dal 25kg + Cooking Oil 15L',
    invoiceTotal: '₹5,450',
    invoiceSplit: '₹5,450 Supplier Credit',
    stockBefore: 18,
    stockAfter: 43,
    stockDelta: '+25',
    stockName: 'Toor Dal (1kg)',
  },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    tag: 'Intake',
    title: 'Live Voice / Camera',
    desc: '16kHz PCM audio stream & receipt frames over Cloud Run WSS to Gemini Live.',
    tone: 'border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  {
    step: '02',
    tag: 'Validate',
    title: 'Rules & Credit Check',
    desc: 'ADK tools verify SKU stock levels and split UPI / Cash / Udhaar rules.',
    tone: 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-200',
  },
  {
    step: '03',
    tag: 'Guardrail',
    title: 'Read-Back / HITL',
    desc: 'Mandatory 3-second spoken confirmation; barge-in edit or owner approval.',
    tone: 'border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    step: '04',
    tag: 'Commit',
    title: 'ACID SQL + Sync',
    desc: 'Double-entry PostgreSQL write and stock deduction synced in under 50ms.',
    tone: 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    step: '05',
    tag: 'Output',
    title: 'Invoice & KMS Sign',
    desc: 'Renders GST/Tax PDF, signs via Cloud KMS, and dispatches WhatsApp receipt.',
    tone: 'border-violet-200 dark:border-violet-500/30 bg-violet-50/70 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
];

const FEATURES = [
  {
    icon: Mic,
    title: 'Dual-Mode Voice & Vision',
    desc: 'Real-time Gemini Live dialogue with mid-sentence barge-in, plus async voice notes and camera bill capture.',
    accent: 'text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/20',
  },
  {
    icon: Volume2,
    title: 'Spoken Read-Back & Undo',
    desc: 'Mandatory 3-second voice verification before SQL commit with instant verbal cancellation ("Cancel last entry").',
    accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20',
  },
  {
    icon: Scale,
    title: 'Split-Payment & HITL Gates',
    desc: 'Validates UPI + Cash + Udhaar splits and pauses for owner approval whenever credit limits are breached.',
    accent: 'text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20',
  },
  {
    icon: PackageCheck,
    title: 'Atomic Stock Reflection',
    desc: 'Deducts SKU inventory on every confirmed sale and displays live stock diffs right beside the invoice preview.',
    accent: 'text-teal-600 dark:text-teal-400 bg-teal-100 dark:bg-teal-500/10 border-teal-200 dark:border-teal-500/20',
  },
  {
    icon: FileText,
    title: 'Omnichannel PDF Invoices',
    desc: 'Generates structured GST/Tax PDFs and dispatches multilingual buyer receipts and owner summaries on WhatsApp.',
    accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/20',
  },
  {
    icon: Lock,
    title: 'Cloud KMS Loan Attestation',
    desc: 'Cryptographically signs quarterly financial summaries via Google Cloud KMS to unlock formal MSME credit.',
    accent: 'text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20',
  },
];

const FAQ_ITEMS = [
  {
    value: 'models',
    label: 'How does SpeakSphere use the Multi-Model Gemini Stack?',
    content:
      'Bidirectional counter audio and barge-in run on Gemini Live (16kHz PCM in / 24kHz PCM out) for sub-800ms turn-taking. Async voice notes and handwritten kacha bills are extracted via Gemini Flash into strict schemas, while Gemini Carbon evaluates split-payment rules and quarterly credit readiness.',
  },
  {
    value: 'safety',
    label: 'How do you prevent AI hallucinations from corrupting accounting books?',
    content:
      'Gemini only proposes structured transaction candidates—it never writes directly to the ledger. Deterministic Python validators check stock and split-payment math, followed by a 3-second spoken read-back and explicit merchant confirmation before an atomic PostgreSQL double-entry commit.',
  },
  {
    value: 'economics',
    label: 'What are the unit economics for micro-merchants at scale?',
    content:
      'Raw AI inference costs ₹0.55–₹0.85 per 30-second voice transaction, keeping per-MSME AI cost under ₹300/month for 350 voice entries—an 85% time reduction compared to manual Tally or register entry.',
  },
];

export default function LandingView({ onGoToSignIn, onDemoSandbox, onOpenSettings }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 group focus:outline-none">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950 text-lg shadow-lg shadow-emerald-500/20">
              <Zap className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="font-bold tracking-tight text-slate-900 dark:text-white text-base leading-none">
                SpeakSphere
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dukaan Voice Munimji
              </span>
            </div>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <a href="#workspace" className="hover:text-slate-950 dark:hover:text-white transition">
              Live Galla
            </a>
            <a href="#pipeline" className="hover:text-slate-950 dark:hover:text-white transition">
              Kaam ka Tarika
            </a>
            <a href="#features" className="hover:text-slate-950 dark:hover:text-white transition">
              Features
            </a>
            <a href="#architecture" className="hover:text-slate-950 dark:hover:text-white transition">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {onOpenSettings && (
              <Button
                onClick={onOpenSettings}
                aria-label="Open theme settings"
                title="Appearance & Theme Settings"
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 transition cursor-pointer"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
            <button
              type="button"
              onClick={onGoToSignIn}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 transition"
            >
              Sign In
            </button>
            <Button
              onClick={onDemoSandbox}
              pendingAnnouncement="Launching Judge Demo Sandbox"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Judge Demo</span>
            </Button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-500/12 via-slate-50 to-slate-50 dark:via-slate-950 dark:to-slate-950"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
                <span>Build with Google Gemini • Aapki Dukaan ka Voice Munimji</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.1]">
                Dukaan ki awaaz se seedha{' '}
                <span className="bg-gradient-to-r from-emerald-600 to-sky-600 dark:from-emerald-400 dark:to-sky-400 bg-clip-text text-transparent">
                  pukka khata &amp; stock
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                Real-time vernacular Voice Munimji, atomic PostgreSQL khata bahi, aur Cloud KMS
                credit proof India ke 63M MSMEs ke liye — Hinglish, Hindi, aur Telugu mein.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onGoToSignIn}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-bold text-sm sm:text-base shadow-lg transition"
                >
                  <span>Dukaan Sign In</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <Button
                  onClick={onDemoSandbox}
                  pendingAnnouncement="Opening Judge Demo Sandbox"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm sm:text-base shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>1-Click Judge Demo Sandbox</span>
                </Button>
              </div>
            </div>

            {/* Key Impact Metrics */}
            <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-center shadow-sm flex flex-col justify-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-sky-600 dark:text-sky-400">&lt; 800ms</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  Sub-Second Turn-Taking
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Native audio-to-audio with mid-sentence barge-in
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-center shadow-sm flex flex-col justify-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  85% Faster
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  &lt; 30s Voice Khata Entry
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  4 minute ke manual Tally forms ke mukable
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-center shadow-sm flex flex-col justify-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                  ₹0.55–₹0.85
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  Per 30s Voice Transaction
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Under ₹300/mo AI cost for 350 monthly entries
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 3-Column Agent Workspace Preview */}
        <section id="workspace" className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                3-Column Agent Workspace
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                See how SpeakSphere turns speech into verified books
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Switch scenarios to inspect the live voice agent, execution trace, and atomic
                invoice + stock reflection.
              </p>
            </div>

            <Tabs defaultValue="hinglish" className="space-y-6">
              <TabsList
                aria-label="Counter scenarios"
                className="inline-flex flex-wrap gap-2 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                {WORKSPACE_SCENARIOS.map((s) => (
                  <TabsTab
                    key={s.id}
                    value={s.id}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition data-[selected]:bg-emerald-500 data-[selected]:text-slate-950 cursor-pointer"
                  >
                    {s.label}
                  </TabsTab>
                ))}
              </TabsList>

              {WORKSPACE_SCENARIOS.map((s) => (
                <TabsPanel key={s.id} value={s.id}>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-2xl">
                    {/* Col 1: Agent */}
                    <div className="lg:col-span-3 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Agent
                      </div>
                      <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/25 ring-4 ring-sky-500/15">
                        {s.id === 'vision' ? (
                          <Camera className="w-8 h-8 text-white" aria-hidden="true" />
                        ) : (
                          <Mic className="w-8 h-8 text-white" aria-hidden="true" />
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        Live • {s.latency}
                      </span>
                      <div className="text-sm text-slate-600 dark:text-slate-400">{s.langBadge}</div>
                    </div>

                    {/* Col 2: Session Chat */}
                    <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Session Chat &amp; Trace
                      </div>
                      <div className="space-y-3">
                        <div className="ml-auto max-w-[90%] p-3.5 rounded-2xl rounded-tr-sm bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 text-sm text-slate-900 dark:text-slate-100">
                          {s.utterance}
                        </div>
                        <div className="mr-auto max-w-[95%] p-4 rounded-2xl rounded-tl-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                          <div className="text-sm font-bold text-sky-700 dark:text-sky-400">
                            Agent Execution Trace (Confirmed)
                          </div>
                          <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                            {s.steps.map((stepText, idx) => (
                              <li key={stepText} className="flex items-start gap-2">
                                <CheckCircle2
                                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>
                                  {idx + 1}. {stepText}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    </div>

                    {/* Col 3: Preview */}
                    <div className="lg:col-span-4 p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Live Ledger Preview
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">GST Tax Invoice</span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            KMS Verified
                          </span>
                        </div>
                        <div className="text-sm text-slate-700 dark:text-slate-300">
                          Party: <strong className="text-slate-900 dark:text-white">{s.invoiceParty}</strong>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">{s.invoiceItem}</div>
                        <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-baseline justify-between gap-2">
                          <span className="text-lg font-bold text-slate-900 dark:text-white">{s.invoiceTotal}</span>
                          <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{s.invoiceSplit}</span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Live Stock Reflection
                        </div>
                        <div className="text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2">
                          <span>{s.stockName}</span>
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                            {s.stockBefore} → {s.stockAfter} units ({s.stockDelta})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsPanel>
              ))}
            </Tabs>
          </div>
        </section>

        {/* 5-Step Voice-to-Ledger Execution Path */}
        <section id="pipeline" className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                Deterministic Safety
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Voice-to-Ledger Execution Path
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Every spoken sale passes through deterministic validation and a 3-second spoken
                guardrail before touching PostgreSQL.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {PIPELINE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className={`p-5 sm:p-6 rounded-2xl border ${item.tone} flex flex-col space-y-3 shadow-sm`}
                >
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                    <span>Step {item.step}</span>
                    <span>{item.tag}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 Core Capabilities */}
        <section id="features" className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Built for Indian MSMEs
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Action-first counter automation, not a passive chatbot
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition space-y-3 shadow-sm"
                  >
                    <div
                      className={`h-11 w-11 rounded-xl border flex items-center justify-center ${feat.accent}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Architecture & Governance Accordion */}
        <section id="architecture" className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>Gemini Enterprise Stack</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Architecture, Guardrails &amp; Unit Economics
              </h2>
            </div>

            <Accordion defaultValue={['models']} className="space-y-3">
              {FAQ_ITEMS.map((item) => (
                <AccordionItem
                  key={item.value}
                  value={item.value}
                  className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
                >
                  <AccordionHeader className="m-0">
                    <AccordionTrigger className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left text-base font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-900 transition cursor-pointer group">
                      <span>{item.label}</span>
                      <ChevronDown
                        className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform group-data-[open]:rotate-180"
                        aria-hidden="true"
                      />
                    </AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel className="px-6 pb-5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.content}
                  </AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 sm:py-20 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-white via-slate-50 to-emerald-50 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 border border-slate-200 dark:border-slate-800 text-center space-y-5 shadow-sm">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Ready to test the SpeakSphere Counter OS?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                Sign in with your Google account in English, Hindi, or Telugu — or launch the
                pre-seeded Judge Demo Sandbox with zero setup.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoToSignIn}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 font-bold text-sm sm:text-base transition"
                >
                  Go to Sign In
                </button>
                <Button
                  onClick={onDemoSandbox}
                  pendingAnnouncement="Launching Judge Demo Sandbox"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm sm:text-base transition cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>1-Click Judge Demo Sandbox</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-8 px-4 sm:px-6 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
        Team Clandexis • SpeakSphere (PS 02 — Build with Google Gemini) • PostgreSQL ACID Ledger
        &amp; Cloud KMS
      </footer>
    </div>
  );
}
