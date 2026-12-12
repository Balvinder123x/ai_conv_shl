import json
import os
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse


CATALOG_PATH = Path(__file__).parent / "data" / "shl_catalog.json"
VALID_TEST_TYPES = {"A", "B", "C", "D", "E", "K", "P", "S"}
TYPE_LABELS = {
    "ABILITY": "A",
    "COGNITIVE": "A",
    "BEHAVIOR": "B",
    "BEHAVIOURAL": "B",
    "BEHAVIORAL": "B",
    "COMPETENCY": "C",
    "DEVELOPMENT": "D",
    "EMOTIONAL INTELLIGENCE": "E",
    "KNOWLEDGE": "K",
    "SKILLS": "K",
    "TECHNICAL": "K",
    "PERSONALITY": "P",
    "SIMULATION": "S",
}
TOKEN_RE = re.compile(r"[a-z0-9+#.]+", re.IGNORECASE)
STOP_WORDS = {
    "a", "about", "after", "am", "an", "and", "are", "as", "at", "be",
    "candidate", "for", "from", "get", "have", "help", "hire", "hiring",
    "i", "in", "is", "it", "job", "looking", "me", "need", "of", "on",
    "or", "please", "recommend", "recommendation", "role", "some", "test",
    "tests", "that", "the", "this", "to", "we", "what", "with", "would",
}


@dataclass(frozen=True)
class Assessment:
    name: str
    url: str
    test_type: str
    description: str

    def public_data(self) -> dict[str, str]:
        return {"name": self.name, "url": self.url, "test_type": self.test_type}

    def prompt_data(self) -> dict[str, str]:
        result = self.public_data()
        if self.description:
            result["description"] = self.description
        return result


def _is_catalog_url(url: str) -> bool:
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "www.shl.com":
        return False
    return (
        "/product-catalog/view/" in parsed.path
        or parsed.path.startswith("/products/assessments/")
    )


def _normalize_test_type(value: object) -> str:
    parts = value if isinstance(value, list) else [value]
    codes: list[str] = []
    for part in parts:
        text = str(part or "").strip().upper()
        if text in VALID_TEST_TYPES:
            code = text
        else:
            code = next(
                (mapped for label, mapped in TYPE_LABELS.items() if label in text),
                "",
            )
            if not code:
                match = re.search(r"\b([ABCDEKPS])\b", text)
                code = match.group(1) if match else ""
        if code and code not in codes:
            codes.append(code)
    return ",".join(codes)


def load_catalog(path: Path | None = None) -> list[Assessment]:
    path = path or Path(os.getenv("SHL_CATALOG_PATH", str(CATALOG_PATH)))
    records = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("SHL catalogue must be a JSON array.")

    catalog: list[Assessment] = []
    seen_urls: set[str] = set()
    for record in records:
        name = str(record.get("name") or record.get("assessment_name") or "").strip()
        url = str(record.get("url") or record.get("assessment_url") or "").strip()
        test_type = _normalize_test_type(
            record.get("test_type") or record.get("test_types")
        )
        description = str(record.get("description", "")).strip()
        if (
            not name
            or not _is_catalog_url(url)
            or not test_type
            or not set(test_type.split(",")).issubset(VALID_TEST_TYPES)
        ):
            continue
        if url in seen_urls:
            continue
        seen_urls.add(url)
        catalog.append(Assessment(name, url, test_type, description))

    if not catalog:
        raise ValueError("The SHL catalogue contains no valid assessment entries.")
    return catalog


def _tokens(text: str) -> set[str]:
    return {
        token.lower()
        for token in TOKEN_RE.findall(text)
        if len(token) > 1 and token.lower() not in STOP_WORDS
    }


def retrieve_assessments(
    messages: list[dict[str, str]],
    catalog: list[Assessment],
    limit: int = 18,
) -> list[Assessment]:
    user_messages = [message["content"] for message in messages if message["role"] == "user"]
    if not user_messages:
        return []

    latest_tokens = _tokens(user_messages[-1])
    all_tokens = _tokens(" ".join(user_messages))
    scored: list[tuple[int, int, Assessment]] = []
    for assessment in catalog:
        name_tokens = _tokens(assessment.name)
        description_tokens = _tokens(assessment.description)
        latest_overlap = latest_tokens & (name_tokens | description_tokens)
        total_overlap = all_tokens & (name_tokens | description_tokens)
        score = 5 * len(latest_tokens & name_tokens)
        score += 2 * len(latest_tokens & description_tokens)
        score += 2 * len((all_tokens - latest_tokens) & name_tokens)
        score += len((all_tokens - latest_tokens) & description_tokens)
        lowered_query = user_messages[-1].casefold()
        if assessment.name.casefold() in lowered_query:
            score += 12
        if re.search(r"\bopq\b", lowered_query) and "opq" in assessment.name.casefold():
            score += 12
        if re.search(r"\bgsa\b", lowered_query) and "global skills assessment" in assessment.name.casefold():
            score += 12
        if latest_overlap:
            score += 2
        if total_overlap:
            score += 1
        if score:
            scored.append((score, -len(name_tokens), assessment))

    scored.sort(key=lambda result: (result[0], result[1]), reverse=True)
    if scored:
        return [entry[2] for entry in scored[:limit]]
    return catalog[:limit]
