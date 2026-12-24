import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import {
  HandwrittenAnnotation,
  NotebookSectionTitle,
  PaperBadge,
  PencilDivider,
  SketchCard,
  SketchStar,
  SketchUnderline,
  SketchWorkflowIllustration,
} from '../components/sketch/SketchKit';

type PreviewTab = 'question' | 'evaluation' | 'report';

const ROLES = [
  { role: 'Frontend Developer', focus: 'React rendering, DOM performance, TypeScript, accessibility' },
  { role: 'Backend Developer', focus: 'APIs, databases, indexing, concurrency, caching' },
  { role: 'Full Stack Developer', focus: 'End-to-end architecture, auth, state sync, deployment' },
  { role: 'MERN Stack Developer', focus: 'MongoDB schema design, Express middleware, React, Node.js' },
  { role: 'AI/ML Engineer', focus: 'Model evaluation, bias/variance, feature pipelines, inference' },
  { role: 'Software Development Engineer', focus: 'Data structures, algorithms, complexity, trade-offs' },
  { role: 'Data Analyst', focus: 'SQL aggregations, KPI framing, statistical reasoning' },
  { role: 'General HR Interview', focus: 'STAR storytelling, conflict handling, ownership, career goals' },
];

const FAQS = [
  {
    q: 'Are scores treated as hiring predictions?',
    a: 'No. Every score in InterviewIQ AI is structured educational practice feedback calculated from explicit rubric weights—technical correctness, conceptual depth, problem solving, clarity, and structure—never a hiring decision or placement probability.',
  },
  {
    q: 'How does the interviewer avoid repeating static questions?',
    a: 'Each turn passes your session configuration, previously asked topics, and your latest answer evaluation to the interviewer module. When a response leaves a gap or misconception, the next prompt probes it directly.',
  },
  {
    q: 'Can I practice in Hindi or Hinglish?',
    a: 'Yes. Pick English, Hindi, or Hinglish during setup. Prompts and written feedback adapt to your chosen language while keeping technical terms clear.',
  },
  {
    q: 'How do resume-based interviews work?',
    a: 'Upload a text-selectable PDF resume in your Profile after confirming consent. Text is validated and extracted on the server, then used strictly as untrusted data to ground questions in your real projects and stack.',
  },
  {
    q: 'Which AI providers are supported?',
    a: 'The backend abstracts Gemini, OpenAI, and Groq behind the same structured JSON schema and Zod validation layer. API keys stay strictly on the server.',
  },
];

