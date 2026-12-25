"""CPU-only faithful transcription of a synthetic image. Never invents or corrects facts.

Reads one JPEG from stdin, writes one JSON object to stdout. Runs in an isolated
subprocess with CUDA_VISIBLE_DEVICES='' so it never shares the GPU worker or the
main Flask process. Output is line-by-line with confidence and position so the
UI can flag low-confidence lines for manual review before they enter the four boxes.
"""
import io
import json
import sys

LOW_CONF = 0.75          # below this, a line is flagged for manual review
MAX_LINE_CHARS = 180     # per OCR line; guards against garbage runs
MAX_LINES = 20           # matches records() in intake.py
MAX_TOTAL_CHARS = 1800   # matches records() 1800-char limit in intake.py
MAX_IMAGE_PIXELS = 4_000_000


def _rows_in_reading_order(items):
    """Sort detected boxes into top-to-bottom rows, then left-to-right within a row.

    Compares each box against the current row's running mean center y (rather than
    the last appended box) so slightly tilted lines cannot staircase-drift into
    neighboring rows.
    """
    if not items:
        return []
    items = sorted(items, key=lambda r: r['y'])
    heights = [r['h'] for r in items]
    band = max(8.0, sorted(heights)[len(heights) // 2] * 0.6)
    rows, cur = [], [items[0]]
    row_y = items[0]['y']
    for it in items[1:]:
        if abs(it['y'] - row_y) <= band:
            cur.append(it)
            row_y = sum(r['y'] for r in cur) / len(cur)
        else:
            rows.append(cur)
            cur = [it]
            row_y = it['y']
    rows.append(cur)
    out = []
    for row in rows:
        row.sort(key=lambda r: r['x'])
        out.extend(row)
    return out


def _cap_lines_and_chars(ordered, max_lines=MAX_LINES, max_chars=MAX_TOTAL_CHARS):
    """Cap output to both <= max_lines and <= max_chars (matching intake.records)."""
    kept = []
    used = 0
    truncated = False
    for idx, item in enumerate(ordered):
        if len(kept) >= max_lines:
            truncated = True
            break
        sep = 1 if kept else 0
        rem = max_chars - used - sep
        if rem <= 0:
            truncated = True
            break
        txt = item['text']
        if len(txt) > rem:
            kept.append(dict(item, text=txt[:rem]))
            truncated = True
            if idx + 1 < len(ordered):
                truncated = True
            break
        kept.append(item)
        used += sep + len(txt)
    return kept, truncated


def analyze():
    from PIL import Image, ImageStat
    Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
    blob = sys.stdin.buffer.read()
    if not blob or len(blob) > 3_000_000:
        return {'warning': '图片为空或超过 3 MB，请换用清晰的合成病历图'}
    try:
        im = Image.open(io.BytesIO(blob))
    except Exception:
        return {'warning': '无法解析图片，请换用 JPEG 合成图'}
    if im.format != 'JPEG':
        return {'warning': '仅接受 JPEG 合成图'}
    w, h = im.size
    if max(w, h) > 1800 or min(w, h) < 64 or w * h > MAX_IMAGE_PIXELS:
        return {'warning': '图片尺寸不合适，请控制在 64–1800 像素'}
    try:
        im.load()
    except Exception:
        return {'warning': '无法解析图片，请换用 JPEG 合成图'}
    gray = im.convert('L')
    if min(ImageStat.Stat(gray.resize((32, 32))).var) < 15:
        return {'warning': '图像缺乏明暗变化，请人工核对或换图'}

    try:
        from rapidocr_onnxruntime import RapidOCR
    except Exception:
        return {'warning': 'OCR 引擎未就绪，请人工录入'}
    engine = RapidOCR()
    result, _ = engine(blob)
    if not result:
        return {'warning': '未识别到文字，请人工录入'}

    items = []
    for box, text, score in result:
        text = (text or '').strip()
        if not text:
            continue
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        items.append(dict(text=text[:MAX_LINE_CHARS], conf=round(float(score), 3),
                          y=sum(ys) / len(ys), x=min(xs), h=max(ys) - min(ys)))
    ordered = _rows_in_reading_order(items)
    items, truncated = _cap_lines_and_chars(ordered)
    if not items:
        return {'warning': '未识别到有效文字，请人工录入'}

    lines = [dict(text=r['text'], conf=r['conf'], low=r['conf'] < LOW_CONF) for r in items]
    return {
        'lines': lines,
        'text': '\n'.join(r['text'] for r in lines),
        'low_count': sum(1 for r in lines if r['low']),
        'truncated': truncated,
        'total_lines': len(ordered),
        'engine': 'RapidOCR',
        'note': '仅逐行转录，未修改字词；请对照原图核对后再分流。',
    }


if __name__ == '__main__':
    print(json.dumps(analyze(), ensure_ascii=False))
