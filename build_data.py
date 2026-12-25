"""Maakt app/laadpunten.json uit de open OCPI-exports (ODbL) van charging.appmire.be.
Gebruik: python3 -I build_data.py <map met BE-00x-locations.json en -tariffs.json> <uitvoerbestand>"""
import json, sys, glob, os, re, collections
src, out = sys.argv[1:3]
load = lambda p: json.load(open(p, encoding='utf-8'))['data']
tar, gen = {}, ''
def restricted(e): return any(v for v in (e.get('restrictions') or {}).values())
for p in sorted(glob.glob(os.path.join(src, 'BE-*-tariffs.json'))):
    for t in load(p):
        if t.get('currency', 'EUR') != 'EUR': continue
        en = tm = fl = None; vary = 0
        els = t.get('elements') or []
        base = [e for e in els if not restricted(e)] or els
        for e in base:
            for c in e.get('price_components', []):
                v = c.get('price') or 0; k = c['type']
                if k == 'ENERGY': en = v if en is None else max(en, v)
                elif k in ('TIME', 'PARKING_TIME') and k == 'TIME': tm = max(tm or 0, v)
                elif k == 'FLAT': fl = max(fl or 0, v)
        vary = int(any(restricted(e) for e in els))
        if en is None and not tm and not fl: continue
        tar[t['id']] = (round(en or 0, 4), round(tm or 0, 3), round(fl or 0, 2), vary)
private = set()
for p in glob.glob(os.path.join(src, '*.ndjson')):
    for line in open(p, encoding='utf-8'):
        r = json.loads(line)
        if r.get('private'): private.add(r['evse_uid'])
def nice(s): return ' '.join(w[:1].upper()+w[1:].lower() if (w.isupper() and len(w) > 3) else w for w in (s or '').split())
post = {}
sites, stats = {}, collections.Counter()
for p in sorted(glob.glob(os.path.join(src, 'BE-*-locations.json'))):
    for l in load(p):
        stats['loc'] += 1
        if l['id'].startswith('road|'): stats['road'] += 1; continue  # vaak bedrijfsparkings, toegang onzeker
        gen = max(gen, l.get('last_updated', ''))
        la, lo = float(l['coordinates']['latitude']), float(l['coordinates']['longitude'])
        pc = re.sub(r'\D', '', l.get('postal_code') or '')[:4]
        n = int(pc) if len(pc) == 4 else 0
        vl = 1000 <= n < 1300 or 1500 <= n < 4000 or 8000 <= n < 10000
        if not (vl or (not n and la > 50.75 and 2.5 < lo < 5.95)): stats['buiten'] += 1; continue
        name = l.get('name') or ''
        op, _, rest = name.partition(' · ')
        if not rest: op = 'EnergyVision' if l['id'].startswith('energyvision') else (name[:40] or 'Onbekende uitbater')
        city = nice(l.get('city')); addr = nice(l.get('address') or rest)
        if n and city: post.setdefault(pc, []).append((la, lo, city))
        for ev in l['evses']:
            if ev['uid'] in private: stats['prive'] += 1; continue
            for c in ev['connectors']:
                std = c['standard']
                if std not in ('IEC_62196_T2', 'IEC_62196_T2_COMBO'): stats['stekker'] += 1; continue
                t = tar.get(c.get('tariff_id'))
                if not t or not .15 <= t[0] <= 1.5: stats['geenprijs'] += 1; continue
                kw = round((c.get('max_electric_power') or 0) / 1000)
                if 0 < kw < 3.5: stats['tetraag'] += 1; continue  # een nacht laden of meer
                dc = int(std.endswith('COMBO'))
                k = (round(la, 4), round(lo, 4), op.strip(), city, addr, kw, dc, t)
                sites[k] = sites.get(k, 0) + 1; stats['ok'] += 1
idx = lambda: collections.OrderedDict()
ops, cities, ts = idx(), idx(), idx()
num = lambda d, k: d.setdefault(k, len(d))
rows = [[round(k[0]*1e4), round(k[1]*1e4), num(ops, k[2]), num(cities, k[3]), k[4][:60], k[5], k[6], num(ts, k[7]), n] for k, n in sorted(sites.items(), key=lambda x: x[0][:2])]
n_ok = sum(sites.values())
if n_ok < 40000: sys.exit(f'Te weinig laadpunten ({n_ok}); vorige gegevens blijven staan')
mid = lambda a: sorted(a)[len(a) // 2]
pcs = [[pc, collections.Counter(x[2] for x in v).most_common(1)[0][0], round(mid([x[0] for x in v]), 4), round(mid([x[1] for x in v]), 4)] for pc, v in sorted(post.items())]
d = dict(pc=pcs, gen=gen, ops=list(ops), cities=list(cities), t=[list(t) for t in ts], s=rows)
with open(out, 'w', encoding='utf-8') as f:
    f.write('{"pc":%s,"gen":%s,"ops":%s,"cities":%s,"t":%s,"s":[\n' % tuple(json.dumps(d[k], ensure_ascii=False, separators=(',', ':')) for k in ('pc', 'gen', 'ops', 'cities', 't')))
    f.write(',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)); f.write('\n]}')
print(dict(stats), len(rows), 'rijen', os.path.getsize(out)//1024, 'KB')
c = collections.Counter()
for r in rows: c[d['ops'][r[2]]] += r[8]
print(c.most_common(45))
