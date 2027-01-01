"""Guard 0.9.9. Constrained planner and optional local image adapter."""
import io
import json
import os
from pathlib import Path
import subprocess
import sys
from threading import Lock
from flask import request, abort, jsonify, Blueprint, current_app
from retrieval099 import retrieve, QUERIES

api = Blueprint('assist', __name__)
vision_lock = Lock()
ocr_lock = Lock()
speech_lock = Lock()
JPEG_SOI = b'\xff\xd8\xff'


@api.before_request
def protect():
    if request.headers.get('X-Guard') != 'assist':
        abort(400)


@api.post('/api/evidence')
def evidence():
    d = request.get_json(silent=True)
    if not isinstance(d, dict) or str(d.get('task')) not in QUERIES:
        abort(400)
    return jsonify(retrieve(d['task']))


@api.post('/api/next')
def plan():
    from live import infer
    d = request.get_json(silent=True)
    if (not isinstance(d, dict) or set(d) != {'missing','conflicts','task'}
            or str(d['task']) not in QUERIES
            or any(type(d[k]) is not int or not 0 <= d[k] <= 500 for k in ('missing','conflicts'))):
        abort(400)
    tools = ['retrieve']
    if d['missing']:
        tools.append('ask')
    if d['conflicts']:
        tools.append('review')
    docs = retrieve(d['task'])
    prompt = ('仅返回一个 JSON 对象，格式 {"tool":"retrieve","cite":0}。冲突优先 review，'
              '否则有缺项优先 ask，否则 retrieve。cite 选择与查询最相关的摘要下标，从0开始。'
              + json.dumps([tools,d,docs['query'],docs['items']], ensure_ascii=False))
    try:
        choice = json.loads(infer({'prompt':prompt}))
        if (set(choice) != {'tool','cite'} or choice['tool'] not in tools or
                type(choice['cite']) is not int or not 0 <= choice['cite'] < len(docs['items'])):
            raise ValueError
    except Exception:
        return jsonify(error='模型不可用或参数核验失败'),503
    return jsonify(choice=choice, model=Path(os.environ.get('MZ_PLANNER_PATH','local')).name,
                   inputs=d, allowed=tools, evidence=docs)


@api.post('/api/tongue')
def tongue():
    if request.mimetype != 'image/jpeg' or request.headers.get('X-Synthetic') != 'yes':
        abort(400)
    cl = request.content_length
    if cl is not None and (cl <= 0 or cl > 3_000_000):
        abort(400)
    if not os.getenv('GUARD_VISION'):
        abort(503)
    blob = request.get_data(cache=False)
    if not blob or len(blob) > 3_000_000 or not blob.startswith(JPEG_SOI):
        abort(400)
    if not vision_lock.acquire(False):
        abort(429)
    try:
        proc = subprocess.run([sys.executable, str(Path(__file__).resolve())],
                              input=blob, capture_output=True, timeout=60,
                              env=dict(os.environ, CUDA_VISIBLE_DEVICES=''))
        if proc.returncode:
            err = proc.stderr.decode('utf-8', 'replace').strip()[:240]
            current_app.logger.warning('tongue subprocess failed rc=%s err=%s', proc.returncode, err)
            abort(503)
        return jsonify(json.loads(proc.stdout))
    except (subprocess.TimeoutExpired, ValueError):
        abort(503)
    finally:
        vision_lock.release()


# Faithful line-by-line OCR of a synthetic image. Never supplies rule text or
# rewrites records; the UI always shows the transcription for manual confirmation.
# Optional VLM fallback (GUARD_OCR_VLM=1) is gated separately, off by default.
@api.post('/api/ocr')
def ocr():
    if request.mimetype != 'image/jpeg' or request.headers.get('X-Synthetic') != 'yes':
        abort(400)
    cl = request.content_length
    if cl is not None and (cl <= 0 or cl > 3_000_000):
        abort(400)
    blob = request.get_data(cache=False)
    if not blob or len(blob) > 3_000_000 or not blob.startswith(JPEG_SOI):
        abort(400)
    if not ocr_lock.acquire(False):
        abort(429)
    try:
        # 1. Prefer local offline RapidOCR subprocess when configured
        if os.getenv('GUARD_OCR_PY'):
            proc = subprocess.run([os.environ['GUARD_OCR_PY'], str(Path(__file__).with_name('ocr099.py'))],
                                  input=blob, capture_output=True, timeout=60,
                                  env=dict(os.environ, CUDA_VISIBLE_DEVICES=''))
            if proc.returncode:
                err = proc.stderr.decode('utf-8', 'replace').strip()[:240]
                current_app.logger.warning('ocr subprocess failed rc=%s err=%s', proc.returncode, err)
                abort(503)
            out = json.loads(proc.stdout.decode('utf-8'))
            if isinstance(out, dict):
                out.setdefault('engine', 'rapidocr-local')
            return jsonify(out)
        # 2. Clean automatic fallback to online faithful VLM transcription when API key is configured
        from live import api_configured, ocr_image_vlm
        if not api_configured():
            abort(503)
        return jsonify(ocr_image_vlm(blob))
    except (subprocess.TimeoutExpired, ValueError, UnicodeDecodeError):
        abort(503)
    except Exception as exc:
        current_app.logger.warning('vlm ocr fallback failed: %s', exc)
        abort(503)
    finally:
        ocr_lock.release()


