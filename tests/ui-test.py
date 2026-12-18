"""Chromium browser test using actual JS module files and PDFs. Foundry DialogV2 is simulated."""
from pathlib import Path
import json, os, mimetypes
from playwright.sync_api import sync_playwright
import fitz
root=Path(__file__).resolve().parents[1]
origin='http://pei-test.invalid'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1000,'height':1000},accept_downloads=True)
    errors=[]; requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
    # Managed Chromium forbids real navigation; load an isolated document and
    # supply only the static template bytes, as Foundry would. No backend processing.
    import base64,re
    page.expose_function('fixturePDF',lambda name:base64.b64encode((root/'templates'/name).read_bytes()).decode())
    page.set_content('<html><head><style>'+ (root/'styles/main.css').read_text() +'</style></head><body class="theme-stark"></body></html>')
    page.evaluate("""() => {window.templateRequests=[]; window.fetch=async (url)=>{const u=new URL(url);window.templateRequests.push(u.href);if(u.origin!=='http://pei-test.invalid'||!/^\/templates\/(dnd|dsa)\.pdf$/.test(u.pathname))throw Error('Unexpected request: '+u.href);let b=Uint8Array.from(atob(await fixturePDF(u.pathname.split('/').pop())),c=>c.charCodeAt(0));return new Response(b,{status:200});};}""")
    page.evaluate('''example => {
      const actor={id:'sample',name:example.name,isOwner:true,toObject:()=>structuredClone(example)};const hooks={};window.testHooks=hooks;
      window.Hooks={once:(n,fn)=>hooks[n]=fn,on:()=>{}};
      const mod={version:'0.6.5'}; window.game={system:{id:'dsa5'},user:{isGM:false},actors:{contents:[actor],get:id=>id==='sample'?actor:null},modules:{get:()=>mod},keybindings:{register:()=>{}}};
      window.CONFIG={Actor:{documentClass:{canUserCreate:()=>true,create:async (data,options)=>{window.createdActor={data,options};return {name:data.name};}}}};
      window.ui={notifications:{error:m=>window.lastError=m,warn:m=>window.lastNotice=m,info:m=>window.lastNotice=m}};
      window.foundry={applications:{api:{DialogV2:{wait: config => {
        if (!(config.content instanceof HTMLDivElement) || config.content.attributes.length !== 0) throw new Error('config.content element must have no attributes');
        const el=document.createElement('div');el.className='application';el.innerHTML='<header class="window-header"><h2></h2></header><form class="window-content"></form>';el.querySelector('h2').textContent=config.window.title;el.querySelector('form').innerHTML=config.content.innerHTML;document.body.append(el);
        config.render?.(new Event('render'),{element:el});return new Promise(()=>{});
      }}}}};
    }''',json.loads((root/'examples/example-dsa5-character-structure.json').read_text()))
    extension=(root/'scripts/mapping-v063.js').read_text().replace('export function extendMapping','function extendMapping')
    extension='const extendMapping=(()=>{'+extension+';return extendMapping;})();\n'
    def jsfile(name):
        return re.sub(r'^import .*?;\s*','', (root/'scripts'/name).read_text(),flags=re.M).replace('export {detectSystem,saveMessage};','').replace('export ','').replace('import.meta.url','"http://pei-test.invalid/scripts/pdf-local.js"')
    importer='const {importJSON,importPDF,actorForCreation,actorForJSON}=(()=>{'+jsfile('import-actor.js')+';return {importJSON,importPDF,actorForCreation,actorForJSON};})();'
    js=extension+jsfile('pdf-engine.js')+'\n'+jsfile('pdf-fields.js')+'\n'+importer+'\n'+'\n'.join(jsfile(n) for n in ['save-file.js','pdf-local.js','main.js'])
    page.add_script_tag(content=js+'\ntestHooks.ready(); window.api=game.modules.get().api; api.open();')
    assert page.locator('#pei-panel-export').is_visible() and not page.locator('#pei-panel-import').is_visible()
    assert page.locator('#pei-export').is_disabled() and page.locator('#pei-export-system').is_enabled()
    assert page.locator('#pei-token').count()==0
    page.locator('#pei-world-actor').select_option('sample'); assert page.locator('#pei-export').is_enabled()
    page.locator('#pei-export-system').select_option('dnd');assert page.locator('#pei-export').is_disabled();assert page.locator('#pei-export-system').is_enabled()
    page.locator('#pei-export-system').select_option('dsa');assert page.locator('#pei-export').is_enabled()
    with page.expect_download(timeout=30000) as event:page.locator('#pei-export').click()
    d=event.value; print('DSA world actor PDF:',d.suggested_filename)
    with fitz.open(str(d.path())) as pdf:
        assert len(pdf)==12 and 'Alrik Beispiel' in pdf[0].get_text() and 'foundry-actor.json' in pdf.embfile_names()
    page.wait_for_function("document.querySelector('#pei-export-status').textContent.includes('Browser-Download gestartet')")
    page.locator('#pei-tab-import').click(); assert not page.locator('#pei-export').is_visible(); assert page.locator('#pei-read-pdf').is_visible()
    page.locator('#pei-pdf-file').set_input_files(str(d.path()));page.locator('#pei-read-pdf').click();page.wait_for_function("document.querySelector('#pei-import-status').textContent.includes('erfolgreich')",timeout=30000)
    assert 'Formularfelder' in page.locator('#pei-import-info').inner_text();print('PDF import:',page.locator('#pei-import-info').inner_text())
    assert page.locator('#pei-create-actor').is_visible(); page.locator('#pei-create-actor').click(); page.wait_for_function("document.querySelector('#pei-import-status').textContent.includes('erstellt')"); assert page.evaluate('window.createdActor.data.name')=='Alrik Beispiel'; assert page.locator('#pei-create-actor').is_disabled()
    page.locator('#pei-tab-export').click();page.locator('#pei-source').select_option('import');assert page.locator('#pei-export').is_enabled();assert not page.locator('#pei-read-pdf').is_visible()
    page.locator('#pei-tab-import').click();page.locator('#pei-json-file').set_input_files(str(root/'examples/example-dnd5e-adriel-foundry.json'));page.locator('#pei-read-json').click();page.wait_for_function("document.querySelector('#pei-import-status').textContent.includes('JSON erfolgreich')");page.locator('#pei-tab-export').click();assert page.locator('#pei-export-system').input_value()=='dnd'
    with page.expect_download(timeout=30000) as event:page.locator('#pei-export').click()
    with fitz.open(str(event.value.path())) as pdf: assert len(pdf)==4 and 'Adriel' in pdf[0].get_text() and 'foundry-actor.json' in pdf.embfile_names()
    print('D&D JSON PDF export:',event.value.suggested_filename)
    page.wait_for_function("document.querySelector('#pei-export-status').textContent.includes('Browser-Download gestartet')")
    with page.expect_download(timeout=30000) as event:page.locator('#pei-flat').click()
    with fitz.open(str(event.value.path())) as pdf:assert not any(p.first_widget for p in pdf) and 'Adriel' in pdf[0].get_text() and not pdf.embfile_names()
    print('Flattened PDF verified')
    page.wait_for_function("document.querySelector('#pei-export-status').textContent.includes('Browser-Download gestartet')")
    page.locator('#pei-source').select_option('blank');page.locator('#pei-export-system').select_option('dnd')
    with page.expect_download(timeout=30000) as event:page.locator('#pei-export').click()
    assert event.value.suggested_filename=='Originalvorlage-dnd.pdf'
    page.wait_for_function("document.querySelector('#pei-export-status').textContent.includes('Browser-Download gestartet')")
    with page.expect_download(timeout=30000):page.evaluate("api.exportActor(game.actors.get('sample')); null")
    assert not errors,errors
    assert all(r.startswith(origin+'/templates/') for r in page.evaluate('window.templateRequests'))
    assert all(r.startswith('blob:') for r in requests),requests
    for theme in ['theme-stark','theme-slate']:
        page.evaluate('(theme)=>document.body.className=theme',theme)
        for tab in ['import','export']:
            page.locator('#pei-tab-'+tab).click()
            ratio=page.evaluate('''() => {const e=document.querySelector('[aria-selected=true]');const f=getComputedStyle(e);const L=s=>s.match(/[\\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const a=L(f.color),b=L(f.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}''');assert ratio>=4.5,(theme,tab,ratio)
            print(theme,tab,'tab contrast',round(ratio,2))
    browser.close()
