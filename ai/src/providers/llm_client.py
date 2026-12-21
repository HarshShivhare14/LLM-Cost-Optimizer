"""Server-side LLM provider HTTP client for OpenAI, Gemini, and Anthropic."""

from __future__ import annotations

import httpx

from ai.prompts.workload_intake import WORKLOAD_INTAKE_SYSTEM_PROMPT


def call_llm_provider(
    provider: str,
    model: str,
    description: str,
    api_key: str,
    timeout_seconds: float,
) -> str:
    """Invoke the configured LLM provider using server-side credentials."""
    if provider == "openai":
        response = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": model,
                "temperature": 0,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": WORKLOAD_INTAKE_SYSTEM_PROMPT},
                    {"role": "user", "content": description},
                ],
            },
            timeout=timeout_seconds,
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]

    if provider in ("gemini", "google"):
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model}:generateContent"
        )
        response = httpx.post(
            url,
            headers={"x-goog-api-key": api_key},
            json={
                "contents": [
                    {
                        "parts": [
                            {
                                "text": (
                                    f"{WORKLOAD_INTAKE_SYSTEM_PROMPT}\n\n"
                                    f"User description:\n{description}"
                                )
                            }
                        ]
                    }
                ],
                "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
            },
            timeout=timeout_seconds,
        )
        response.raise_for_status()
        return response.json()["candidates"][0]["content"]["parts"][0]["text"]

    if provider == "anthropic":
        response = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
            },
            json={
                "model": model,
                "max_tokens": 1024,
                "temperature": 0,
                "system": WORKLOAD_INTAKE_SYSTEM_PROMPT,
                "messages": [{"role": "user", "content": description}],
            },
            timeout=timeout_seconds,
        )
        response.raise_for_status()
        return response.json()["content"][0]["text"]

    raise ValueError(f"Unsupported AI_PROVIDER '{provider}'")
