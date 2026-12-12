import { useState } from "react";

const TYPE_LABELS = {
  A: "Ability & cognitive",
  B: "Behavioral",
  C: "Competency",
  D: "Development",
  E: "Emotional intelligence",
  K: "Knowledge & skills",
  P: "Personality",
  S: "Simulations",
};

export default function Sidebar({
  conversations,
  activeConversationId,
  typeCounts,
  onNewConversation,
  onSelectConversation,
  onAddType,
}) {
  const [tab, setTab] = useState("chats");
  const testTypes = Object.keys(typeCounts).sort((left, right) =>
    (TYPE_LABELS[left] ?? left).localeCompare(TYPE_LABELS[right] ?? right),
  );

  return (
    <div className="flex h-full flex-col border-r border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 p-3">
        <button
          onClick={onNewConversation}
          className="w-full whitespace-nowrap rounded-md bg-emerald-600 px-2 py-2 text-left text-[11px] font-medium text-white transition hover:bg-emerald-500"
        >
          <span className="mr-2 text-base leading-none">＋</span>
          New conversation
        </button>
      </div>

      <div className="flex border-b border-slate-800">
        {[
          ["chats", "History"],
          ["catalogue", "Explore"],
        ].map(([name, label]) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={
              "flex-1 px-3 py-2.5 text-xs font-medium transition " +
              (tab === name
                ? "border-b-2 border-emerald-500 text-emerald-400"
                : "text-slate-500 hover:text-slate-300")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "chats" && (
        <div className="flex-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-600">
              Your recent conversations will appear here.
            </p>
          ) : (
            conversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => onSelectConversation(conversation.id)}
                title={conversation.title}
                className={
                  "mb-1 block w-full truncate rounded px-2 py-2 text-left text-xs transition " +
                  (activeConversationId === conversation.id
                    ? "bg-slate-800 text-emerald-400"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200")
                }
              >
                {conversation.title || "New conversation"}
              </button>
            ))
          )}
        </div>
      )}

      {tab === "catalogue" && (
        <div className="flex-1 overflow-y-auto p-3">
          <p className="mb-3 text-xs leading-relaxed text-slate-500">
            Add an assessment type to your requirements:
          </p>
          {testTypes.map((testType) => (
            <button
              key={testType}
              onClick={() => onAddType(testType)}
              className="mb-2 flex w-full items-center justify-between rounded-md border border-slate-800 px-2.5 py-2 text-left text-xs text-slate-400 transition hover:border-slate-600 hover:bg-slate-800 hover:text-slate-200"
            >
              <span>{TYPE_LABELS[testType] ?? `Type ${testType}`}</span>
              <span className="ml-2 rounded bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-500">
                {typeCounts[testType]}
              </span>
            </button>
          ))}
          {testTypes.length === 0 && (
            <p className="text-center text-xs text-slate-600">
              Loading catalogue…
            </p>
          )}
        </div>
      )}
    </div>
  );
}
