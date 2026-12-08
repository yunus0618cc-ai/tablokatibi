import sys
for p in sys.argv[1:]:
    s=open(p,encoding='utf-8').read()
    for cp in [0x200b,0x200c,0x200d,0x2060,0xfeff,0xad,0xa0,0x202f,0x2009]:
        s=s.replace(chr(cp),'\\u%04x'%cp)
    open(p,'w',encoding='utf-8').write(s)
