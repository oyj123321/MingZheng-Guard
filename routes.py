from flask import request, abort, jsonify
from pilot import SAMPLES, TASKS, FACT, LABEL, program, decide, digest
from live import infer

IMAGE_ENDPOINTS = {'/api/ocr', '/api/tongue'}
JSON_MAX_BYTES = 24_576


def register(app):
    app.config['MAX_CONTENT_LENGTH'] = 3_200_000

    @app.before_request
    def limit_non_image_payload():
        if request.path in IMAGE_ENDPOINTS:
            return
        cl = request.content_length
        if cl is not None and cl > JSON_MAX_BYTES:
            abort(413)
        if request.method in ('POST', 'PUT', 'PATCH') and len(request.get_data(cache=True)) > JSON_MAX_BYTES:
            abort(413)

    from intake import register_intake
    register_intake(app)

    @app.post('/api/live')
    def live():
        data = request.get_json(silent=True)
        if (request.headers.get('X-Guard')!='pilot' or not isinstance(data,dict)
                or set(data)!={'case'} or not isinstance(data['case'],str)
                or data['case'] not in SAMPLES):
            abort(400)
        try:
            result = infer(data['case'])
        except Exception:
            app.logger.exception('inference unavailable')
            return jsonify(error='模型忙或不可用，保留程序结果，请人工核查'),503
        return jsonify(**result,labels=LABEL,states=FACT)

    @app.get('/api/scenario')
    def scenario():
        key = request.args.get('case')
        omit = request.args.get('omit','none')
        if key not in SAMPLES or omit not in ('none','drug','herb'):
            abort(400)
        group,*notes = SAMPLES[key]
        facts = list(program(key))
        if omit!='none':
            facts[int(omit=='herb')] = 'C'
        outcome = decide(''.join(facts)) if omit=='none' else 'C'
        return jsonify(group=group, notes=notes, hashes=list(map(digest,notes)),
                       names=TASKS[group][:2],facts=[FACT[x] for x in facts],
                       outcome=outcome,label=LABEL[outcome])
