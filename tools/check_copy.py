#!/usr/bin/env python3
"""Enforce notes/COPY_GATES.md against XylemRadio's authored copy.

Reads the live prototype/js/data.js through node, or a staged JSON of
proposed copy with --staged, so a rewrite can be measured before it is
applied. Exits non-zero on any failure.
"""
import json, re, subprocess, sys, os, math, unicodedata

# Moved inside prototype/ on 2026-12-13 so the update-alerts workflow can run
# it: GitHub Actions checks out this repo only, and the gate used to live a
# directory above it. ROOT is the repo root; the app's js/ sits directly in it.
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROTO = ROOT

SEVERITY_WORDS = r'moderate|mild|severe|normal conditions'

BANS = {
  # `stands` is banned for "stands at 45%", the figure dressed as a verb.
  # "stands up to dry spells" is a different verb entirely, and the gate
  # only ever met it once line 4 started being checked.
  8:  (r'\b(projected|projects|projection|estimated|stands(?! up\b)|anticipated)\b', 'statistical framing'),
  9:  (r'\b(IPC|ENSO|ICPAC|FEWS ?NET|WFP|NGO|WMO)\b|\b[A-Z]{3,}\b', 'acronym'),
  10: (r'analysis covering|reading stands|script records|on record|\bestablished\b|'
       r'\bprojected\b|\bacute\b|sub-region|moisture deficit', 'report-speak'),
  11: (r'\b(malnutrition|starvation|riverine|flash flood|morbidity)\b', 'not sixth-grade'),
  12: (r'above[- ]normal|below[- ]normal|\banomaly\b|percent of average', 'weather-bureau abstraction'),
  15: (r'broadcast script|this script|the script|this round|the dashboard|'
       r'on this screen|records that', 'meta-reference'),
  17: (r'agricultural asset|livestock reserve|low-lying|food insecure population|'
       r'affected population', 'institutional noun'),
  20: (r'(?i)(^|\. )(it is important to note|additionally|furthermore|in order to|'
       r'currently|overall|notably)\b', 'AI filler opener'),
  21: (r'(?i)\b(leverage|utilize|holistic|resilience-building|stakeholders?|'
       r'interventions?|mitigate|robust)\b', 'buzzword'),
  24: (r'(?i)!|\b(urgent|catastrophic|devastating|unprecedented|alarming|dire)\b', 'hype'),
  26: (r'\[[A-Za-z ]+\]|\bTBD\b|\bTODO\b|\.\.\.', 'placeholder'),
}

fails = []

def fail(gate, where, text, why):
    fails.append((gate, where, why, text))

def words(s):
    return [w for w in re.split(r'\s+', s.strip()) if w]

def sentences(s):
    return [x.strip() for x in re.split(r'(?<=[.!?])\s+', s.strip()) if x.strip()]

def check_bans(text, where, skip=()):
    for g, (pat, why) in BANS.items():
        if g in skip:
            continue
        m = re.search(pat, text)
        if m:
            fail(g, where, text, '%s: "%s"' % (why, m.group(0)))

def check_shared(text, where):
    """Gates that apply to any authored string."""
    if '—' in text:
        fail(19, where, text, 'em dash')
    if re.search(r'\w–\w', text):
        fail(19, where, text, 'en dash between words')
    for ch in text:
        if ord(ch) > 0x2500:
            fail(25, where, text, 'codepoint U+%04X' % ord(ch))
            break

