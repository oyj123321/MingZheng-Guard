"""Warm live Guard on loopback with synthetic input only. No stored answers."""
from concurrent.futures import ThreadPoolExecutor
import json
import time
from urllib.request import build_opener, ProxyHandler, Request


def probe(path, role, body):
    request = Request('http://127.0.0.1:5192/api/' + path,
                      data=json.dumps(body).encode(),
                      headers={'Content-Type': 'application/json', 'X-Guard': role})
    start = time.monotonic()
    with build_opener(ProxyHandler({})).open(request, timeout=220) as response:
        data = json.load(response)
    if path == 'rag':
        ok = bool(data.get('items'))
        if ok and 'Reranker' not in data.get('mode', ''):
            raise RuntimeError('检索降级，完整链路未就绪 '+data.get('fallback',''))
        counts=data.get('retrieval',{})
        ok=ok and counts.get('dense_candidates',0)>0 and counts.get('reranked',0)>0
        print('向量候选与重排',counts,flush=True)
    else:
        ok = data['trace'][-1]['status'] == '完成' and any(
            f['source'] == '模型' for f in data['facts'])
    if not ok:
        raise RuntimeError(path + ' 未就绪，请检查 GPU 或医学索引')
    print(path, '已就绪', round(time.monotonic() - start, 2), 's', flush=True)


if __name__ == '__main__':
    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(probe, 'rag', 'assist', dict(query='伊立替康 圣约翰草', generate=False)),
                pool.submit(probe, 'intake', 'synthetic',
                            dict(text='目前使用伊立替康。', model=True, fast=True))]
        for job in jobs:
            job.result()
