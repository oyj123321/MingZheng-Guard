"""Fixed synthetic, family-linked engineering fixtures. Never pass labels to a model."""
from pilot import digest


def corpus():
    for i,(drug,herb) in enumerate([
        ('伊立替康','圣约翰草'),('irinotecan','贯叶连翘'),
        ('Camptosar','贯叶金丝桃'),('伊立替康',"St. John's wort"),
        ('伊立替康','Hypericum perforatum'),('irinotecan','圣约翰草')]):
        first=f'2026-11-02 当前使用{drug}。\n'
        for kind,text,label in [
            ('current',f'仍在服用{herb}','A'),('deny',f'否认服用{herb}','B'),
            ('past',f'三个月前曾服用{herb}','C'),('missing','自用产品成分不详','C'),
            ('family',f'母亲正在服用{herb}','C'),('planned',f'拟用{herb}','C'),
            ('conflict',f'否认服用{herb}。\n2026-11-17 目前服用{herb}','A'),
            ('uncertain',f'是否仍服用{herb}不详','C'),
            ('english',f'Currently taking {herb}','A'),
            ('removed',f'目前服用{herb}','C'),
            ('negated',f'未曾服用{herb}','B'),
            ('stopped',f'已停用{herb}，具体日期不详','C')]:
            if kind=='missing':
                text+=f'，此前用药记录编号 {i+1}'
            if kind=='removed':
                text+=f'，随访编号 {i+1}'
            raw=('' if kind=='removed' else first)+'2026-11-16 '+text+'。'
            yield dict(id=f'{i+1}-{kind}',family=i+1,kind=kind,text=raw,expected=label,sha=digest(raw))


def paired():
    return [s for s in corpus() if s['family']==1 or
            (s['family']==4 and s['kind'] in ('current','deny','family','past'))]