def check_reading(r):
    rid = r['id']
    label, body = r['label'], r['body']
    L = 'label[%s]' % rid
    B = 'body[%s]' % rid

    # --- Gate 1 ---
    if len(words(label)) > 8:
        fail(1, L, label, '%d words, max 8' % len(words(label)))
    if len(label) > 52:
        fail(1, L, label, '%d chars, max 52' % len(label))
    if '\n' in label:
        fail(1, L, label, 'contains a newline')
    if re.match(r'(?i)^(an?|the)\s+\w+\s+(analysis|report|assessment)', label):
        fail(1, L, label, 'leads with a source or method')

    # --- Gate 3 ---
    sents = sentences(body)
    if not 1 <= len(sents) <= 2:
        fail(3, B, body, '%d sentences, must be 1 or 2' % len(sents))
    if len(words(body)) > 24:
        fail(3, B, body, '%d words, max 24' % len(words(body)))

    # --- Gate 4: body must not restate the label ---
    stop = {'this','that','from','they','their','there','here','with','have',
            'been','will','than','what','when','which','karamoja','uganda'}
    lw = {w.lower().strip('.,:;') for w in words(label)
          if len(w.strip('.,:;')) >= 5 and not re.search(r'\d', w)}
    lw -= stop
    bw = {w.lower().strip('.,:;') for w in words(body)}
    shared = lw & bw
    if shared:
        fail(4, B, body, 'repeats label word(s): %s' % ', '.join(sorted(shared)))

    # --- Gate 6 ---
    for s in sents:
        if len(words(s)) > 14:
            fail(6, B, s, '%d words in one sentence, max 14' % len(words(s)))

    # --- Gate 7: active voice ---
    for txt, where in ((label, L), (body, B)):
        m = re.search(r'\b(is|are|was|were|has been|have been|will be)\s+\w+(ed|en)\b', txt)
        if m:
            fail(7, where, txt, 'passive: "%s"' % m.group(0))
        m = re.search(r'\sby\s+[A-Z]', txt)
        if m:
            fail(7, where, txt, 'agent-by phrase')

    # --- Gate 16: plain time windows ---
    for txt, where in ((label, L), (body, B)):
        if re.search(r'covering \w+ \d{4}', txt):
            fail(16, where, txt, 'long date window')
        if len(re.findall(r'\b(19|20)\d{2}\b', txt)) >= 2:
            fail(16, where, txt, 'two full years in one string')

    # --- Gate 18: hedging stacks ---
    hedge = r'(?i)\b(may|might|could|possibly|potentially|perhaps)\b'
    if len(re.findall(hedge, body)) > 1:
        fail(18, B, body, 'more than one hedge')
    for s in sents:
        if len(re.findall(hedge, s)) > 1:
            fail(18, B, s, 'two hedges in one sentence')

    # --- Gate 22: no status label tail ---
    if re.search(r'(?i)\b(stands|recorded|established|noted|observed|confirmed)\s*$',
                 label.rstrip('.')):
        fail(22, L, label, 'headline ends on a status word')

    # --- Gate 23 proxy ---
    if len(words(label)) > 20:
        fail(23, L, label, 'too long to read aloud in 8 s')
    for s in sents:
        if len(words(s)) > 20:
            fail(23, B, s, 'too long to read aloud in 8 s')

    # --- Gate 14: actionable verb opens a sentence where action is possible ---
    if r.get('action'):
        verbs = r'^(Check|Move|Protect|Clear|Take|Ask|Share|Plan)\b'
        if not any(re.match(verbs, s) for s in sents):
            fail(14, B, body, 'action reading with no actionable verb')

    # --- Gate 27 / 28: the unstated districts ---
    if r['tone'] == 'unstated':
        joined = (label + ' ' + body).lower()
        if 'no local reading' not in joined:
            fail(27, B, joined, 'missing "no local reading"')
        if 'do not guess' not in joined:
            fail(27, B, joined, 'missing "do not guess"')
        if re.search(r'(?i)\b(' + SEVERITY_WORDS + r')\b', label + ' ' + body):
            fail(28, B, body, 'unstated row carries a severity word')

    # --- Gate 29: a forecast says so ---
    future_rain = re.search(r'(?i)\brain\b', label + ' ' + body) and r['cat'] == 'rain'
    if future_rain and r['tone'] == 'info':
        if not re.search(r'(?i)\b(expected|forecast)\b', label + ' ' + body):
            fail(29, B, body, 'rain outlook not marked as expected')
        if re.search(r'(?i)(is falling|has started|now falling)', label + ' ' + body):
            fail(29, B, body, 'outlook written as observed rain')

    # --- Gate 30: source survives ---
    if not (r.get('src') or '').strip():
        fail(30, 'src[%s]' % rid, '', 'source dropped')

    # --- Gate 31: no false reassurance ---
    if r['tone'] == 'normal':
        if not re.search(r'(?i)(other districts|elsewhere|not everywhere|rest of karamoja)', body):
            fail(31, B, body, 'normal reading with no contrast clause')

    for txt, where in ((label, L), (body, B)):
        check_shared(txt, where)
        check_bans(txt, where)

# The actionable verbs of gate 14, plus Build and Plant, which the readings
# have always used and the note never listed. The list is the point, not its
# length: a line 4 that opens on a noun is a description, not an instruction.
ACTION_VERBS = r'^(Check|Move|Protect|Clear|Take|Ask|Share|Plan|Plant|Build)\b'


_RESOLVED = {}


def resolved():
    """Place and action for every reading, read from js/message.js.

    That is the same file board.js runs. These two rules used to be written
    out again in every tool that needed them, and the copies drifted: the
    app and Gordon's sheet disagreed on four readings while the sheet said
    they were identical (2026-12-14).
    """
    global _RESOLVED
    if _RESOLVED:
        return _RESOLVED
    js = ("global.window={};require(%r);var M=require(%r);"
          "var K=window.KARAMOJA,out={};"
          "K.timeline.standing.forEach(function(r){"
          "var a=M.action(r,K.districts);"
          "out[r.id]={place:M.placeLine(r,K.districts,K.region),"
          "action:a?a[0]:''};});"
          "console.log(JSON.stringify(out));"
          % (os.path.join(PROTO, 'js', 'data.js'),
             os.path.join(PROTO, 'js', 'message.js')))
    out = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if out.returncode:
        sys.exit('node failed reading message.js: ' + out.stderr.strip())
    _RESOLVED = json.loads(out.stdout)
    return _RESOLVED


