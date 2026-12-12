import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";

import Loader from "./Loader";

const EXAMPLES = [
  "I’m hiring a Java developer who works with stakeholders.",
  "We need to assess numerical reasoning and attention to detail.",
  "What is the difference between OPQ and GSA?",
];

const TYPE_LABELS = {
  A: "Ability",
  B: "Behavior",
  C: "Competency",
  D: "Development",
  E: "Emotional intelligence",
  K: "Knowledge & skills",
  P: "Personality",
  S: "Simulation",
};

function isOfficialUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname === "www.shl.com";
  } catch {
    return false;
  }
}

export default function ChatBox({
  messages,
  onAsk,
  isAsking,
  catalogueByName,
}) {
  const [question, setQuestion] = useState("");
  const bottomRef = useRef(null);
  const apiMessageCount = messages.filter(
    (message) => message.apiIncluded !== false,
  ).length;
  const turnLimitReached = apiMessageCount >= 8;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAsking]);

  function handleSubmit() {
    const trimmed = question.trim();
    if (!trimmed || isAsking || turnLimitReached) return;
    onAsk(trimmed);
    setQuestion("");
  }

  function renderMessageContent(message) {
    const allowedLinks = new Set(
      Object.values(catalogueByName).map((assessment) => assessment.url),
    );
    return (
      <div className="prose-sm max-w-none">
        <ReactMarkdown
          components={{
            code: ({ inline, children }) =>
              inline ? (
                <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-xs text-emerald-300">
                  {children}
                </code>
              ) : (
                <pre className="my-2 overflow-x-auto rounded-md bg-slate-950 p-3">
                  <code className="font-mono text-xs text-emerald-300">
                    {children}
                  </code>
                </pre>
              ),
            a: ({ href, children }) =>
              href && allowedLinks.has(href) ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 underline hover:text-emerald-300"
                >
                  {children}
                </a>
              ) : (
                <span>{children}</span>
              ),
            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
            ul: ({ children }) => (
              <ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>
            ),
            strong: ({ children }) => (
              <strong className="font-semibold text-slate-100">{children}</strong>
            ),
          }}
        >
          {message.content}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.length === 0 && !isAsking && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 text-4xl">💬</div>
            <p className="mb-1 text-sm text-slate-400">
              Describe the role and skills you need to assess
            </p>
            <p className="max-w-md text-xs leading-relaxed text-slate-600">
              I’ll clarify missing details, then suggest relevant assessments from the SHL catalogue.
            </p>
            <div className="mt-4 flex max-w-lg flex-col gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  onClick={() => onAsk(example)}
                  className="rounded-md border border-slate-800 px-3 py-1.5 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={message.id ?? index}
            className={
              message.role === "user" ? "flex justify-end" : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[80%] rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white"
                  : `max-w-[92%] rounded-lg border px-4 py-3 text-sm ${
                      message.isError
                        ? "border-red-900 bg-red-950 text-red-200"
                        : "border-slate-800 bg-slate-900 text-slate-200"
                    }`
              }
            >
              {message.role === "user" ? message.content : renderMessageContent(message)}

              {message.role === "assistant" &&
                message.recommendations?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {message.recommendations.map((recommendation) => {
                      const catalogueItem =
                        catalogueByName[recommendation.name.toLowerCase()];
                      const description = catalogueItem?.description;
                      return (
                        <article
                          key={recommendation.url}
                          className="rounded-md border border-slate-700 bg-slate-950/70 p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-sm font-semibold text-slate-100">
                              {recommendation.name}
                            </h3>
                            <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                              {TYPE_LABELS[recommendation.test_type] ??
                                recommendation.test_type}
                            </span>
                          </div>
                          {description && (
                            <p className="mt-2 text-xs leading-relaxed text-slate-400">
                              {description}
                            </p>
                          )}
                          {isOfficialUrl(recommendation.url) && (
                            <a
                              href={recommendation.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
                            >
                              View in SHL catalogue ↗
                            </a>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
            </div>
          </div>
        ))}

        {isAsking && (
          <div className="flex justify-start">
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-3">
              <Loader message="Reviewing the SHL catalogue..." />
            </div>
          </div>
        )}

        {turnLimitReached && (
          <p className="text-center text-xs text-slate-600">
            This conversation reached the 8-message limit. Start a new conversation to continue.
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-800 bg-slate-900 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
            placeholder={
              turnLimitReached
                ? "Start a new conversation to continue"
                : "Describe a role, key skills, or paste a job description..."
            }
            disabled={isAsking || turnLimitReached}
            className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-emerald-500 disabled:opacity-50"
          />
          <button
            onClick={handleSubmit}
            disabled={isAsking || turnLimitReached || !question.trim()}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
