import concurrent.futures,json,re,urllib.request,urllib.parse
from pathlib import Path
out=Path('ventedecamera/frontend/public/images/reference')
files={
 'controller.png':'Xbox-360-Controller-Black.png',
 'headset.png':'Headset Sem Fio Avell Fusion.png',
 'vr.png':'Oculus-Rift-CV1-Headset-Front with transparent background.png',
 'mouse.jpg':'Logitech-g502 (13971828117).jpg',
 'keyboard.jpg':'Corsair K60.jpg',
 'gpu.png':'Colorful iGame GeForce RTX 3060 Ultra W OC 12G-V-00.02.09.542.png',
 'playstation.png':'PlayStation 5 and DualSense with transparent background.png',
}
def download(entry):
 filename,title=entry
 query=urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+title,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':960})
 headers={'User-Agent':'PlayerOneDesign/1.0 (reference implementation)'}
 data=json.load(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+query,headers=headers),timeout=30))
 page=next(iter(data['query']['pages'].values()));info=page['imageinfo'][0];meta=info['extmetadata']
 url=info.get('thumburl',info['url']).split('?')[0]
 content=urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=60).read()
 (out/filename).write_bytes(content)
 return {'file':filename,'source':info['descriptionurl'],'download':url,'license':meta.get('LicenseShortName',{}).get('value'),'licenseUrl':meta.get('LicenseUrl',{}).get('value'),'author':re.sub('<[^>]+>','',meta.get('Artist',{}).get('value',''))}
results=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 futures={pool.submit(download,item):item for item in files.items()}
 for future,item in futures.items():
  try:
   result=future.result();results.append(result);print(item[0],result['license'])
  except Exception as exc:print(item[0],type(exc).__name__,str(exc)[:100])
(out/'sources.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
(out/'CREDITS.md').write_text('# Photographies de produits et illustrations\n\nImages réelles Wikimedia Commons ; sources et auteurs ci-dessous. Images hébergées localement, aucune modification des fichiers ; redimensionnement et effets CSS dans la mise en page. Usage illustratif, aucune affiliation aux marques.\n\n'+'\n\n'.join(f"- **{x['file']}** — {x['author']} — [{x['license']}]({x['licenseUrl'] or x['source']}) — [Source]({x['source']})" for x in results),encoding='utf-8')
