"""Capture a public baseline once. Never use an already enhanced site as input."""
from pathlib import Path
import re, concurrent.futures, subprocess, urllib.parse
root=Path('baseline')
base='https://jonghoon.blog'
def get(path):
 assert path.startswith('/') and '..' not in path and '?' not in path
 out=root/(path[1:]+('index.html' if path.endswith('/') else ''))
 out.parent.mkdir(parents=True,exist_ok=True)
 if not out.exists():
  tmp=out.with_suffix(out.suffix+'.part')
  result=subprocess.check_output(['curl','-sSL','--retry','2','-w','%{http_code}','--max-time','30',base+path,'-o',str(tmp)]).decode()
  if result!='200' and not (result=='404' and path=='/404.html'):raise ValueError((path,result))
  tmp.rename(out)
 if out.suffix not in ['.html','.xml','.css','.js','.svg','.txt']:return set()
 text=out.read_text()
 assert 'garden-enhancements' not in text
 paths=set(re.findall(r"""(?:src|href|poster)=["'](/(?!/)[^"'?# ]+)""",text))
 paths.update(re.findall(r"""(?:["'(]|https://jonghoon.blog)(/(?:assets|_astro)/[\w./%+-]+)""",text))
 for url in re.findall(r"""(?:url\(|from\s*|import\s*\()["']?(\.{1,2}/[^"') ]+)""",text):paths.add(urllib.parse.urljoin(path,url))
 return {p for p in paths if '$' not in p and not p.startswith('/api/')}
if __name__=='__main__':
 get('/sitemap-0.xml')
 paths=set(re.findall('<loc>https://jonghoon.blog([^<]+)',(root/'sitemap-0.xml').read_text()))|{'/sitemap-index.xml','/robots.txt','/404.html','/rss.xml'}
 seen=set()
 with concurrent.futures.ThreadPoolExecutor(7) as pool:
  while paths:
   print(len(paths),flush=True)
   seen.update(paths)
   paths=set.union(*pool.map(get,paths))-seen
 print(len(seen))
