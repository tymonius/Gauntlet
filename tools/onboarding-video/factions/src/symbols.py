"""Rasterise the approved faction symbols as white masks for the title overlays. usage: symbols.py <repo> <out>   (needs Chrome)"""
import sys, os, base64, pathlib, subprocess, tempfile
repo, out = map(pathlib.Path, sys.argv[1:3]); chrome = os.environ.get('CHROME_PATH', '/usr/bin/google-chrome')
for f in ['military', 'diplomats', 'financiers', 'intelligence', 'mystics', 'inquisition']:
    svg = base64.b64encode((repo/'images/faction-symbols'/f'{f}.svg').read_bytes()).decode()
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d)/'s.html'; p.write_text(f'<body style="margin:0"><div style="width:600px;height:600px;margin:50px;background:#fff;-webkit-mask:url(data:image/svg+xml;base64,{svg}) center/contain no-repeat"></div>')
        subprocess.run([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', f'--user-data-dir={d}/u', '--window-size=700,700', '--default-background-color=00000000', f'--screenshot={(out/f"sym-{f}.png").resolve()}', p.as_uri()], check=True, capture_output=True)
