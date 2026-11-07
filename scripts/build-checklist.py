"""Builds src/data/teams.json and src/data/stickers.json from the Panini
FIFA World Cup 2026 checklist in scripts/checklist/.

- Base set: 48 teams x 20. Team logo (#1) is skipped (never mailed).
  Team photo (#13) is included as kind 'team' (mailed to the head coach)
  -> 864 player stickers + 48 team photos.
- Update set: 118 extra player stickers, ids UPD-<TEAM>-<n>.
- Anything already in stickers.json (status, dates, scans, supporters, handles)
  is kept and merged by id, so you can re-run this safely.

Run:  python3 scripts/build-checklist.py
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CL = ROOT / 'scripts' / 'checklist'
DATA = ROOT / 'src' / 'data'

def flag(cc):  # 'ar' -> 🇦🇷
    return ''.join(chr(0x1F1E6 + ord(c) - 97) for c in cc)

ENG = '\U0001F3F4\U000E0067\U000E0062\U000E0065\U000E006E\U000E0067\U000E007F'
SCO = '\U0001F3F4\U000E0067\U000E0062\U000E0073\U000E0063\U000E0074\U000E007F'

# code -> (display name, flag, other names used in the checklist)
TEAMS = {
    'ALG': ('Algeria', flag('dz'), []), 'ARG': ('Argentina', flag('ar'), []),
    'AUS': ('Australia', flag('au'), []), 'AUT': ('Austria', flag('at'), []),
    'BEL': ('Belgium', flag('be'), []), 'BIH': ('Bosnia and Herzegovina', flag('ba'), []),
    'BRA': ('Brazil', flag('br'), []), 'CAN': ('Canada', flag('ca'), []),
    'CIV': ("Côte d'Ivoire", flag('ci'), ['Ivory Coast']), 'COD': ('Congo DR', flag('cd'), []),
    'COL': ('Colombia', flag('co'), []), 'CPV': ('Cabo Verde', flag('cv'), ['Cape Verde']),
    'CRO': ('Croatia', flag('hr'), []), 'CUW': ('Curaçao', flag('cw'), []),
    'CZE': ('Czechia', flag('cz'), []), 'ECU': ('Ecuador', flag('ec'), []),
    'EGY': ('Egypt', flag('eg'), []), 'ENG': ('England', ENG, []),
    'ESP': ('Spain', flag('es'), []), 'FRA': ('France', flag('fr'), []),
    'GER': ('Germany', flag('de'), []), 'GHA': ('Ghana', flag('gh'), []),
    'HAI': ('Haiti', flag('ht'), []), 'IRN': ('Iran', flag('ir'), ['IR Iran']),
    'IRQ': ('Iraq', flag('iq'), []), 'JPN': ('Japan', flag('jp'), []),
    'JOR': ('Jordan', flag('jo'), []), 'KOR': ('Korea Republic', flag('kr'), ['South Korea']),
    'KSA': ('Saudi Arabia', flag('sa'), []), 'MAR': ('Morocco', flag('ma'), []),
    'MEX': ('Mexico', flag('mx'), []), 'NED': ('Netherlands', flag('nl'), []),
    'NZL': ('New Zealand', flag('nz'), []), 'NOR': ('Norway', flag('no'), []),
    'PAN': ('Panama', flag('pa'), []), 'PAR': ('Paraguay', flag('py'), []),
    'POR': ('Portugal', flag('pt'), []), 'QAT': ('Qatar', flag('qa'), []),
    'SCO': ('Scotland', SCO, []), 'SEN': ('Senegal', flag('sn'), []),
    'RSA': ('South Africa', flag('za'), []), 'SUI': ('Switzerland', flag('ch'), []),
    'SWE': ('Sweden', flag('se'), []), 'TUN': ('Tunisia', flag('tn'), []),
    'TUR': ('Türkiye', flag('tr'), []), 'URU': ('Uruguay', flag('uy'), []),
    'USA': ('USA', flag('us'), []), 'UZB': ('Uzbekistan', flag('uz'), []),
}
BY_NAME = {}
for code, (name, _, alts) in TEAMS.items():
    for n in [name, *alts]:
        BY_NAME[n.lower()] = code

# Spelling fixes for known checklist typos (checked against the physical stickers)
FIX = {
    'USA-2': 'Matt Freese',
    'USA-10': 'Weston McKennie',
    'ARG-19': 'Julián Álvarez',
}

existing = {s['id']: s for s in json.loads((DATA / 'stickers.json').read_text())}
out, seen = [], set()

def add(entry):
    old = existing.get(entry['id'], {})
    merged = {**entry, **{k: v for k, v in old.items() if k not in ('team', 'num', 'set')}}
    merged.setdefault('status', 'unknown')
    out.append(merged)
    seen.add(entry['id'])

for line in (CL / 'base.txt').read_text(encoding='utf-8').splitlines():
    if not line.strip():
        continue
    code, _, names = line.split('|')
    names = names.split(';')
    assert len(names) == 20, (code, len(names))
    for i, player in enumerate(names, start=1):
        if i == 1:  # team logo: never mailed
            continue
        sid = f'{code}-{i}'
        if i == 13:  # team photo: mailed to the head coach
            add({'id': sid, 'team': code, 'num': i, 'set': 'base', 'kind': 'team',
                 'player': f'{TEAMS[code][0]} team photo'})
            continue
        add({'id': sid, 'team': code, 'num': i, 'set': 'base', 'player': FIX.get(sid, player)})

# FWC specials (emblems, mascots, hosts, World Cup history) from src/data/fwc.json
for f in json.loads((DATA / 'fwc.json').read_text(encoding='utf-8')):
    e = {'id': f['id'], 'team': 'FWC', 'num': f['num'], 'set': 'special', 'kind': 'special', 'player': f['title']}
    old = existing.get(f['id'], {})
    if not old.get('status') or old.get('status') == 'unknown':
        e['status'] = f.get('status', 'unknown')
    if f.get('note'):
        e['note'] = f['note']
    add(e)

counter = {}
for line in (CL / 'update.txt').read_text(encoding='utf-8').splitlines():
    if not line.strip():
        continue
    player, team = line.rsplit(' - ', 1)
    code = BY_NAME[team.strip().lower()]
    counter[code] = counter.get(code, 0) + 1
    sid = f'UPD-{code}-{counter[code]}'
    add({'id': sid, 'team': code, 'num': counter[code], 'set': 'update', 'player': player.strip()})

# Keep any custom entries that aren't in the checklist
for sid, s in existing.items():
    if sid not in seen:
        out.append(s)

teams = [{'code': 'FWC', 'name': 'World Cup specials', 'flag': '\U0001F3C6'}] + [{'code': c, 'name': n, 'flag': f} for c, (n, f, _) in sorted(TEAMS.items(), key=lambda kv: kv[1][0])]
(DATA / 'teams.json').write_text(json.dumps(teams, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
(DATA / 'stickers.json').write_text(
    '[\n' + ',\n'.join('  ' + json.dumps(s, ensure_ascii=False) for s in out) + '\n]\n', encoding='utf-8')

base = sum(1 for s in out if s.get('set') == 'base' and s.get('kind') != 'team')
photos = sum(1 for s in out if s.get('kind') == 'team')
upd = sum(1 for s in out if s.get('set') == 'update')
specials = sum(1 for s in out if s.get('kind') == 'special')
print(f'specials={specials} teams={len(teams)} base_players={base} team_photos={photos} update_players={upd} total={len(out)} kept_from_existing={len(existing)}')
