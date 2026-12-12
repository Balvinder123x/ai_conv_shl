from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .agent import LLMNotConfigured, LLMUnavailable, respond
from .catalog import load_catalog
from .models import ChatRequest, ChatResponse


app = FastAPI(
    title="SHL Assessment Recommender",
    description="A stateless conversational recommender grounded in the SHL catalogue.",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

CATALOG = load_catalog()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    messages = [message.model_dump() for message in request.messages]
    try:
        result = await respond(messages, CATALOG)
    except LLMNotConfigured as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except LLMUnavailable as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return ChatResponse(
        reply=result.reply,
        recommendations=[recommendation.public_data() for recommendation in result.recommendations],
        end_of_conversation=result.end_of_conversation,
    )
