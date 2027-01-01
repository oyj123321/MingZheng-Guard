"""Serialized local GPU process OR OpenAI-compatible multi-LLM API adapter.

API credentials are read strictly from environment variables (or local untracked .env):
- OPENAI_API_KEY
- OPENAI_BASE_URL (default: https://api.openai-next.com/v1)
- MZ_LLM_MODEL (primary extractor, default: gpt-6.2-sol)
- MZ_LLM_REVIEW_MODEL (optional second-opinion conflict reviewer, default: gpt-6.3-astra)
"""
from __future__ import annotations

import base64
import json
import multiprocessing as mp
import os
import threading
import time
import urllib.request
from pathlib import Path
from typing import Optional

from pilot import compare, prompts

lock = threading.Lock()
worker = channel = None
_ENV_LOADED = False


def _load_local_dotenv() -> None:
    global _ENV_LOADED
    if _ENV_LOADED:
        return
    _ENV_LOADED = True
    env_path = Path(__file__).resolve().with_name(".env")
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def api_configured() -> bool:
    _load_local_dotenv()
    return bool(os.getenv("OPENAI_API_KEY"))


def chat_completion(
    prompt: str,
    model: Optional[str] = None,
    system: str = "You are a concise, faithful clinical record parser. Return strict JSON only.",
    max_tokens: int = 380,
    timeout: int = 35,
) -> dict:
    """Call an OpenAI-compatible chat/completions endpoint directly (bypassing dead local proxies)."""
    _load_local_dotenv()
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY not configured")
    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai-next.com/v1").rstrip("/")
    chosen_model = model or os.getenv("MZ_LLM_MODEL", "gpt-6.2-sol")

    body = json.dumps({
        "model": chosen_model,
        "temperature": 0.0,
        "max_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
    }, ensure_ascii=False).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "mingzheng-guard/0.29",
        },
        method="POST",
    )
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    t0 = time.perf_counter()
    with opener.open(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    elapsed_ms = round((time.perf_counter() - t0) * 1000)
    content = (((data.get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
    usage = data.get("usage") or {}
    return {
        "model": chosen_model,
        "content": content,
        "elapsed_ms": elapsed_ms,
        "usage": usage,
    }


def ocr_image_vlm(jpeg_bytes: bytes, timeout: int = 40) -> dict:
    """Faithful line-by-line transcription fallback via OpenAI-compatible vision API.

    Strictly transcribes visible text only; never guesses blurred drug names or gives advice.
    """
    _load_local_dotenv()
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY not configured")
    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai-next.com/v1").rstrip("/")
    chosen_model = os.getenv("MZ_VLM_MODEL") or os.getenv("MZ_LLM_MODEL", "gpt-6.2-sol")
    b64 = base64.b64encode(jpeg_bytes).decode("ascii")

    body = json.dumps({
        "model": chosen_model,
        "temperature": 0.0,
        "max_tokens": 700,
        "messages": [
            {
                "role": "system",
                "content": (
                    "你是忠实逐行抄录助手。只按图片中肉眼可见的文字逐行原样输出，保留日期、药名与剂量；"
                    "看不清的字统一写 [模糊]，严禁补全、猜测药名、诊断或给出任何建议。不要输出 markdown 代码块或解释。"
                ),
            },
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "请逐行忠实抄录这张合成处方/病历图上的全部文字："},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                ],
            },
        ],
    }, ensure_ascii=False).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "mingzheng-guard/0.29",
        },
        method="POST",
    )
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    t0 = time.perf_counter()
    with opener.open(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    elapsed_ms = round((time.perf_counter() - t0) * 1000)
    raw = (((data.get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
    lines = [ln.strip() for ln in raw.splitlines() if ln.strip() and not ln.strip().startswith("```")][:20]
    return {
        "lines": lines,
        "engine": f"vlm:{chosen_model}",
        "elapsed_ms": elapsed_ms,
    }


def extract_clinical_cues(note: str) -> dict:
    """Use primary LLM (and optional second-opinion model on ambiguity) to parse dirty notes.

    Strictly restricted to unstructured note comprehension; NEVER decides L1/L2/L3 blocking.
    """
    _load_local_dotenv()
    primary_model = os.getenv("MZ_LLM_MODEL", "gpt-6.2-sol")
    review_model = os.getenv("MZ_LLM_REVIEW_MODEL", "gpt-6.3-astra")
    prompt = (
        "请从以下合成门诊病历中提取结构化线索，严格只返回 JSON 对象（不要 markdown 代码块）：\n"
        '{"patient":{"name":"姓名或称呼","age":"年龄","sex":"男|女|未知","stage":"诊断或诊疗阶段","history":"既往史或缺失检验"},'
        '"meds":[{"name":"药名","status":"在用|停药|漏服|未知","note":"简短说明如化疗/抗凝/院外自服"}],'
        '"symptoms":["症状"],"missing_labs":["缺失检验"],"conflicts":["矛盾或模糊表述"]}\n'
        "病历原文：\n" + note[:1500]
    )
    res1 = chat_completion(prompt, model=primary_model, max_tokens=360)
    parsed1 = _parse_json_obj(res1["content"])
    conflicts = parsed1.get("conflicts") if isinstance(parsed1.get("conflicts"), list) else []
    has_uncertain = any(
        isinstance(m, dict) and m.get("status") in ("未知", "漏服", "停药")
        for m in (parsed1.get("meds") or [])
    )

    out = {
        "primary": {
            "model": res1["model"],
            "elapsed_ms": res1["elapsed_ms"],
            "parsed": parsed1,
        },
        "second_opinion": None,
    }

    # Trigger second-opinion model ONLY when conflicts/uncertain stop-states appear
    if (conflicts or has_uncertain) and review_model and review_model != primary_model:
        try:
            rev_prompt = (
                "你是第二路临床病历复核模型。请仅核对以下病历中的模糊/矛盾用药状态，"
                '严格返回 JSON：{"agreement":"一致|存在分歧","note":"不超过40字的复核结论"}\n'
                f"第一路提取：{json.dumps(parsed1, ensure_ascii=False)}\n病历原文：{note[:1200]}"
            )
            res2 = chat_completion(rev_prompt, model=review_model, max_tokens=160, timeout=25)
            out["second_opinion"] = {
                "model": res2["model"],
                "elapsed_ms": res2["elapsed_ms"],
                "parsed": _parse_json_obj(res2["content"]),
            }
        except Exception:
            out["second_opinion"] = {"model": review_model, "error": "第二路复核暂不可用"}
    return out


def _parse_json_obj(raw: str) -> dict:
    txt = raw.strip()
    if txt.startswith("```"):
        lines = [ln for ln in txt.splitlines() if not ln.strip().startswith("```")]
        txt = "\n".join(lines).strip()
    try:
        obj = json.loads(txt)
        return obj if isinstance(obj, dict) else {"raw": txt[:200]}
    except ValueError:
        s = txt.find("{")
        e = txt.rfind("}")
        if s >= 0 and e > s:
            try:
                obj = json.loads(txt[s:e + 1])
                return obj if isinstance(obj, dict) else {"raw": txt[:200]}
            except ValueError:
                pass
        return {"raw": txt[:200]}


def run(pipe):
    import torch
    from transformers import AutoTokenizer, AutoModelForImageTextToText
    torch.set_num_threads(2)
    if torch.cuda.mem_get_info()[0] < 59 * 1024**3:
        pipe.send({'failure': 'capacity'})
        return
    path = os.environ['MZ_PLANNER_PATH']
    tok = AutoTokenizer.from_pretrained(path, local_files_only=True)
    model = AutoModelForImageTextToText.from_pretrained(
        path, local_files_only=True,
        device_map={'': 0}, dtype=torch.bfloat16, attn_implementation='sdpa',
    ).eval()
    ids = [tok.encode(k, add_special_tokens=False) for k in 'ABC']
    assert all(len(x) == 1 for x in ids)
    with torch.inference_mode():
        while pipe.poll(120):
            try:
                key = pipe.recv()
            except EOFError:
                break
            if isinstance(key, dict):
                chat = tok.apply_chat_template(
                    [dict(role='user', content=key['prompt'])],
                    tokenize=False, add_generation_prompt=True, enable_thinking=False,
                )
                batch = tok(chat, return_tensors='pt', add_special_tokens=False).to('cuda')
                output = model.generate(**batch, max_new_tokens=640, do_sample=False)
                pipe.send(tok.decode(output[0, batch.input_ids.shape[1]:], skip_special_tokens=True))
                continue
            votes = ''
            for question in prompts(key):
                chat = tok.apply_chat_template(
                    [dict(role='user', content=question)],
                    tokenize=False, add_generation_prompt=True, enable_thinking=False,
                )
                batch = tok(chat, return_tensors='pt', add_special_tokens=False).to('cuda')
                scores = model(**batch, logits_to_keep=1, use_cache=False).logits[0, -1, [x[0] for x in ids]]
                if not torch.isfinite(scores).all():
                    raise ValueError('invalid logits')
                votes += 'ABC'[int(scores.argmax())]
            pipe.send(votes)


def infer(key):
    global worker, channel
    _load_local_dotenv()
    # Prefer OpenAI-compatible API when configured and local GPU path is absent
    if not os.getenv('MZ_PLANNER_PATH') and os.getenv('OPENAI_API_KEY'):
        if isinstance(key, dict) and 'prompt' in key:
            return chat_completion(key['prompt'])["content"]
        votes = ''
        for question in prompts(key):
            ans = chat_completion(
                question + "\n只回复一个字母：A、B 或 C。",
                max_tokens=8,
            )["content"].strip().upper()
            votes += ans[0] if ans and ans[0] in 'ABC' else 'C'
        return dict(compare(key, votes), model=os.getenv('MZ_LLM_MODEL', 'gpt-6.2-sol'))

    if not os.getenv('MZ_PLANNER_PATH'):
        raise RuntimeError('model offline')
    if not lock.acquire(False):
        raise RuntimeError('offline or busy')
    try:
        if worker is None or not worker.is_alive():
            ctx = mp.get_context('spawn')
            channel, client = ctx.Pipe()
            worker = ctx.Process(target=run, args=(client,), daemon=True)
            worker.start()
            client.close()
        channel.send(key)
        if not channel.poll(180):
            raise TimeoutError()
        result = channel.recv()
        if isinstance(result, dict) and result.get('failure') == 'capacity':
            raise RuntimeError('GPU busy')
        if isinstance(key, dict):
            return result
        return dict(compare(key, result), model=Path(os.environ['MZ_PLANNER_PATH']).name)
    except Exception:
        if worker and worker.is_alive():
            worker.terminate()
            worker.join(5)
        worker = None
        raise
    finally:
        lock.release()