def line_four(r, districts):
    """The instruction a listener actually hears.

    Resolved by js/message.js, the one copy board.js runs, so this gate
    cannot pass a line the app never sends (2026-12-14). It used to take
    the district's FIRST action whatever the reading was about, which let
    "Clear drains now, before low ground floods" through under a drought
    reading and again under a cash-aid one.

    This function exists at all because the gates spent months checking a
    key that was never there. `check_message` read `r['action']`; the
    readings carry `act`, so gates 2, 5 and 14 ran against None on every
    reading, passed, and reported a clean sweep. Line 4 is the line that
    tells somebody what to do, and it was the one line nothing checked.
    """
    return resolved().get(r['id'], {}).get('action') or None


def check_action_line(text, where):
    """Gates 3, 6, 14, 23 and the shared bans on line 4.

    The note says gates 3 and 6 govern "lines 3 to 4" and they were applied
    to line 3 alone. Read per line, not as a pair: a 24-word body followed
    by a 24-word instruction is two readable lines, and summing them would
    fail every reading in the file.
    """
    if not (text or '').strip():
        return
    sents = sentences(text)
    if not 1 <= len(sents) <= 2:
        fail(3, where, text, '%d sentences, must be 1 or 2' % len(sents))
    if len(words(text)) > 24:
        fail(3, where, text, '%d words, max 24' % len(words(text)))
    for sen in sents:
        if len(words(sen)) > 14:
            fail(6, where, sen, '%d words, max 14' % len(words(sen)))
        if len(words(sen)) > 20:
            fail(23, where, sen, 'too long to read aloud in 8 s')
    if not re.match(ACTION_VERBS, text):
        fail(14, where, text, 'line 4 does not open on an actionable verb')
    check_shared(text, where)
    check_bans(text, where)


def check_message(r, districts=(), region='Uganda'):
    """Gates 2 and 5 on the assembled WhatsApp message."""
    place = ('Across Karamoja' if not r.get('districts')
             else r['districts'][0].title())
    lines = [r['label'], place + ', ' + region, r['body']]
    act = line_four(r, districts)
    if isinstance(act, str) and act.strip():
        lines.append(act)
    lines += ['', 'See more: https://bensonkenduiywo.github.io/EA_OND/#uganda']
    W = 'message[%s]' % r['id']
    if not re.match(r'^.+, Uganda$', lines[1]):
        fail(2, W, lines[1], 'line 2 is not "Place, Region"')
    first_body_word = words(r['body'])[0].strip('.,').lower() if words(r['body']) else ''
    if r.get('districts') and first_body_word in [d.lower() for d in r['districts']]:
        fail(2, W, r['body'], 'place buried at the start of the body')
    if not lines[-1].startswith('See more: http'):
        fail(5, W, lines[-1], 'missing "See more:" tail')
    for ln in lines[:4]:
        if 'http' in ln:
            fail(5, W, ln, 'URL inside lines 1 to 4')

def load(staged=None):
    """The readings AND the districts, because line 4 can come from either.

    --staged still accepts a bare array of readings, which is what the live
    pipeline passes: those entries are region-wide, so no district action
    can outrank them and an empty district list is the right answer. A dict
    with both keys is accepted too, for a staged run that wants the whole
    picture.
    """
    if staged:
        data = json.load(open(staged))
        if isinstance(data, dict):
            return data.get('standing', []), data.get('districts', [])
        return data, []
    js = ('global.window={};require(%r);'
          'const K=global.window.KARAMOJA;'
          'console.log(JSON.stringify({standing: K.timeline.standing,'
          ' districts: K.districts || []}));'
          % os.path.join(PROTO, 'js', 'data.js'))
    out = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if out.returncode:
        print(out.stderr); sys.exit(2)
    data = json.loads(out.stdout)
    return data['standing'], data['districts']

def main():
    staged = None
    if '--staged' in sys.argv:
        staged = sys.argv[sys.argv.index('--staged') + 1]
    rows, districts = load(staged)
    for r in rows:
        check_reading(r)
        check_message(r, districts)

    # Every line 4 in the file, each checked once. A district action is
    # shared by every reading in that district, so checking it per reading
    # would report one wrong line nine times and bury the other eight.
    seen = set()
    for r in rows:
        act = (r.get('act') or [None])[0]
        if isinstance(act, str) and act not in seen:
            seen.add(act)
            check_action_line(act, 'act[%s]' % r['id'])
    for d in districts:
        for i, a in enumerate(d.get('actions') or []):
            if a and isinstance(a[0], str) and a[0] not in seen:
                seen.add(a[0])
                check_action_line(a[0], 'act[%s.%d]' % (d.get('id'), i))

    if '--json' in sys.argv:
        print(json.dumps([{'gate': g, 'where': w, 'why': y, 'text': t}
                          for g, w, y, t in fails], indent=1))
    else:
        for g, w, y, t in sorted(fails):
            print('GATE %-2d  %-22s %s' % (g, w, y))
            if t:
                print('         %s' % t[:110])
        print()
        print('%d readings checked, %d violations' % (len(rows), len(fails)))
        print('Read-only gates (13, 23 full, 32-36 in js/ngakarimojong.js) '
              'are not covered here.')
    sys.exit(1 if fails else 0)

main()
