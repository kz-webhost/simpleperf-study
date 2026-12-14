#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Decode one pinned AOSP fixture, not a general perf.data reader.
Run from any directory; the downloaded binary is decoded in memory and is not published.
"""
from pathlib import Path
import base64, hashlib, json, struct, urllib.request
REV='fc2494a2abd7ab21774d03deb09c1362bbb0bba8'
URL=f'https://android.googlesource.com/platform/system/extras/+/{REV}/simpleperf/testdata/perf_with_callchain_record.data'
SHA='52c7977133a076c45764fdd977ca0c049c430dfa2a5b5c37d35842bcd17afb85'
TARGET_TIME=485616632496017

def decode(b):
    assert hashlib.sha256(b).hexdigest()==SHA, 'Unexpected fixture content'
    assert b[:8]==b'PERFILE2'
    attrs,attrs_size,data_offset,data_size=struct.unpack_from('<QQQQ',b,24)
    sample_type=struct.unpack_from('<Q',b,attrs+24)[0]
    assert sample_type==0x31e7, 'Decoder only supports this fixture sample_type'
    end=data_offset+data_size; offset=data_offset; samples=[]; selected=None; maps=[]; comms=[]
    while offset<end:
        kind,misc,size=struct.unpack_from('<IHH',b,offset)
        assert size>=8 and offset+size<=end
        if kind==1:
            pid,tid,addr,length,pgoff=struct.unpack_from('<IIQQQ',b,offset+8)
            name=b[offset+40:offset+size].split(b'\0')[0].decode()
            maps.append(dict(pid=pid,tid=tid,start=addr,length=length,pgoff=pgoff,path=name))
        elif kind==3:
            pid,tid=struct.unpack_from('<II',b,offset+8)
            comms.append(dict(pid=pid,tid=tid,name=b[offset+16:offset+size].split(b'\0')[0].decode()))
        elif kind==9:
            ip,pid,tid,time,event_id,cpu,res,period=struct.unpack_from('<QIIQQIIQ',b,offset+8)
            nr=struct.unpack_from('<Q',b,offset+56)[0]
            chain=list(struct.unpack_from('<'+'Q'*nr,b,offset+64))
            abi,stack_size=struct.unpack_from('<QQ',b,offset+64+8*nr)
            # The saved file has unwound callchains, no remaining raw register/stack payload.
            assert abi==0 and stack_size==0 and size==80+8*nr
            s=dict(ip=ip,pid=pid,tid=tid,time=time,event_id=event_id,cpu=cpu,period=period,
                   callchain=chain,regs_abi=abi,stack_size=stack_size,misc=misc,size=size,offset=offset)
            samples.append(s)
            if time==TARGET_TIME:
                selected=dict(s,hex=b[offset:offset+size].hex(' '))
        offset+=size
    assert offset==end and len(samples)==21 and sum(s['period'] for s in samples)==3300345
    assert selected and selected['offset']==5952 and selected['size']==152
    mapping=next(m for m in maps if m['pid']==selected['pid'] and m['start']<=selected['ip']<m['start']+m['length'])
    assert selected['ip']-mapping['start']+mapping['pgoff']==0x2004c
    return dict(source=URL,revision=REV,sha256=SHA,sample_type=sample_type,
                total_samples=len(samples),total_period=sum(s['period'] for s in samples),
                selected=selected,mapping=mapping,comms=comms,samples=samples,
                provenance=dict(device='Google Pixel 2 (walleye)',android='8.1.0',arch='arm64',
                command='/data/local/tmp/simpleperf record -g sleep 1',
                recorder_version='1.36eb3ba51745',reader_version='1.build.12901534'))

def main():
    b=base64.b64decode(urllib.request.urlopen(URL+'?format=TEXT',timeout=30).read())
    data=decode(b)
    out=Path(__file__).resolve().parents[1]/'assets/data/aosp-sample.json'
    out.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print(f'Verified {len(b)} bytes, 21 samples, sum(period)=3300345; wrote {out}')
if __name__=='__main__': main()
