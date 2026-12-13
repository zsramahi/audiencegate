import subprocess, pathlib
here = pathlib.Path(__file__).parent
chrome = 'google-chrome'
shield = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="{s}" height="{s}"><path fill="#1868DB" d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.600-1.700 8-6 8-11V5l-8-3Z"/><circle cx="12" cy="10" r="2.600" fill="#fff"/><path fill="#fff" d="M7.500 16.200c.9-1.900 2.600-2.900 4.500-2.900s3.600 1 4.500 2.900c-1.200 1.300-2.700 2.300-4.500 2.900-1.800-.6-3.300-1.600-4.500-2.900Z"/></svg>'
base = 'html,body{margin:0;background:#fff;color:#172B4D;font-family:Inter,"Liberation Sans","DejaVu Sans",Arial,sans-serif}'

def shot(name, width, height, body, style=''):
    page = here / f'{name}.html'
    page.write_text(f'<!doctype html><meta charset="utf-8"><style>{base}{style}</style>{body}')
    subprocess.run([chrome, '--headless=new', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', f'--window-size={width},{height}', f'--screenshot={here / (name + ".png")}', page.as_uri()], check=True, capture_output=True, timeout=120)
    page.unlink()

def highlight(name, title, text, image, scale):
    style = '.frame{width:1840px;height:900px;display:flex;align-items:center;box-sizing:border-box;padding:0 96px;gap:80px}.copy{flex:1}.brand{display:flex;align-items:center;gap:12px;font-size:26px;font-weight:600;color:#44546F;margin-bottom:36px}h1{font-size:64px;line-height:72px;margin:0 0 28px;font-weight:650;letter-spacing:-1px}p{font-size:30px;line-height:44px;margin:0;color:#44546F}.capture{flex:none;border:1px solid #DCDFE4;border-radius:12px;overflow:hidden;padding:20px;background:#fff}.capture img{display:block;height:%dpx}' % scale
    body = f'<div class="frame"><div class="copy"><div class="brand">{shield.format(s=40)}AudienceGate</div><h1>{title}</h1><p>{text}</p></div><div class="capture"><img src="raw/{image}"></div></div>'
    shot(name, 1840, 900, body, style)

highlight('highlight1', 'Know the audience before you send', 'Every recipient is listed with the reason they are included. A different email domain needs explicit confirmation.', 'confirm.png', 780)
highlight('highlight2', 'Stop leaks, not replies', 'Fixed rules block credentials and the names of other customers. No language model reads the draft.', 'block.png', 720)
highlight('highlight3', 'A receipt for every post', 'Panel, Rovo and MCP posts each record who could see the reply. The reply text is never stored.', 'receipts.png', 560)
shot('banner', 1120, 548, f'<div class="b">{shield.format(s=150)}<div><h1>AudienceGate</h1><p>See who will read a support reply before you send it</p></div></div>', '.b{width:1120px;height:548px;display:flex;align-items:center;justify-content:center;gap:44px;background:#E9F2FE}h1{font-size:76px;margin:0 0 14px;font-weight:650;letter-spacing:-1.500px}p{font-size:28px;margin:0;color:#44546F;max-width:470px;line-height:38px}')
shot('logo', 144, 144, f'<div class="l">{shield.format(s=112)}</div>', '.l{width:144px;height:144px;display:flex;align-items:center;justify-content:center}')
