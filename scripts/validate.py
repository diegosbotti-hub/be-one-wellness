from pathlib import Path
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
class H(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.titles=0;self.descriptions=0;self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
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
 for ref in parser.refs:
  if not ref:continue
  target=(root/ref.lstrip('/')) if ref.startswith('/') else (html.parent/ref)
  assert target.exists(),f"{html.name} riferimento mancante: {ref}"
ET.parse(root/'sitemap.xml')
for f in ('index.html','parma/index.html','parma/programmi.html','parma/cliente-privilegiato.html'):
 assert (root/f).exists(),f
print('Sito verificato: homepage generale + 3 pagine Parma, asset e sitemap.')
