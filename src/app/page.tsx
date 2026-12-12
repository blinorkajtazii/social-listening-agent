import { Workspace } from "@/features/leads/Workspace";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <header className="mb-6 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Social listening outreach</h1>
        <p className="text-slate-600">
          Find public posts about big life moments, then review a suggested reply for each person.
        </p>
        <p className="inline-block rounded-md bg-indigo-50 px-2.5 py-1 text-sm text-indigo-900">
          Nothing is sent automatically. You review, copy, and post every message yourself.
        </p>
      </header>
      <Workspace />
    </main>
  );
}
