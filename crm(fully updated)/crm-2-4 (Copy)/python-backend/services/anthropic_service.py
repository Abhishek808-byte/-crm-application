import os
import json
import httpx
from typing import AsyncGenerator

ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"


async def stream_claude_gen(prompt: str, model: str | None = None) -> AsyncGenerator[str, None]:
    """Async generator that yields text chunks from the Anthropic streaming API."""
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY is not configured in .env")

    model = model or os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-20250514")

    headers = {
        "Content-Type": "application/json",
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
    }
    payload = {
        "model": model,
        "max_tokens": 1200,
        "stream": True,
        "messages": [{"role": "user", "content": prompt}],
    }

    async with httpx.AsyncClient(timeout=120) as client:
        async with client.stream("POST", ANTHROPIC_URL, headers=headers, json=payload) as resp:
            if resp.status_code != 200:
                text = await resp.aread()
                raise ValueError(text.decode())

            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                payload_str = line[6:]
                if payload_str == "[DONE]":
                    return
                try:
                    evt = json.loads(payload_str)
                    if evt.get("type") == "content_block_delta":
                        text = evt.get("delta", {}).get("text", "")
                        if text:
                            yield text
                except Exception:
                    pass


async def stream_claude(prompt: str, on_chunk=None, model: str | None = None) -> str:
    """Callback-style streaming — calls on_chunk(text) for each delta. Returns full output."""
    output = ""
    async for text in stream_claude_gen(prompt, model=model):
        output += text
        if on_chunk:
            on_chunk(text)
    return output
