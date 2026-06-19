import os
from typing import AsyncGenerator, Callable
from openai import AsyncAzureOpenAI


def _get_client() -> AsyncAzureOpenAI:
    api_key  = os.getenv("OPENAI_API_KEY")
    endpoint = os.getenv("OPENAI_API_URL")
    version  = os.getenv("OPENAI_API_VERSION", "2024-12-01-preview")
    if not api_key:
        raise ValueError("OPENAI_API_KEY is not set in .env")
    if not endpoint:
        raise ValueError("OPENAI_API_URL is not set in .env")
    return AsyncAzureOpenAI(api_key=api_key, azure_endpoint=endpoint, api_version=version)


async def stream_openai(prompt: str, on_chunk: Callable[[str], None] | None = None, model: str | None = None) -> str:
    """Stream a chat completion; call on_chunk(text) for each delta. Returns full output."""
    client     = _get_client()
    deployment = model or os.getenv("INFERENCE_MODEL", "gpt-4o-mini")

    stream = await client.chat.completions.create(
        model=deployment,
        max_tokens=1200,
        stream=True,
        messages=[{"role": "user", "content": prompt}],
    )

    output = ""
    async for chunk in stream:
        text = chunk.choices[0].delta.content or ""
        if text:
            output += text
            if on_chunk:
                on_chunk(text)
    return output


async def stream_openai_gen(prompt: str, model: str | None = None) -> AsyncGenerator[str, None]:
    """Async generator version — yields text chunks one by one."""
    client     = _get_client()
    deployment = model or os.getenv("INFERENCE_MODEL", "gpt-4o-mini")

    stream = await client.chat.completions.create(
        model=deployment,
        max_tokens=1200,
        stream=True,
        messages=[{"role": "user", "content": prompt}],
    )

    async for chunk in stream:
        text = chunk.choices[0].delta.content or ""
        if text:
            yield text


async def call_openai(prompt: str, model: str | None = None) -> str:
    """Non-streaming single call — returns full text."""
    client     = _get_client()
    deployment = model or os.getenv("INFERENCE_MODEL", "gpt-4o-mini")

    resp = await client.chat.completions.create(
        model=deployment,
        messages=[{"role": "user", "content": prompt}],
    )
    return resp.choices[0].message.content or ""
