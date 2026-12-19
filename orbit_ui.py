"""Shared screen shell, inlined so meeting exports also work offline."""
from pathlib import Path

ROOT = Path(__file__).parent
PAGES = {
    'visit': ('/', '复诊工作台'),
    'demo': ('/demo', '固定病例演示'),
    'bench': ('/bench', '评测报告'),
    'lab': ('/lab', '模型实验室'),
}


def themed(html, page):
    css = (ROOT / 'orbit-ui.css').read_text('utf8')
    start, rest = html.split('<header>', 1)
    _, end = rest.split('</header>', 1)
    nav = []
    for key, (href, label) in PAGES.items():
        active = ' aria-current="page"' if page == key else ''
        extra = ' id="lab" hidden' if page == 'demo' and key == 'lab' else ''
        if page == key:
            href = '#workspace'
        nav.append(f'<a href="{href}"{active}{extra}>{label}</a>')
    controls = {
        'visit': '<button id="openKB">医学知识库</button>',
        'demo': '<b class="badge" id="mode"></b>',
    }.get(page, '')
    home = '#orbit' if page == 'visit' else '/'
    header = f"""
<header class="orbit-nav" id="workspace">
<a class="orbit-brand" href="{home}" title="返回 Orbit III">
<svg width="26" height="28" viewBox="0 0 28 28" fill="none" stroke="#acbfff" stroke-width="2.5">
<path d="M14 2 26 8v12l-12 6L2 20V8zM2 8l12 6 12-6M14 14v12M8 5l12 6v6"/></svg>
Guard <span>证</span></a>
<span class="version">ORBIT III　/　v0.11.0</span>
<div class="routes">{''.join(nav)}</div>{controls}</header>"""
    offline = """<script>
if(location.protocol==='file:'){
  const bar=document.getElementById('workspace')
  bar.classList.add('offline')
  bar.querySelector('.orbit-brand').href=document.getElementById('orbit')?'#orbit':'#workspace'
}
</script>"""
    return (start.replace('</style>', '</style><style media="screen">'+css+'</style>', 1)
            + header + offline + end.replace('<main>', f'<main class="view-{page}">', 1))
