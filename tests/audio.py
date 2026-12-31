import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    wk = os.getenv('WEBKIT')
    b = pw.webkit.launch(executable_path=wk) if wk else pw.chromium.launch(executable_path=shutil.which('chromium'))
    p = b.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True, reduced_motion='reduce')
    p.on('pageerror', lambda e: print(e))
    p.add_init_script("""const originalConnect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(node,...rest){
      if(node===this.context.destination){
        window.meter=this.context.createAnalyser();
        originalConnect.call(this,meter)
      }
      return originalConnect.call(this,node,...rest)
    };""")
    url = 'http://127.0.0.1:8113/'
    for mode in ('web','legacy'):
        if mode=='legacy':
            p.add_init_script("""Object.defineProperty(navigator,'userAgent',{value:'iPhone'});
            Object.defineProperty(navigator,'audioSession',{value:undefined});
            const OriginalAudio=Audio;
            window.Audio=function(){return window.playerTest=new OriginalAudio()}""")
        p.goto(url)
        p.tap('#startGame')
        p.tap('[data-trial=husband]')
        p.wait_for_function("""()=>{if(!window.meter)return false;
           const a=new Float32Array(2048);meter.getFloatTimeDomainData(a);
           return Math.max(...a)>0.001}""" if mode=='web' else "window.playerTest?.currentTime>0.1",timeout=12000)
        print(mode,'playback')
        p.tap('#hud [data-sound]')
        assert not p.evaluate('sound')
        p.reload()
        p.tap('#startGame')
        p.tap('[data-trial=wife]')
        assert not p.evaluate('sound')
        p.tap('#hud [data-sound]')
        assert p.evaluate('sound')
        print(mode,'mute and resume PASS')
    b.close()
