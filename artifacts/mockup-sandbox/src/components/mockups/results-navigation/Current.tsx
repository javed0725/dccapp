import "./_group.css";

import { BookOpen, ClipboardList } from "lucide-react";

const fieldClass =
  "h-10 w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 text-sm text-slate-200 placeholder:text-slate-500";

export function Current() {
  return (
    <div className="results-navigation-preview dark min-h-screen bg-[#080c16] p-3 text-foreground">
      <main className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0b101d]">
        <header className="border-b border-slate-800/80 px-5 py-5">
          <h1 className="text-2xl font-bold">Results</h1>
          <p className="mt-1 text-sm text-slate-400">Record and review student exam results</p>
        </header>

        <div className="overflow-x-auto border-b border-slate-800/80 bg-slate-900/70 p-2">
          <div className="flex w-max gap-2">
            <button className="flex h-10 items-center gap-2 rounded-lg bg-[#687fe9] px-3.5 text-sm font-medium text-slate-950">
              <BookOpen className="h-4 w-4" />
              Subject-wise Result
            </button>
            <button className="flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium text-slate-200">
              <ClipboardList className="h-4 w-4" />
              Model Test
            </button>
            <button className="flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium text-slate-200">
              <BookOpen className="h-4 w-4" />
              Question Bank
            </button>
          </div>
        </div>

        <section className="m-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="mb-5 text-xl font-semibold">Exam Details</h2>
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
      </main>
    </div>
  );
}