export function LandingPage() {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('question');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] text-[#1C1917] dark:text-[#F5F0E8]">
      <PublicHeader />

      {/* Asymmetric Editorial Notebook Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <HandwrittenAnnotation>Let&apos;s get you interview-ready.</HandwrittenAnnotation>
            </div>

            <h1 className="font-hand text-[clamp(2.9rem,5.2vw,4.5rem)] font-bold leading-[1.02] text-[#1C1917] dark:text-[#F5F0E8]">
              Let&apos;s make your next interview a little{' '}
              <span className="relative inline-block">
                <span>less scary</span>
                <SketchUnderline className="absolute -bottom-1 left-0" />
              </span>
              .
            </h1>

            <p className="font-typewriter text-sm leading-relaxed text-[#44403C] dark:text-stone-300 max-w-lg">
              Practice one realistic question at a time, get honest rubric-based notes on every
              answer, and leave with a focused 7-day plan — like an annotated prep notebook that
              actually talks back.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/signup"
                style={{ borderRadius: '11px 4px 10px 5px / 5px 10px 4px 11px' }}
                className="inline-flex items-center justify-center border-2 border-[#1C1917] dark:border-stone-200 bg-[#C2410C] dark:bg-orange-600 px-6 py-3 text-sm font-semibold text-[#FFFDF9] shadow-[4px_4px_0px_#1C1917] dark:shadow-[4px_4px_0px_rgba(0,0,0,0.65)] hover:bg-[#9A3412] hover-wobble transition-colors whitespace-nowrap"
              >
                Start practicing →
              </Link>
              <a
                href="#how-it-works"
                className="font-hand text-2xl font-semibold text-[#292524] dark:text-stone-200 underline decoration-[#C2410C] decoration-2 underline-offset-4 hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors whitespace-nowrap"
              >
                See how it works
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
              <span>Practice → Learn → Improve</span>
              <span aria-hidden="true">·</span>
              <span>Your next interview starts here</span>
            </div>
          </div>

          {/* Annotated Notebook Preview Card */}
          <div className="lg:col-span-6 relative">
            <div className="hidden sm:flex justify-end mb-2 pr-2">
              <HandwrittenAnnotation arrow="down" className="text-lg">
                sample page inside the app
              </HandwrittenAnnotation>
            </div>

            <SketchCard strong rotate="right" className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[1.5px] border-[#292524]/70 dark:border-stone-700 bg-[#F0ECE2]/75 dark:bg-stone-800/70 px-5 py-3">
                <p className="font-typewriter text-[11px] text-[#44403C] dark:text-stone-300">
                  Illustrative preview · Backend round
                </p>
                <div className="flex items-center gap-1">
                  {(['question', 'evaluation', 'report'] as PreviewTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPreviewTab(tab)}
                      style={{ borderRadius: '6px 3px 5px 3px' }}
                      className={`px-2.5 py-1 font-typewriter text-[11px] transition-colors ${
                        previewTab === tab
                          ? 'bg-[#FEF9C3] text-[#1C1917] border border-[#292524] dark:bg-orange-600 dark:text-white dark:border-stone-200'
                          : 'text-[#57534E] dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-white border border-transparent'
                      }`}
                    >
                      {tab === 'question' ? 'room' : tab === 'evaluation' ? 'notes' : 'plan'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-6 min-h-[290px] notebook-ruled bg-[#FFFDF9] dark:bg-[#24211E]">
                {previewTab === 'question' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
                      <span>Q2 of 6 · Node.js Runtime</span>
                      <span>24:18 left</span>
                    </div>
                    <PaperBadge tone="yellow">Follow-up question</PaperBadge>
                    <p className="text-base sm:text-lg font-medium leading-relaxed text-[#1C1917] dark:text-[#F5F0E8]">
                      You mentioned Promises resolve before setTimeout callbacks. How does the
                      event loop prioritize process.nextTick relative to Promise microtasks?
                    </p>
                    <div className="sketch-dashed bg-[#FAFAF5] dark:bg-stone-900/60 p-3.5 text-sm leading-relaxed text-[#44403C] dark:text-stone-300">
                      Promise callbacks live in the microtask queue drained after each phase, while
                      in Node.js process.nextTick has its own queue drained before Promise
                      microtasks right after the current synchronous frame finishes.
                    </div>
                    <p className="font-hand text-lg text-[#C2410C] dark:text-orange-400">
                      Good distinction! Watch out for starvation if recursive nextTick runs forever.
                    </p>
                  </div>
                )}

                {previewTab === 'evaluation' && (
                  <div className="space-y-4">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                          weighted rubric (sample)
                        </p>
                        <p className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                          <span className="marker-yellow">8.1 / 10</span>
                        </p>
                      </div>
                      <PaperBadge tone="green">Solid answer</PaperBadge>
                    </div>
                    <div className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700 text-sm">
                      {[
                        { label: 'Technical correctness', w: '40%', val: '8.5' },
                        { label: 'Conceptual depth', w: '20%', val: '7.5' },
                        { label: 'Problem solving', w: '20%', val: '7.8' },
                        { label: 'Clarity', w: '10%', val: '8.5' },
                        { label: 'Answer structure', w: '10%', val: '8.0' },
                      ].map((r) => (
                        <div key={r.label} className="flex items-center justify-between py-2">
                          <span className="text-[#292524] dark:text-stone-300">
                            {r.label}{' '}
                            <span className="font-typewriter text-[11px] text-[#78716C]">
                              ({r.w})
                            </span>
                          </span>
                          <span className="font-typewriter font-medium text-[#1C1917] dark:text-white tabular-nums">
                            {r.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === 'report' && (
                  <div className="space-y-3">
                    <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                      sample 7-day study sheet
                    </p>
                    <div className="space-y-2.5 text-sm">
                      <div className="bg-[#FEF9C3]/55 dark:bg-yellow-950/30 border border-[#292524]/40 dark:border-stone-700 p-3 rounded-[7px_3px_6px_4px]">
                        <p className="font-semibold text-[#1C1917] dark:text-stone-100">
                          Day 1 · Event loop starvation
                        </p>
                        <p className="text-xs text-[#44403C] dark:text-stone-400 mt-0.5">
                          Compare recursive nextTick vs setImmediate with a quick local script.
                        </p>
                      </div>
                      <div className="bg-[#DCFCE7]/50 dark:bg-emerald-950/30 border border-[#292524]/40 dark:border-stone-700 p-3 rounded-[4px_7px_4px_6px]">
                        <p className="font-semibold text-[#1C1917] dark:text-stone-100">
                          Day 2 · Index field selectivity
                        </p>
                        <p className="text-xs text-[#44403C] dark:text-stone-400 mt-0.5">
                          Practice reading compound index plans on read-heavy queries.
                        </p>
                      </div>
                      <div className="bg-[#DBEAFE]/45 dark:bg-sky-950/30 border border-[#292524]/40 dark:border-stone-700 p-3 rounded-[6px_3px_7px_3px]">
                        <p className="font-semibold text-[#1C1917] dark:text-stone-100">
                          Day 3 · Direct-first answers
                        </p>
                        <p className="text-xs text-[#44403C] dark:text-stone-400 mt-0.5">
                          Open every response with your takeaway before walking through internals.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </SketchCard>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6">
        <PencilDivider />
      </div>

      {/* How It Works with Custom Hand-Drawn SVG Diagram */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <NotebookSectionTitle
            kicker="chapter 01 · workflow"
            title="How a practice round"
            highlight="actually flows"
            subtitle="Questioning, evaluation, and reporting run as separate steps so feedback stays fair and consistent across attempts."
          />
          <HandwrittenAnnotation className="hidden sm:inline-flex">
            no static question bank dumps
          </HandwrittenAnnotation>
        </div>

        <SketchCard className="p-5 sm:p-7 notebook-grid">
          <SketchWorkflowIllustration />
        </SketchCard>
      </section>

      {/* Asymmetric Feature Notes */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-12 lg:py-20 space-y-10">
        <NotebookSectionTitle
          kicker="chapter 02 · inside the notebook"
          title="Built for honest prep,"
          highlight="not hype"
          subtitle="Clear rubrics, session recovery, and real data tracking—without fake dashboards or meaningless AI buzzwords."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SketchCard wash="yellow" rotate="left" className="md:col-span-2 p-7 space-y-3">
            <p className="font-typewriter text-[11px] text-[#9A3412] dark:text-orange-300">
              deterministic rubric
            </p>
            <h3 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Application code does the math
            </h3>
            <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-300 max-w-xl">
              Each response is scored separately across technical correctness, conceptual depth,
              problem solving, clarity, and structure. Weighted totals are calculated strictly by
              server logic tailored to Technical, Coding, Behavioral, or HR rounds.
            </p>
            <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-dashed border-[#292524]/30 dark:border-stone-700 font-typewriter text-xs">
              <div>
                <p className="text-[#57534E] dark:text-stone-400">Technical</p>
                <p className="mt-1 font-semibold tabular-nums">40% correct</p>
              </div>
              <div>
                <p className="text-[#57534E] dark:text-stone-400">Coding</p>
                <p className="mt-1 font-semibold tabular-nums">25% logic</p>
              </div>
              <div>
                <p className="text-[#57534E] dark:text-stone-400">Behavioral</p>
                <p className="mt-1 font-semibold tabular-nums">25% structure</p>
              </div>
              <div>
                <p className="text-[#57534E] dark:text-stone-400">HR</p>
                <p className="mt-1 font-semibold tabular-nums">25% clarity</p>
              </div>
            </div>
          </SketchCard>

          <SketchCard wash="blue" rotate="right" variant="b" className="p-7 space-y-3">
            <p className="font-typewriter text-[11px] text-sky-900 dark:text-sky-300">
              pause &amp; resume
            </p>
            <h3 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Close the tab anytime
            </h3>
            <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-300">
              Every prompt and submitted response saves immediately. Pause mid-round, refresh your
              browser, and pick up right where you stopped.
            </p>
          </SketchCard>

          <SketchCard wash="terracotta" variant="b" className="p-7 space-y-3">
            <p className="font-typewriter text-[11px] text-[#9A3412] dark:text-orange-300">
              pdf resume grounding
            </p>
            <h3 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Questions about your work
            </h3>
            <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-300">
              Upload a PDF resume with explicit consent. Extracted text is isolated as untrusted
              data and used only to probe your real projects and stack.
            </p>
          </SketchCard>

          <SketchCard wash="green" rotate="left" className="md:col-span-2 p-7 space-y-3">
            <p className="font-typewriter text-[11px] text-emerald-900 dark:text-emerald-300">
              personal progress log
            </p>
            <h3 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Only real charts from real rounds
            </h3>
            <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-300 max-w-xl">
              New accounts start with a clean, blank notebook. As you finish rounds, your score
              trend and recurring missed-concept tally fill in automatically from actual reports.
            </p>
            <div className="flex items-center gap-1.5 pt-1 font-hand text-xl text-[#C2410C] dark:text-orange-400">
              <SketchStar className="w-4 h-4" />
              <span>English, Hindi, and Hinglish rounds supported.</span>
            </div>
          </SketchCard>
        </div>
      </section>

      {/* Supported Roles Sheet */}
      <section id="roles" className="mx-auto max-w-6xl px-6 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <NotebookSectionTitle
            kicker="chapter 03 · target tracks"
            title="Pick a role or"
            highlight="write your own"
          />
          <Link
            to="/signup"
            className="font-hand text-2xl font-semibold text-[#C2410C] dark:text-orange-400 underline underline-offset-4"
          >
            Start a worksheet →
          </Link>
        </div>

        <SketchCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b-[1.5px] border-[#292524]/70 dark:border-stone-700 bg-[#F0ECE2]/80 dark:bg-stone-800/70 font-typewriter text-xs text-[#44403C] dark:text-stone-300">
                <tr>
                  <th className="px-5 py-3.5">Role track</th>
                  <th className="px-5 py-3.5">What we practice together</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700">
                {ROLES.map((item) => (
                  <tr
                    key={item.role}
                    className="hover:bg-[#FEF9C3]/30 dark:hover:bg-stone-800/35 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0E8] whitespace-nowrap">
                      {item.role}
                    </td>
                    <td className="px-5 py-3.5 text-[#57534E] dark:text-stone-400">
                      {item.focus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SketchCard>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <NotebookSectionTitle kicker="chapter 04 · quick notes" title="Questions people ask" />

        <div className="divide-y divide-dashed divide-[#292524]/35 dark:divide-stone-700 border-y-[1.5px] border-[#292524]/70 dark:border-stone-700">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="font-medium text-[#1C1917] dark:text-[#F5F0E8]">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#C2410C] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm leading-relaxed text-[#57534E] dark:text-stone-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Sheet */}
      <section className="mx-auto max-w-6xl px-6 py-14">
        <SketchCard wash="beige" strong className="p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-hand text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Ready to open page one?
            </h2>
            <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
              Create your candidate notebook and start your first mock round in under a minute.
            </p>
          </div>
          <Link
            to="/signup"
            style={{ borderRadius: '11px 4px 10px 5px / 5px 10px 4px 11px' }}
            className="inline-flex items-center justify-center border-2 border-[#1C1917] dark:border-stone-200 bg-[#C2410C] dark:bg-orange-600 px-6 py-3 text-sm font-semibold text-[#FFFDF9] shadow-[4px_4px_0px_#1C1917] dark:shadow-[4px_4px_0px_rgba(0,0,0,0.65)] hover:bg-[#9A3412] hover-wobble transition-colors whitespace-nowrap shrink-0"
          >
            Start practicing →
          </Link>
        </SketchCard>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t-[1.5px] border-dashed border-stone-300 dark:border-stone-700 mt-6">
        <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E] dark:text-stone-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              InterviewIQ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-typewriter">Practice Smarter. Interview Better.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-typewriter">
            <Link to="/login" className="pencil-link hover:text-[#1C1917] dark:hover:text-white">
              Sign in
            </Link>
            <Link to="/signup" className="pencil-link hover:text-[#1C1917] dark:hover:text-white">
              Create account
            </Link>
            <Link
              to="/forgot-password"
              className="pencil-link hover:text-[#1C1917] dark:hover:text-white"
            >
              Reset password
            </Link>
            <a href="#faq" className="pencil-link hover:text-[#1C1917] dark:hover:text-white">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
