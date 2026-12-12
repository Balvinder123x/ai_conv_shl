# SHL Assessment Recommender

The original AI Codebase Assistant React layout is retained: the header, left
sidebar, chat bubbles, composer, loading indicator, and right-hand evidence
panel now support conversational SHL assessment recommendations.

## Run locally

1. Configure the LiteLLM credentials in `backend/.env`:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Set `LLM_API_KEY`, `LLM_BASE_URL`, and `LLM_MODEL`. The service also accepts
   `LITELLM_API_KEY`, `LITELLM_BASE_URL`, and `LITELLM_MODEL`.

2. Start the API:

   ```bash
   python -m venv .venv
   source .venv/bin/activate
   pip install -r backend/requirements.txt
   uvicorn backend.main:app --reload --port 8000
   ```

3. Start the React app in another terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open `http://localhost:5173`.

The backend can also be built from the project root with `docker build -t shl-recommender .`
and started with `docker run --env-file backend/.env -p 8000:8000 shl-recommender`.

## API

`GET /health` returns `{"status":"ok"}`.

`POST /chat` accepts the complete conversation history. The caller stores the
history; the API keeps no conversation state.

```json
{
  "messages": [
    {"role": "user", "content": "I am hiring a Java developer who works with stakeholders"}
  ]
}
```

The response follows the assignment schema exactly:

```json
{
  "reply": "Here are catalogue assessments relevant to the role.",
  "recommendations": [
    {
      "name": "Java 8 (New)",
      "url": "https://www.shl.com/products/product-catalog/view/java-8-new/",
      "test_type": "K"
    }
  ],
  "end_of_conversation": false
}
```

Recommendations are chosen only from `backend/data/shl_catalog.json`; returned
names and URLs are checked against that catalogue. Clarification and refusal
responses have an empty `recommendations` array. The UI loads the same catalogue
for supported short descriptions and applies an eight-message conversation cap.

The catalogue JSON contains the SHL catalogue entries available with this
project. To load another catalogue file, set `SHL_CATALOG_PATH` to its path; the
loader accepts `name` or `assessment_name`, `url` or `assessment_url`, a
`test_type`, and an optional `description`. The frontend's
`frontend/public/catalog.json` should be kept in sync to display supported
descriptions.
