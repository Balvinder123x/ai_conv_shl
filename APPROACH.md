# Approach

The React UI preserves the supplied assistant's header, three-column layout,
sidebar, chat bubbles, composer, loading state, colors, and responsive behavior.
Repository controls were replaced with SHL conversation history, catalogue
filters, and assessment detail panels.

The FastAPI service is stateless: the client sends the full alternating message
history on every `POST /chat`. A small lexical retriever searches the local
catalogue by name and description, weights the latest user request most heavily,
and supplies a bounded candidate set to LiteLLM. The prompt separates clarify,
recommend, refine, compare, and refuse behavior. The API validates the model's
selected names against catalogue records before returning the assignment's exact
response schema; URLs are never accepted from free-form model output.

The service also has deterministic checks for vague requests, common prompt
injection attempts, and explicitly off-topic requests. It reserves the eighth
message for the assistant response, uses a 25-second model timeout, and returns
explicit API errors when credentials or the model service are unavailable.

Focused checks cover the health and chat schemas, vague-query clarification,
catalogue-only recommendations, Java retrieval, OPQ/GSA comparison mentions,
and the conversation cap. The React production bundle was built and the local
chat flow was exercised in a browser. Public trace replay and Recall@5 were not
measured because the provided archive did not include the assignment's trace
set.

**Catalogue caveat:** the provided attachments contained the AI Codebase
Assistant archive and LLM settings, but not the assignment's SHL catalogue JSON
or SHL starter repository. The included catalogue has 268 validated SHL
assessment URLs assembled from available public SHL catalogue records. Replace
it with the official assignment catalogue before final scoring to ensure full
catalogue coverage. `SHL_CATALOG_PATH` can point the backend to a replacement
JSON file with `name`/`assessment_name`, `url`/`assessment_url`, `test_type`,
and optional `description` fields.

**AI tools:** Copilot SDK in VS Code was used to inspect the supplied React UI,
implement the changes, and run targeted tests/build checks.
