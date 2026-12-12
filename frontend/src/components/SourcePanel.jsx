export default function SourcePanel({ recommendations, catalogueCount }) {
  return (
    <div className="flex h-full flex-col border-l border-slate-800 bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <h2 className="truncate text-xs font-medium text-slate-300">
          Assessment details
          {recommendations.length > 0 && (
            <span className="ml-1.5 text-slate-600">{recommendations.length}</span>
          )}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        {recommendations.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="mb-3 text-3xl">◈</div>
            <p className="mb-2 text-xs leading-relaxed text-slate-500">
              Your SHL assessment shortlist and catalogue details will appear here.
            </p>
            {catalogueCount > 0 && (
              <p className="text-[11px] text-slate-600">
                Searching {catalogueCount} individual assessments
              </p>
            )}
          </div>
        ) : (
          recommendations.map((recommendation) => (
            <div key={recommendation.url} className="border-b border-slate-800 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <span className="text-xs font-medium leading-relaxed text-slate-200">
                  {recommendation.name}
                </span>
                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {recommendation.test_type}
                </span>
              </div>
              <a
                href={recommendation.url}
                target="_blank"
                rel="noreferrer"
                className="break-all text-[11px] text-emerald-400 transition hover:text-emerald-300"
              >
                Open SHL catalogue ↗
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
