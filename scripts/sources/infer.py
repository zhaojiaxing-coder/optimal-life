"""Offline MLX worker. One model load per run, one independent JSON request per line."""
import json
import sys
from pathlib import Path

from mlx_lm import load, generate

root = Path(sys.argv[1]).resolve(strict=True)
model, tokenizer = load(str(root))
for line in sys.stdin:
    try:
        messages = json.loads(line)
        prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        result = generate(model, tokenizer, prompt=prompt, max_tokens=380, verbose=False)
        print(json.dumps(result), flush=True)
    except Exception:
        print("null", flush=True)
