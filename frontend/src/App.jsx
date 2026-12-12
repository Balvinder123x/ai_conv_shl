import { useEffect, useMemo, useState } from "react";

import ChatBox from "./components/ChatBox";
import RepoInput from "./components/RepoInput";
import Sidebar from "./components/Sidebar";
import SourcePanel from "./components/SourcePanel";
import { chat, checkHealth } from "./api";

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export default function App() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState(null);
  const [isOnline, setIsOnline] = useState(false);

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  );
  const messages = activeConversation?.messages ?? [];
  const catalogueByName = useMemo(
    () => Object.fromEntries(catalogue.map((item) => [item.name.toLowerCase(), item])),
    [catalogue],
  );
  const typeCounts = useMemo(
    () =>
      catalogue.reduce((counts, item) => {
        counts[item.test_type] = (counts[item.test_type] ?? 0) + 1;
        return counts;
      }, {}),
    [catalogue],
  );

  useEffect(() => {
    checkHealth()
      .then(() => setIsOnline(true))
      .catch((requestError) => {
        setIsOnline(false);
        setError(requestError.message);
      });

    fetch("/catalog.json")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the SHL catalogue.");
        return response.json();
      })
      .then(setCatalogue)
      .catch((catalogueError) => setError(catalogueError.message));
  }, []);

  function handleNewConversation() {
    setActiveConversationId(null);
    setError(null);
  }

  function handleSelectConversation(id) {
    setActiveConversationId(id);
    setError(null);
  }

  async function handleAsk(content) {
    if (isAsking) return;

    const conversationId = activeConversationId ?? makeId();
    const currentConversation =
      conversations.find((conversation) => conversation.id === conversationId) ?? {
        id: conversationId,
        title: content.slice(0, 48),
        messages: [],
        updatedAt: Date.now(),
      };
    const storedMessageCount = currentConversation.messages.filter(
      (message) => message.apiIncluded !== false,
    ).length;
    if (storedMessageCount > 6) return;
    const requestMessages = [
      ...currentConversation.messages
        .filter((message) => message.apiIncluded !== false)
        .map(({ role, content: messageContent }) => ({
          role,
          content: messageContent,
        })),
      { role: "user", content },
    ];
    const userMessage = {
      id: makeId(),
      role: "user",
      content,
      apiIncluded: false,
    };
    const nextConversation = {
      ...currentConversation,
      messages: [...currentConversation.messages, userMessage],
      updatedAt: Date.now(),
    };

    setActiveConversationId(conversationId);
    setConversations((previous) => [
      nextConversation,
      ...previous.filter((conversation) => conversation.id !== conversationId),
    ]);
    setIsAsking(true);
    setError(null);

    try {
      const result = await chat(requestMessages);
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                updatedAt: Date.now(),
                messages: [
                  ...conversation.messages.map((message) =>
                    message.id === userMessage.id
                      ? { ...message, apiIncluded: true }
                      : message,
                  ),
                  {
                    id: makeId(),
                    role: "assistant",
                    content: result.reply,
                    recommendations: result.recommendations,
                    endOfConversation: result.end_of_conversation,
                    apiIncluded: true,
                  },
                ],
              }
            : conversation,
        ),
      );
    } catch (requestError) {
      setError(requestError.message);
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  {
                    id: makeId(),
                    role: "assistant",
                    content:
                      "I couldn't reach the recommender for that message. Your request was not added to the conversation context; please try again.",
                    apiIncluded: false,
                    isError: true,
                  },
                ],
              }
            : conversation,
        ),
      );
    } finally {
      setIsAsking(false);
    }
  }

  function handleAddType(testType) {
    const typeLabels = {
      A: "ability and cognitive",
      B: "behavioral and competency",
      C: "competency",
      D: "development",
      E: "emotional intelligence",
      K: "knowledge and skills",
      P: "personality",
      S: "simulation",
    };
    const label = typeLabels[testType] ?? "assessment";
    handleAsk(`Please refine the shortlist to include ${label} assessments.`);
  }

  return (
    <div className="flex h-screen flex-col bg-slate-950">
      <RepoInput catalogueCount={catalogue.length} isOnline={isOnline} />

      {error && (
        <div className="flex items-center justify-between border-b border-red-900 bg-red-950 px-6 py-2 text-xs text-red-300">
          <span>⚠️ {error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-4 text-red-400 hover:text-red-200"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid flex-1 grid-cols-12 overflow-hidden">
        <aside className="col-span-3 hidden overflow-hidden md:flex md:flex-col lg:col-span-2">
          <Sidebar
            conversations={conversations}
            activeConversationId={activeConversationId}
            typeCounts={typeCounts}
            onNewConversation={handleNewConversation}
            onSelectConversation={handleSelectConversation}
            onAddType={handleAddType}
          />
        </aside>

        <main className="col-span-12 overflow-hidden md:col-span-9 lg:col-span-6">
          <ChatBox
            messages={messages}
            onAsk={handleAsk}
            isAsking={isAsking}
            catalogueByName={catalogueByName}
          />
        </main>

        <aside className="hidden overflow-hidden lg:col-span-4 lg:flex lg:flex-col">
          <SourcePanel
            recommendations={
              [...messages].reverse().find(
                (message) => message.role === "assistant" && message.recommendations?.length,
              )?.recommendations ?? []
            }
            catalogueCount={catalogue.length}
          />
        </aside>
      </div>
    </div>
  );
}
