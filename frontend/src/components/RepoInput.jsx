export default function RepoInput({ catalogueCount, isOnline }) {
  return (
    <div className="border-b border-slate-800 bg-slate-900 px-6 py-4">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-lg">🤖</span>
          <h1 className="text-base font-semibold text-slate-100">
            SHL Assessment Recommender
          </h1>
        </div>

        <div className="flex flex-1 items-center">
          <p className="text-sm text-slate-500">
            Conversational assessment matching, grounded in SHL catalogue data
          </p>
        </div>

        <span className="whitespace-nowrap rounded-full bg-slate-950 px-3 py-1 text-xs text-slate-400">
          <span className={isOnline ? "text-emerald-400" : "text-amber-400"}>
            ●
          </span>{" "}
          {isOnline ? "Connected" : "Connecting"}
          {catalogueCount > 0 && ` · ${catalogueCount} assessments`}
        </span>
      </div>
    </div>
  );
}
