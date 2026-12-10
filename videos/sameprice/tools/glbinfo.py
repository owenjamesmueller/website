import json, struct, sys
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    print('==', f, 'meshes', len(j.get('meshes', [])), 'mats', len(j.get('materials', [])), 'nodes', len(j.get('nodes', [])), 'images', len(j.get('images', [])))
    mn = [1e9] * 3; mx = [-1e9] * 3
    for m in j['meshes']:
        for p in m['primitives']:
            a = j['accessors'][p['attributes']['POSITION']]
            for i in range(3): mn[i] = min(mn[i], a['min'][i]); mx[i] = max(mx[i], a['max'][i])
    print(' raw bbox', [round(x, 4) for x in mn], [round(x, 4) for x in mx])
    for k, m in enumerate(j.get('materials', [])): print('  mat', k, m.get('name'), json.dumps(m.get('pbrMetallicRoughness', {}))[:160])
    for nd in j['nodes'][:40]: print('  node', nd.get('name'), 'mesh' if 'mesh' in nd else '', nd.get('scale', ''), nd.get('rotation', ''), nd.get('translation',''))
    for im in j.get('images', []): print('  img', im.get('name'), im.get('mimeType'))
