# Checks the chemistry in Benzene Clicker v5 (Batches 2 and 3) against RDKit. Run: python3 tests/chem_check.py  (needs rdkit and node)
# It reads the game's own config through node, so the formulas the game shows are the ones checked here.
import json, os, re, subprocess, sys
from collections import Counter
from rdkit import Chem
from rdkit.Chem.rdMolDescriptors import CalcMolFormula
HERE = os.path.dirname(os.path.abspath(__file__))
js = "var vm=require('vm'),fs=require('fs');var c={console,Math,Date,JSON};c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[1],'utf8'),c);console.log(JSON.stringify({hetero:c.BZ.CONFIG.hetero,dyes:c.BZ.CONFIG.dyes,plants:c.BZ.CONFIG.plants,aza:c.BZ.CONFIG.aza.names,calor:c.BZ.CONFIG.calor}))"
cfg = json.loads(subprocess.check_output(['node', '-e', js, os.path.join(HERE, '..', 'js', 'config.js')]))
fails = 0
def ok(c, m):
    global fails
    print(('ok  ' if c else 'FAIL'), m); fails += (not c)
SUB = str.maketrans('₀₁₂₃₄₅₆₇₈₉⁺', '0123456789+')
def plain(f): return f.translate(SUB)
# hetero rings: formula, aromatic or not, ring size
HET = {'pyridine': 'c1ccncc1', 'pyrrole': 'c1cc[nH]c1', 'furan': 'c1ccoc1', 'thiophene': 'c1ccsc1', 'pyrylium': 'c1cc[o+]cc1', 'pyran': 'C1C=CC=CO1'}
for h in cfg['hetero']:
    m = Chem.MolFromSmiles(HET[h['id']]); ring = m.GetRingInfo().AtomRings()[0]
    arom = all(m.GetAtomWithIdx(i).GetIsAromatic() for i in ring)
    ok(CalcMolFormula(m) == plain(h['f']) and len(ring) == h['n'] and Chem.GetFormalCharge(m) == h['q'] and arom == (h['kind'] == 'aromatic'),
       f"{h['name']}: {h['f']}, {h['n']}-ring, charge {h['q']}, {h['kind']}")
# azo dyes: formula and that it really is diazonium + partner - HCl
DYE = {'hab': 'Oc1ccc(cc1)/N=N/c1ccccc1', 'butter': 'CN(C)c1ccc(cc1)/N=N/c1ccccc1', 'sudan': 'Oc1ccc2ccccc2c1/N=N/c1ccccc1'}
PART = {'phenol': 'Oc1ccccc1', 'N,N-dimethylaniline': 'CN(C)c1ccccc1', '2-naphthol': 'Oc1ccc2ccccc2c1'}
def comp(f):
    c = Counter()
    for el, k in re.findall(r'([A-Z][a-z]?)(\d*)', f): c[el] += int(k) if k else 1
    return c
dz = comp('C6H5N2Cl')
for d in cfg['dyes']:
    f = CalcMolFormula(Chem.MolFromSmiles(DYE[d['id']]))
    ok(f == plain(d['f']), f"{d['name']} is {d['f']}")
    ok(dz + comp(CalcMolFormula(Chem.MolFromSmiles(PART[d['partner']]))) == comp(f) + comp('HCl'), f"benzenediazonium chloride + {d['partner']} -> {d['name']} + HCl balances")
# plant equations balance
def side(s):
    c = Counter()
    for term in s.split(' + '):
        m = re.match(r'(\d*)\s*(\S+)', term.strip()); n = int(m.group(1) or 1)
        for el, k in comp(plain(m.group(2))).items(): c[el] += n * k
    return c
for p in cfg['plants']:
    eq = p['eq'].split(' (')[0]; l, r = eq.split(' → ')
    ok(side(l) == side(r), f"{p['name']}: {eq} balances")
for name, l, r in [('HCl for the reduction', 'H2 + Cl2', '2 HCl'), ('AlCl3 for Friedel-Crafts', '2 Al + 3 Cl2', '2 AlCl3'), ('diazotisation', 'C6H7N + HNO2 + HCl', 'C6H5N2Cl + 2 H2O')]:
    ok(side(l) == side(r), f"{name}: {l} -> {r} balances")
ok(3 * cfg['calor']['alkene'] - cfg['calor']['benzene'] == 152, 'resonance energy 3 x 120 - 208 = 152 kJ/mol')
# the aza name table in the game is exactly what aza_table.py builds from the board geometry
geo = subprocess.check_output(['node', '-e', """var vm=require('vm'),fs=require('fs'),path=require('path');var c={console,Math,Date,JSON};c.globalThis=c;vm.createContext(c);
['config','format','achievements','story','art','engine'].forEach(function(f){vm.runInContext(fs.readFileSync(path.join(process.argv[1],f+'.js'),'utf8'),c)});var C=c.BZ.CONFIG,A=c.BZ.Art,o={};
C.mols.forEach(function(m){var g=A.geometry(m.rings,30);o[m.id]={name:m.name,V:Object.keys(g.V).map(function(k){return [k,Object.keys(g.V[k])]}),kek:g.kekule[0]}});console.log(JSON.stringify(o))""", os.path.join(HERE, '..', 'js')])
open('/tmp/bz_geo.json', 'wb').write(geo)
subprocess.check_call([sys.executable, os.path.join(HERE, 'aza_table.py'), '/tmp/bz_geo.json', '/tmp/bz_aza.json'], stdout=subprocess.DEVNULL)
ok(json.load(open('/tmp/bz_aza.json')) == cfg['aza'], 'aza name table matches the board geometry (aza_table.py)')

