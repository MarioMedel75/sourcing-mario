"""Filtra teselas vectoriales (formato MVT de OpenMapTiles).

Conserva solo las capas y los atributos que pinta el mapa de la web,
para que cada zona pese lo menos posible. Lo usa build_map_data.py.
"""
import gzip
def varint(b,i):
    r=0;s=0
    while True:
        c=b[i];i+=1;r|=(c&0x7f)<<s;s+=7
        if c<0x80:return r,i
def enc_varint(n):
    out=bytearray()
    while True:
        c=n&0x7f;n>>=7
        if n: out.append(c|0x80)
        else: out.append(c);return bytes(out)
def fields(b):
    i=0
    while i<len(b):
        k,i=varint(b,i);f=k>>3;w=k&7
        if w==0: v,i=varint(b,i)
        elif w==2:
            l,i=varint(b,i);v=b[i:i+l];i+=l
        elif w==5: v=b[i:i+4];i+=4
        elif w==1: v=b[i:i+8];i+=8
        else: raise ValueError(w)
        yield f,w,v
def ld(f,v): return enc_varint((f<<3)|2)+enc_varint(len(v))+v
def vi(f,v): return enc_varint((f<<3)|0)+enc_varint(v)
def unpack(b):
    out=[];i=0
    while i<len(b):
        v,i=varint(b,i);out.append(v)
    return out

KEEP_LAYERS = {
 'water':{'class'},
 'waterway':{'class'},
 'landcover':{'class'},
 'landuse':{'class'},
 'park':{'class'},
 'boundary':{'admin_level','maritime','disputed'},
 'transportation':{'class','brunnel'},
 'transportation_name':{'class','name:es','name:en','name_en','name:latin','ref'},
 'building':{'render_height','render_min_height','hide_3d'},
 'place':{'class','rank','capital','name:es','name:en','name_en','name:latin'},
 'water_name':{'class','name:es','name:en','name_en'},
}
def filt_layer(lb, keepkeys, minz_filter=None):
    name=None;feats=[];keys=[];vals=[];extent=None;version=None
    for f,w,v in fields(lb):
        if f==1:name=v.decode()
        elif f==2:feats.append(v)
        elif f==3:keys.append(v.decode())
        elif f==4:vals.append(v)
        elif f==5:extent=v
        elif f==15:version=v
    newkeys=[];kmap={};newvals=[];vmap={}
    outfeats=[]
    for fb in feats:
        parts=[];tags=None
        for f,w,v in fields(fb):
            if f==2: tags=unpack(v) if w==2 else [v]
            elif f==1: parts.append(vi(1,v))
            elif f==3: parts.append(vi(3,v))
            elif f==4: parts.append(ld(4,v))
        nt=[]
        props={}
        if tags:
            for j in range(0,len(tags),2):
                k=keys[tags[j]];
                props[k]=vals[tags[j+1]]
                if k in keepkeys:
                    if k not in kmap: kmap[k]=len(newkeys);newkeys.append(k)
                    vb=vals[tags[j+1]]
                    if vb not in vmap: vmap[vb]=len(newvals);newvals.append(vb)
                    nt+= [kmap[k],vmap[vb]]
        if minz_filter and not minz_filter(props): continue
        packed=b''.join(enc_varint(x) for x in nt)
        outfeats.append(b''.join(parts[:1])+ (ld(2,packed) if nt else b'') + b''.join(parts[1:]))
    if not outfeats: return None
    out=ld(1,name.encode())
    for fb in outfeats: out+=ld(2,fb)
    for k in newkeys: out+=ld(3,k.encode())
    for v in newvals: out+=ld(4,v)
    if extent is not None: out+=vi(5,extent)
    out+=vi(15,version if version is not None else 2)
    return out

def strval(vb):
    for f,w,v in fields(vb):
        if f==1: return v.decode()
    return None
def intval(vb):
    for f,w,v in fields(vb):
        if f in (4,5): return v
        if f==6: return v
    return None

