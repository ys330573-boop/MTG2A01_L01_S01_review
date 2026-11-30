"""Check asset contracts and exercise the actual preview in Chromium."""
from pathlib import Path
import functools, http.server, json, threading
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent
manifest=json.loads((ROOT/'manifest.json').read_text())
assert len(manifest['assets'])==23
for a in manifest['assets']:
    im=Image.open(ROOT/'assets'/a['file'])
    assert im.size==(a['width'],a['height']),a['file']
    assert im.mode=='RGBA',a['file']
    assert im.getchannel('A').getextrema()[0]==0,a['file']
    assert im.width==a['cellWidth']*a['frames']
for c in ['dino','alien','dragon']:
    still=Image.open(ROOT/'assets'/f'l4_pod_{c}.png')
    sheet=Image.open(ROOT/'assets'/f'sp_pod_blink_{c}.png')
    assert ImageChops.difference(still,sheet.crop((0,0,320,480))).getbbox() is None

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
errors=[];screens=ROOT/'screenshots';screens.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(viewport={'width':1440,'height':1100},device_scale_factor=1)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    page.goto(url)
    page.wait_for_function('!!window.mothership',timeout=60000)
    assert page.locator('.asset').count()==23
    for t,name in [(1.9,'01-arrival'),(2.5,'02-beam'),(4,'03-wide'),(5.5,'04-landings'),(7.6,'05-ready')]:
        page.evaluate('(t)=>window.mothership.seek(t)',t)
        page.wait_for_timeout(50)
        page.locator('#viewport').screenshot(path=str(screens/(name+'.png')))
    assert page.locator('#countdown').inner_text()=='GO!'
    page.locator('#replay').click()
    page.wait_for_timeout(350)
    assert 0<page.evaluate('window.mothership.timeline.time()')<1
    page.locator('#pause').click()
    assert page.evaluate('window.mothership.timeline.paused()')
    page.locator('#reduced').check()
    page.wait_for_timeout(400)
    assert page.evaluate('window.mothership.reduced && window.mothership.timeline.paused()')
    assert page.locator('#countdown').inner_text()=='GO!'
    assert page.locator('#scrub').is_disabled()
    page.set_viewport_size({'width':390,'height':844})
    page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.screenshot(path=str(screens/'06-mobile.png'))
    # Starting with the OS preference must bypass camera motion immediately.
    reduced=browser.new_page(viewport={'width':1333,'height':950},reduced_motion='reduce')
    reduced.goto(url);reduced.wait_for_function('!!window.mothership',timeout=60000)
    assert reduced.evaluate('window.mothership.timeline.paused() && window.mothership.timeline.time() >= 8.19')
    local=browser.new_page(reduced_motion='reduce')
    local.goto((ROOT/'index.html').as_uri())
    local.wait_for_function('!!window.mothership',timeout=60000)
    assert local.locator('.asset').count()==23
    page.set_viewport_size({'width':1440,'height':1100})
    page.wait_for_timeout(100)
    page.screenshot(path=str(ROOT/'asset-collection.png'),full_page=True)
    browser.close()
server.shutdown()
assert not errors,errors
result={'assetChecks':'passed','browserChecks':'passed','consoleErrors':errors,
 'assetCount':23,'webpBytes':manifest['webpTotalBytes'],'webpBudgetPassed':manifest['webpBudgetPassed'],
 'devicePerformance':'Desktop Chromium only; 2 GB Android 60 fps not measured.'}
(ROOT/'verification.json').write_text(json.dumps(result,indent=2))
print(json.dumps(result))