# ---------- Batch 3: the C6n^2 H6n series, circumcircumcoronene and the graphene sheet ----------
from rdkit.Chem import RWMol
CORN = [(2, -1), (1, 1), (-1, 2), (-2, 1), (-1, -1), (1, -2)]   # hexagon corners on a 3x axial grid
def sheet_graph(cells):
    adj = {}
    for (q, r) in cells:
        cs = [(3 * q + a, 3 * r + b) for a, b in CORN]
        for i in range(6):
            u, v = cs[i], cs[(i + 1) % 6]
            adj.setdefault(u, set()).add(v); adj.setdefault(v, set()).add(u)
    return adj
def perfect_matching(adj):
    # graphene is bipartite: 2-colour it, then Kuhn's augmenting paths
    col = {}
    for s0 in adj:
        if s0 in col: continue
        col[s0] = 0; st = [s0]
        while st:
            u = st.pop()
            for w in adj[u]:
                if w not in col: col[w] = 1 - col[u]; st.append(w)
    L = [v for v in adj if col[v] == 0]; mate = {}
    def aug(u, seen):
        for w in adj[u]:
            if w in seen: continue
            seen.add(w)
            if w not in mate or aug(mate[w], seen): mate[w] = u; mate[u] = w; return True
        return False
    for u in L: aug(u, set())
    return mate if len(mate) == len(adj) else None
def rdkit_formula(adj):
    mate = perfect_matching(adj)
    if mate is None: return None
    idx = {v: i for i, v in enumerate(adj)}; m = RWMol()
    for v in adj: m.AddAtom(Chem.Atom(6))
    done = set()
    for u in adj:
        for w in adj[u]:
            k = tuple(sorted((u, w)))
            if k in done: continue
            done.add(k); m.AddBond(idx[u], idx[w], Chem.BondType.DOUBLE if mate.get(u) == w else Chem.BondType.SINGLE)
    mol = m.GetMol(); Chem.SanitizeMol(mol)
    return CalcMolFormula(mol)
def flake(n, sh=(0, 0)): return {(q + sh[0], r + sh[1]) for q in range(-n + 1, n) for r in range(-n + 1, n) if abs(q + r) <= n - 1}
for n in range(1, 5):
    cells = flake(n); f = rdkit_formula(sheet_graph(cells))
    ok(len(cells) == 3 * n * n - 3 * n + 1 and f == f'C{6*n*n}H{6*n}', f'n = {n}: {len(cells)} hexagons, RDKit says {f}, so H/C = 1/{n}')
# the game's sheet: tiles of C96H24 placed edge to edge in the game's order; compare with the game's own numbers
gjs = ("var vm=require('vm'),fs=require('fs'),p=require('path');var c={console,Math,Date,JSON};c.globalThis=c;vm.createContext(c);"
       "['config','format','achievements','story','art','engine'].forEach(function(f){vm.runInContext(fs.readFileSync(p.join(process.argv[1],f+'.js'),'utf8'),c);});"
       "var o={seasons:c.BZ.CONFIG.seasons,order:c.BZ.CONFIG.tile.order,sheet:[]};for(var t=1;t<=7;t++)o.sheet.push(c.BZ.Engine.sheetFormula(t));o.sheet.push(c.BZ.Engine.sheetFormula(37));console.log(JSON.stringify(o))")
game = json.loads(subprocess.check_output(['node', '-e', gjs, os.path.join(HERE, '..', 'js')]))
sys.setrecursionlimit(20000)
n = 4; A = (n, n - 1); B = (-(n - 1), 2 * n - 1); order = game['order']; cells = set()
for t, (i, j) in enumerate(order, 1):
    tile = flake(n, (i * A[0] + j * B[0], i * A[1] + j * B[1]))
    overlap = bool(cells & tile); cells |= tile
    adj = sheet_graph(cells); Cn = len(adj); Hn = sum(1 for v in adj if len(adj[v]) == 2)
    g = game['sheet'][t - 1] if t <= 7 else (game['sheet'][7] if t == 37 else None)
    kek = perfect_matching(adj) is not None
    if t <= 3: f = rdkit_formula(adj); kek = kek and f == f'C{Cn}H{Hn}'
    if t <= 7 or t == len(order):
        line = f'{t} tile(s): no overlap, Kekule structure, C{Cn}H{Hn}, H/C = {Hn/Cn:.3f}' + (f', RDKit {f}' if t <= 3 else '') + (f', game shows C{g["C"]}H{g["H"]}' if g else '')
        ok(not overlap and kek and (g is None or (Cn == g['C'] and Hn == g['H'])), line)
    else:
        ok(not overlap and kek, f'{t} tiles: no overlap, Kekule structure (C{Cn}H{Hn})')
# seasonal skins: festival days in the game's table really are 1/1 and 8/15 of the lunar calendar
try:
    from lunardate import LunarDate
    LM = {'lny': (1, 1), 'moon': (8, 15)}
    for z in game['seasons']:
        if z['id'] not in LM: continue
        for d in z['days']:
            y = int(d[:4]); lm, ld = LM[z['id']]
            ok(str(LunarDate(y, lm, ld).toSolarDate()) == d, f"{z['name']} {y}: {d} is lunar {lm}/{ld}")
except ImportError:
    ok(False, 'lunardate is not installed (pip install lunardate)')
print('FAILS:', fails); sys.exit(1 if fails else 0)
