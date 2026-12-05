import "./_group.css";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  FilePlus2,
  Sparkles,
} from "lucide-react";

type Feature = "subject" | "model" | "bank";

const features: Array<{
  id: Feature;
  title: string;
  description: string;
  icon: typeof BookOpen;
}> = [
  {
    id: "subject",
    title: "Subject-wise Result",
    description: "Enter marks and review subject results.",
    icon: BookOpen,
  },
  {
    id: "model",
    title: "Model Test",
    description: "Manage model tests and their results.",
    icon: ClipboardList,
  },
  {
    id: "bank",
    title: "Question Bank",
    description: "Organize questions and build papers.",
    icon: FilePlus2,
  },
];

const fieldClass =
  "h-10 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 text-sm text-slate-200 placeholder:text-slate-500";

function SubjectFeature() {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-2.5 text-blue-300">
          <BookOpen className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Exam Details</h2>
          <p className="mt-1 text-sm text-slate-400">Set up a subject-wise result entry.</p>
        </div>
      </div>
      <div className="space-y-4">
        <label className="block space-y-2 text-sm font-medium">
          Batch
          <div className={`${fieldClass} flex items-center justify-between text-slate-500`}>
            Select Batch <span aria-hidden="true">⌄</span>
          </div>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Subject
          <div className={`${fieldClass} flex items-center text-slate-500`}>e.g. Physics</div>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Exam Name / Topic
          <div className={`${fieldClass} flex items-center text-slate-500`}>e.g. Chapter Test</div>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          Total Marks
          <div className={`${fieldClass} flex items-center`}>100</div>
        </label>
      </div>
    </section>
  );
}

function ModelFeature() {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-2.5 text-violet-300">
          <ClipboardList className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Model Test</h2>
          <p className="mt-1 text-sm text-slate-400">Create, enter, and review model test marks.</p>
        </div>
      </div>
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
        <p className="font-medium">Model Test 1</p>
        <p className="mt-1 text-sm text-slate-400">Choose a batch and open a test to continue.</p>
      </div>
    </section>
  );
}

function BankFeature() {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-5 flex items-start gap-3">
        <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-2.5 text-emerald-300">
          <FilePlus2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Question Bank &amp; Paper Builder</h2>
          <p className="mt-1 text-sm text-slate-400">Manage questions and prepare exam papers.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <p className="font-medium">Question Bank</p>
          <p className="mt-1 text-sm text-slate-400">Browse or add questions.</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <p className="font-medium">Paper Builder</p>
          <p className="mt-1 text-sm text-slate-400">Create a paper from saved questions.</p>
        </div>
      </div>
    </section>
  );
}

export function CardGrid() {
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null);
  const selected = features.find((feature) => feature.id === selectedFeature);

  return (
    <div className="results-navigation-preview dark min-h-screen bg-[#080c16] p-3 text-foreground">
      <main className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0b101d]">
        <header className="border-b border-slate-800/80 px-5 py-5">
          <h1 className="text-2xl font-bold">Results</h1>
          <p className="mt-1 text-sm text-slate-400">Record and review student exam results</p>
        </header>

        {selectedFeature && selected ? (
          <div className="space-y-4 p-3">
            <button
              type="button"
              onClick={() => setSelectedFeature(null)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <ArrowLeft className="h-4 w-4" />
              All Options
            </button>
            {selectedFeature === "subject" && <SubjectFeature />}
            {selectedFeature === "model" && <ModelFeature />}
            {selectedFeature === "bank" && <BankFeature />}
          </div>
        ) : (
          <section className="space-y-4 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
              <Sparkles className="h-4 w-4 text-blue-300" />
              Choose an option to continue
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={() => setSelectedFeature(feature.id)}
                    className="group relative flex aspect-square min-h-0 flex-col items-start justify-between rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-400/50 hover:shadow-lg hover:shadow-blue-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                    aria-label={`Open ${feature.title}`}
                  >
                    <div className="flex w-full items-start justify-between">
                      <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-2.5 text-blue-300 transition-colors group-hover:bg-blue-500/20">
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-600 transition-colors group-hover:text-blue-300" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold leading-snug text-slate-100">{feature.title}</h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{feature.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
