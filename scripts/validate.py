from pathlib import Path
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
class H(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.titles=0;self.descriptions=0;self.h1=0;self.cookie_settings=False;self.external_youtube=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if "data-be-settings" in a:self.cookie_settings=True
  if tag=="iframe" and a.get("src"):
   host=urlsplit(a["src"]).hostname or ""
   if any(host==d or host.endswith("."+d) for d in ("youtube.com","youtube-nocookie.com")):
    self.external_youtube=True
  if tag=="title":self.titles+=1
  if tag=="h1":self.h1+=1
  if tag=="meta" and a.get("name")=="description":self.descriptions+=1
  for key in ("src","href"):
   v=a.get(key,"");u=urlsplit(v)
   if v and not u.scheme and not v.startswith(('#','//')):
    self.refs.append(u.path)
for html in root.rglob('*.html'):
 # Search Console verification files contain a token instead of an HTML document.
 if html.parent == root and re.fullmatch(r'google[0-9a-f]+\.html', html.name):
  assert html.read_bytes() == f'google-site-verification: {html.name}'.encode('ascii'), html
  continue
 parser=H();parser.feed(html.read_text(encoding='utf-8'))
 assert parser.titles==1 and parser.h1==1 and parser.descriptions==1,html
 assert not parser.external_youtube, f"{html.name}: il lettore YouTube deve attendere il consenso"
 if html.relative_to(root).as_posix() in ("index.html","privacy.html","parma/index.html","parma/programmi.html","parma/cliente-privilegiato.html"):
  assert parser.cookie_settings and any(ref.endswith("assets/consent.js") for ref in parser.refs), f"{html.name}: preferenze cookie mancanti"
 for ref in parser.refs:
  if not ref:continue
  target=(root/ref.lstrip('/')) if ref.startswith('/') else (html.parent/ref)
  assert target.exists(),f"{html.name} riferimento mancante: {ref}"
ET.parse(root/'sitemap.xml')
for f in ('index.html','parma/index.html','parma/programmi.html','parma/cliente-privilegiato.html'):
 assert (root/f).exists(),f
print('Sito verificato: homepage generale + 3 pagine Parma, asset e sitemap.')
