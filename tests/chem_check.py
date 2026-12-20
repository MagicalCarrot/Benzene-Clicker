# Checks the chemistry in Benzene Clicker v5 Batch 2 against RDKit. Run: python3 tests/chem_check.py  (needs rdkit and node)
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
print('FAILS:', fails); sys.exit(1 if fails else 0)