# Speech to text after a short synthetic dictation. Same isolation as OCR: CPU only,
# one at a time, audio is never written to disk. Similar drug names are only suggested.
@api.post('/api/asr')
def speech():
    import asr
    if request.mimetype != 'audio/wav' or request.headers.get('X-Synthetic') != 'yes':
        abort(400)
    if not asr.ready():
        return jsonify(error='语音模型未就绪，请先安装语音组件，或手工输入'), 503
    blob = request.get_data(cache=False)
    if len(blob) > asr.MAX_BYTES or not blob.startswith(b'RIFF'):
        abort(400)
    if not speech_lock.acquire(False):
        abort(429)
    try:
        proc = subprocess.run([sys.executable, str(Path(asr.__file__).resolve())],
                              input=blob, capture_output=True, timeout=60,
                              env=dict(os.environ, CUDA_VISIBLE_DEVICES=''))
        if proc.returncode:
            err = proc.stderr.decode('utf-8', 'replace').strip()[-240:]
            current_app.logger.warning('speech subprocess failed rc=%s err=%s', proc.returncode, err)
            abort(503)
        return jsonify(json.loads(proc.stdout.decode('utf-8')))
    except (subprocess.TimeoutExpired, ValueError):
        abort(503)
    finally:
        speech_lock.release()


def analyze():
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = 4_000_000
    blob = sys.stdin.buffer.read()
    im = Image.open(io.BytesIO(blob))
    if im.format != 'JPEG' or max(im.size)>640 or min(im.size)<64:
        return {'warning':'请换用清晰的合成裁剪图'}
    im.load()
    from PIL import ImageStat
    grayscale = im.convert('L')
    if min(ImageStat.Stat(grayscale.resize((32,32))).var)<15 or any(
            max(ImageStat.Stat(grayscale.resize(size)).var)<8 for size in [(24,1),(1,24)]):
        return {'warning':'图像缺乏二维明暗变化，请人工核对。'}
    sys.path.insert(0,os.environ['GUARD_VISION'])
    import torch, vision
    torch.set_num_threads(2)
    output = {}
    for task in ['tongue_color',vision.COAT]:
        data = vision.analyze(blob,[0,0,1000,1000],only=task)
        if data.get('warning'):
            return {'warning':data['warning']}
        output[task] = data['models'][task][0]
        output[task+'_version'] = data['digests'][task]
    return dict(output, source=data['source'])



# CPU-only second opinion on a single ambiguous mention. Never updates the rules.
subject_lock = Lock()


@api.post('/api/subject')
def subject():
    from intake import records
    d=request.get_json(silent=True)
    try:
        rows=records(d['text'])
        a,b=d['start'],d['end']
        if len(rows)!=1 or not (type(a) is type(b) is int and 0<=a<b<=len(rows[0]['text'])):
            abort(400)
    except (KeyError,TypeError,ValueError):
        abort(400)
    if not os.getenv('GUARD_MODELS') or not subject_lock.acquire(False):
        abort(503)
    try:
        s=rows[0]['text']
        proc=subprocess.run([sys.executable,str(Path(__file__).with_name('subject099.py'))],
                            input=json.dumps([s[:a],s[a:b],s[b:]]).encode(),capture_output=True,
                            env=dict(os.environ,CUDA_VISIBLE_DEVICES=''),timeout=65)
        answer=proc.stdout.decode().strip()
        if proc.returncode or answer not in ('A','B','C'):
            abort(503)
        return jsonify(owner={'A':'患者','B':'家属','C':'未知'}[answer],model='Qwen3.5-2B')
    except subprocess.TimeoutExpired:
        abort(503)
    finally:
        subject_lock.release()

if __name__ == '__main__':
    print(json.dumps(analyze()))
