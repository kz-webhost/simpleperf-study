#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Check actual handbook integrity without external dependencies."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from collections import Counter
import json, re, struct
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(convert_charrefs=True); self.path=path; self.ids=[]; self.links=[]; self.h1=0;self.current=0;self.codes=[];self.capture=False;self.chunks=[];self.lang=None
        self.feed(path.read_text())
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='h1':self.h1+=1
        if tag=='html':self.lang=a.get('lang')
        if tag=='meta' and a.get('name')=='robots':self.robots=a.get('content','')
        if tag=='a' and a.get('aria-current')=='page':self.current+=1
        if tag in ['a','link','script']:
            dest=a.get('href') or a.get('src')
            if dest:self.links.append(dest)
        if tag=='pre':self.capture=True;self.chunks=[]
    def handle_data(self,data):
        if self.capture:self.chunks.append(data)
    def handle_endtag(self,tag):
        if tag=='pre':self.capture=False;self.codes.append(''.join(self.chunks).strip())
pages={p.name:Page(p) for p in ROOT.glob('*.html')}; errors=[];local_links=0
for name,p in pages.items():
    if p.h1!=1:errors.append(f'{name}: expected one h1, got {p.h1}')
    if p.current!=1:errors.append(f'{name}: expected one active chapter')
    if p.lang!='ko':errors.append(f'{name}: expected Korean language tag')
    if not {'noindex','nofollow'} <= set(getattr(p,'robots','').split(',')):errors.append(f'{name}: expected noindex,nofollow')
    for id,n in Counter(p.ids).items():
        if n>1:errors.append(f'{name}: duplicate id {id}')
    for href in p.links:
        u=urlsplit(href)
        if u.scheme or u.netloc:continue
        local_links+=1
        dest=p.path.parent/unquote(u.path) if u.path else p.path
        if not dest.is_file():errors.append(f'{name}: missing {href}')
        if u.fragment and dest.suffix=='.html' and dest.name in pages and u.fragment not in pages[dest.name].ids:errors.append(f'{name}: missing anchor {href}')
# Downloads must match a rendered code block; HTML highlighting cannot change the script.
codes=[s for p in pages.values() for s in p.codes]
for file in (ROOT/'examples').iterdir():
    if file.read_text().strip() not in codes:errors.append(f'{file.name}: downloadable example differs from rendered source')
index_text=(ROOT/'assets/search-index.js').read_text()
index=json.loads(index_text.removeprefix('window.SIMPLEPERF_SEARCH_INDEX = ').rstrip(';\n'))
if len(index)!=len(pages) or {e['url'] for e in index}!=set(pages):errors.append('Search index does not match the pages')
for item in index:
    if not item['text'] or len(item['text'])<100:errors.append('Empty searchable page')
# Compare raw bytes, independently captured official tool output and report arithmetic.
try:
    data=json.loads((ROOT/'assets/data/aosp-sample.json').read_text())
    selected=data['selected']; raw=bytes.fromhex(selected['hex'])
    assert len(raw)==selected['size']==152
    assert struct.unpack_from('<IHH',raw)==(9,2,152)
    ip,pid,tid,time,event_id,cpu,res,period=struct.unpack_from('<QIIQQIIQ',raw,8)
    assert (ip,pid,tid,time,event_id,cpu,period)==tuple(selected[k] for k in ['ip','pid','tid','time','event_id','cpu','period'])
    assert selected['callchain']==list(struct.unpack_from('<9Q',raw,64))
    output=(ROOT/'assets/data/aosp-raw-sample.txt').read_text()
    for snippet in [f'ip {hex(ip)}',f'pid {pid}, tid {tid}',f'time {time}',f'id {event_id}',f'cpu {cpu}, res 0',f'period {period}','callchain nr=9','user regs: abi=0','user stack: size 0 dyn_size 0']:
        assert snippet in output, snippet
    assert re.findall(r'^    (0x[0-9a-f]+)$',output,re.M)==[hex(v) for v in selected['callchain']]
    symbolized=(ROOT/'assets/data/aosp-symbolized-sample.txt').read_text()
    assert f'time: {time}' in symbolized and f'event_count: {period}' in symbolized
    assert 'vaddr_in_file: 2004c' in symbolized and 'symbol: [linker]soinfo::gnu_lookup' in symbolized
    assert ip-data['mapping']['start']+data['mapping']['pgoff']==0x2004c
    assert len(data['samples'])==21 and sum(x['period'] for x in data['samples'])==3300345
    group=[x for x in data['samples'] if 0x1ff68<=x['ip']-data['mapping']['start']<0x20224]
    assert len(group)==4 and sum(x['period'] for x in group)==1030683
    assert f"{sum(x['period'] for x in group)/data['total_period']*100:.2f}"=='31.23'
    report=(ROOT/'assets/data/aosp-report.txt').read_text()
    assert 'Samples: 21' in report and 'Event count: 3300345' in report
    assert re.search(r'^31\.23%.*gnu_lookup',report,re.M)
    assert output.strip() in codes and report.splitlines()[8] in pages['samples.html'].path.read_text()
except (AssertionError,KeyError,ValueError,OSError) as e:
    errors.append(f'AOSP actual-data evidence inconsistent: {e}')
if errors:
    raise SystemExit('\n'.join(errors))
print(f'PASS: {len(pages)} pages, {local_links} local links, unique IDs, section anchors, {len(list((ROOT/"examples").iterdir()))} example downloads, actual AOSP sample bytes/output/weighted report, complete search index.')
