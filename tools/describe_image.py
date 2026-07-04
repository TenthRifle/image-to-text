#!/usr/bin/env python3
"""
describe_image.py — Describe an image using OpenRouter's vision capability.

Usage:
    python tools/describe_image.py --image path/to/photo.jpg
    python tools/describe_image.py --image path/to/photo.png --prompt "What text appears in this image?"
    python tools/describe_image.py --image photo.jpg --output .tmp/my_description.json

Outputs a JSON file to .tmp/ and prints the description to stdout.
"""

import argparse
import base64
import json
import os
import sys
from datetime import datetime
from pathlib import Path

from openai import OpenAI, APIConnectionError, AuthenticationError, RateLimitError, BadRequestError
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
MODEL = "google/gemini-2.0-flash-lite-001"
DEFAULT_PROMPT = "Describe this image in detail."
SUPPORTED_FORMATS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
MEDIA_TYPE_MAP = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
}
WARN_SIZE_BYTES = 3_750_000  # ~3.75 MB


def validate_image(image_path: Path) -> str:
    """Validate the image file and return its media type. Exits on error."""
    if not image_path.exists():
        print(f"ERROR: Image file not found: {image_path}", file=sys.stderr)
        sys.exit(1)

    suffix = image_path.suffix.lower()
    if suffix not in SUPPORTED_FORMATS:
        print(f"ERROR: Unsupported format '{suffix}'. Supported: {', '.join(sorted(SUPPORTED_FORMATS))}", file=sys.stderr)
        sys.exit(1)

    size = image_path.stat().st_size
    if size > WARN_SIZE_BYTES:
        mb = size / 1_000_000
        print(f"WARNING: Image is {mb:.1f} MB. Files over ~3.75 MB may exceed the API limit. Attempting anyway...")

    return MEDIA_TYPE_MAP[suffix]


def load_image_as_base64(image_path: Path) -> str:
    with open(image_path, "rb") as f:
        return base64.standard_b64encode(f.read()).decode("utf-8")


def build_output_path(image_path: Path) -> str:
    stem = image_path.stem.lower().replace(" ", "_")
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    return f".tmp/description_{stem}_{ts}.json"


def describe_image(image_path: str, prompt: str, output: str) -> None:
    if not OPENROUTER_API_KEY:
        print("ERROR: OPENROUTER_API_KEY is not set in .env", file=sys.stderr)
        print("  -> Get your key at https://openrouter.ai/keys", file=sys.stderr)
        sys.exit(1)

    path = Path(image_path)
    media_type = validate_image(path)
    image_data = load_image_as_base64(path)
    data_url = f"data:{media_type};base64,{image_data}"

    print(f"Describing: {path.name}  |  model: {MODEL}")
    print(f"  Prompt: {prompt}")

    client = OpenAI(base_url=OPENROUTER_BASE_URL, api_key=OPENROUTER_API_KEY)

    try:
        completion = client.chat.completions.create(
            model=MODEL,
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {"url": data_url},
                        },
                        {
                            "type": "text",
                            "text": prompt,
                        },
                    ],
                }
            ],
        )
    except APIConnectionError:
        print("ERROR: Could not connect to OpenRouter API. Check your internet connection.", file=sys.stderr)
        sys.exit(1)
    except AuthenticationError:
        print("ERROR: Invalid OPENROUTER_API_KEY. Check your .env file.", file=sys.stderr)
        sys.exit(1)
    except RateLimitError:
        print("ERROR: Rate limit exceeded. Wait a moment and try again.", file=sys.stderr)
        sys.exit(1)
    except BadRequestError as e:
        print(f"ERROR: API rejected the request — {e}", file=sys.stderr)
        print("  -> This usually means the image is too large or the format is unsupported.", file=sys.stderr)
        sys.exit(1)

    description = completion.choices[0].message.content

    result = {
        "image_path": str(path.resolve()),
        "prompt": prompt,
        "description": description,
        "model": MODEL,
        "timestamp": datetime.now().isoformat(),
    }

    output_path = Path(output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print(f"\n--- Description ---")
    print(description)
    print(f"\nSaved to: {output}")


def main():
    parser = argparse.ArgumentParser(
        description="Describe an image using OpenRouter's vision capability."
    )
    parser.add_argument(
        "--image", required=True,
        help="Path to the image file (JPEG, PNG, GIF, or WEBP)"
    )
    parser.add_argument(
        "--prompt", default=DEFAULT_PROMPT,
        help=f'Question or instruction for the model (default: "{DEFAULT_PROMPT}")'
    )
    parser.add_argument(
        "--output", default=None,
        help="Output JSON path (default: auto-generated in .tmp/)"
    )

    args = parser.parse_args()
    output = args.output or build_output_path(Path(args.image))

    describe_image(image_path=args.image, prompt=args.prompt, output=output)


if __name__ == "__main__":
    main()