def filter_tile(b, z):
    if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
    out=b''
    for f,w,v in fields(b):
        if f!=3: continue
        name=None
        for f2,w2,v2 in fields(v):
            if f2==1: name=v2.decode();break
        if name not in KEEP_LAYERS: continue
        mf=None
        if name=='place':
            if z<=6:
                def mf(p):
                    c=strval(p['class']) if 'class' in p else None
                    if c=='country': return True
                    if c=='city':
                        r=intval(p['rank']) if 'rank' in p else 99
                        return r is not None and r<=6
                    return False
            elif z<=11:
                def mf(p):
                    c=strval(p['class']) if 'class' in p else None
                    return c in ('city','town','country')
            else:
                def mf(p):
                    c=strval(p['class']) if 'class' in p else None
                    return c in ('city','town','suburb','quarter','neighbourhood','village')
        if name=='transportation':
            keep = ({'motorway','trunk','primary'} if z<=8 else
                    {'motorway','trunk','primary','secondary','rail'} if z<=10 else
                    {'motorway','trunk','primary','secondary','tertiary','rail'} if z<=12 else
                    {'motorway','trunk','primary','secondary','tertiary','rail','minor'} if z<=13 else
                    {'motorway','trunk','primary','secondary','tertiary','rail','minor','service'})
            def mf(p, keep=keep):
                c=strval(p['class']) if 'class' in p else None
                return c in keep
        if name in ('park','landcover'): continue
        if name=='building' and z<13: continue
        if name=='transportation_name':
            if z<12: continue
            def mf(p):
                c=strval(p['class']) if 'class' in p else None
                return c in ('motorway','trunk','primary','secondary','tertiary')
        if name=='water_name' and z<8: continue
        nl=filt_layer(v, KEEP_LAYERS[name], mf)
        if nl: out+=ld(3,nl)
    return out


# ---------- Lectura de geometrías (para la capa de autopistas y ciudades de la vista general) ----------
def _zz(n):
    return (n >> 1) ^ (-(n & 1))


def _value(vb):
    for f, w, v in fields(vb):
        if f == 1:
            return v.decode()
        if f == 6:
            return _zz(v)
        if f in (4, 5, 7):
            return v
    return None


def read_layer(tile_bytes, wanted):
    """Devuelve [(props, tipo, partes)] de la capa `wanted`; partes en coordenadas de tesela."""
    b = tile_bytes
    if b[:2] == b'\x1f\x8b':
        b = gzip.decompress(b)
    out = []
    for f, w, v in fields(b):
        if f != 3:
            continue
        name = None
        feats, keys, vals, ext = [], [], [], 4096
        for f2, w2, v2 in fields(v):
            if f2 == 1:
                name = v2.decode()
            elif f2 == 2:
                feats.append(v2)
            elif f2 == 3:
                keys.append(v2.decode())
            elif f2 == 4:
                vals.append(_value(v2))
            elif f2 == 5:
                ext = v2
        if name != wanted:
            continue
        for fb in feats:
            tags, geom, gtype = [], [], 0
            for f3, w3, v3 in fields(fb):
                if f3 == 2:
                    tags = unpack(v3)
                elif f3 == 3:
                    gtype = v3
                elif f3 == 4:
                    geom = unpack(v3)
            props = {keys[tags[i]]: vals[tags[i + 1]] for i in range(0, len(tags), 2)}
            parts, cur, x, y, i = [], None, 0, 0, 0
            while i < len(geom):
                cmd, cnt = geom[i] & 7, geom[i] >> 3
                i += 1
                if cmd == 7:
                    continue
                for _ in range(cnt):
                    x += _zz(geom[i])
                    y += _zz(geom[i + 1])
                    i += 2
                    if cmd == 1:
                        cur = [(x / ext, y / ext)]
                        parts.append(cur)
                    else:
                        cur.append((x / ext, y / ext))
            out.append((props, gtype, parts))
    return out
