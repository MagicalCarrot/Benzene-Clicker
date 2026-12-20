# Builds the aza-arene name table for Benzene Clicker v5 Batch 2 and checks it with RDKit.
# Input: geo.json (board molecule graphs dumped from js/art.js at R = 30). Output: aza.json (paste into js/config.js).
# Every N placement (one or two N on CH positions) is turned into a molecule, canonicalised, and named only if it
# matches one of the known structures below. Anything else gets a generic "aza"/"diaza" name in the game.
import json, sys, itertools
from rdkit import Chem
from rdkit.Chem.rdMolDescriptors import CalcMolFormula
geo = json.load(open(sys.argv[1]))
KNOWN = {  # name: SMILES (textbook structures)
 'pyridine': 'c1ccncc1', 'pyridazine': 'c1ccnnc1', 'pyrimidine': 'c1cncnc1', 'pyrazine': 'c1cnccn1',
 'quinoline': 'c1ccc2ncccc2c1', 'isoquinoline': 'c1ccc2cnccc2c1', 'quinoxaline': 'c1ccc2nccnc2c1', 'quinazoline': 'c1ccc2ncncc2c1',
 'cinnoline': 'c1ccc2nnccc2c1', 'phthalazine': 'c1ccc2cnncc2c1',
 'acridine': 'c1ccc2nc3ccccc3cc2c1', 'phenazine': 'c1ccc2nc3ccccc3nc2c1',
 'phenanthridine': 'c1ccc2c(c1)cnc1ccccc12', '1,10-phenanthroline': 'c1cnc2c(c1)ccc1cccnc12',
}
canon = {Chem.CanonSmiles(s): n for n, s in KNOWN.items()}
def build(m, ns):
    keys = [v[0] for v in m['V']]; idx = {k: i for i, k in enumerate(keys)}
    rw = Chem.RWMol()
    for k in keys:
        a = Chem.Atom(7 if k in ns else 6); a.SetNoImplicit(False); rw.AddAtom(a)
    dbl = {tuple(sorted(e.split('|'))) for e in m['kek']}
    done = set()
    for k, nb in m['V']:
        for j in nb:
            e = tuple(sorted((k, j)))
            if e in done: continue
            done.add(e); rw.AddBond(idx[k], idx[j], Chem.BondType.DOUBLE if e in dbl else Chem.BondType.SINGLE)
    mol = rw.GetMol(); Chem.SanitizeMol(mol)
    return mol
table, fails, nnamed = {}, 0, 0
for mid, m in geo.items():
    ch = [k for k, nb in m['V'] if len(nb) == 2]
    base = build(m, set()); assert all(a.GetIsAromatic() for a in base.GetAtoms())
    t = {}
    for r in (1, 2):
        for combo in itertools.combinations(ch, r):
            mol = build(m, set(combo))
            if not all(a.GetIsAromatic() for a in mol.GetAtoms()): fails += 1; print('FAIL not aromatic', mid, combo)
            name = canon.get(Chem.MolToSmiles(mol))
            if name: t[';'.join(sorted(combo))] = name; nnamed += 1
    table[mid] = t
    print(mid, 'CH sites', len(ch), 'named placements', len(t), sorted(set(t.values())))
# every known structure must be reachable
found = {n for t in table.values() for n in t.values()}
for n in KNOWN:
    if n not in found: fails += 1; print('FAIL never reached', n)
print('formula checks:', CalcMolFormula(Chem.MolFromSmiles(KNOWN['acridine'])), CalcMolFormula(Chem.MolFromSmiles(KNOWN['1,10-phenanthroline'])))
json.dump(table, open(sys.argv[2], 'w'), separators=(',', ':'))
print('named', nnamed, 'FAILS', fails)
