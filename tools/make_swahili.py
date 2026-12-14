"""Generate js/machine-sw.js: Sunbird's Swahili for every standing reading.

Run it when the English copy moves:

    SUNBIRD_API_KEY=... python3 tools/make_swahili.py

It writes the whole file, so it is the one place machine-sw.js comes from.

WHY THIS IS NOT A FLAG ON fetch_live_alerts.py
----------------------------------------------
That script's translation step ends in applyGlossary(), which puts Gordon's
workshop word back wherever the model reached for its own. The chart is
Ngakarimojong. Running Swahili through it would swap Ngakarimojong words
into a Swahili sentence, which is not a worse translation but a broken one,
in a language neither audience speaks. Swahili therefore has no glossary
pass, and saying so in its own file is clearer than a branch in that one.

LINE BY LINE, NOT BLOCK
-----------------------
fetch_live_alerts.py sends all four lines in one request and trusts the API
to give four back. On 14 December a card in the push sheet was found showing
three lines where the send had four, because the preview re-split that block
differently. The four-line shape is the contract between the draft, the
preview and the message, so this script sends one line per request and
rebuilds the block itself. The API cannot change the line count that way.

It also means a line that fails a gate is retried on its own, and the
retries are worth having: measured on s-rain, twelve runs of the same
English came back between 11 and 18 words, so a draft that fails by a word
is usually an outlier of the API rather than a property of the sentence.

WHICH GATES
-----------
The structural ones that are not about Ngakarimojong:

  acronyms   a run of three or more capitals is a letter-salad on air
  ceiling    ceil(english words * 1.5) + 3, the rule withinCeiling() applies
             in ngakarimojong.js. Swahili is Bantu and agglutinates too, so
             a sentence that doubles its English has the same problem there:
             it was too complex to begin with.

Gate 33 (the eng character) is Ngakarimojong orthography and does not apply.
A line that cannot pass after its retries is HELD, exactly as a failed
Ngakarimojong draft is: held drafts go in MACHINE_SW_HELD, which nothing
reads, so a reading falls back to English rather than sending a line we
know breaks a rule.
"""

import io, json, os, re, subprocess, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'machine-sw.js')
TIMEOUT = 90
RETRIES = 4


def node(expr):
    """Read a value out of data.js without duplicating the data here."""
    js = ("global.window={};require(%r);console.log(JSON.stringify(%s));"
          % (os.path.join(ROOT, 'js', 'data.js'), expr))
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if r.returncode:
        sys.exit('could not read data.js:\n' + r.stderr)
    return json.loads(r.stdout)


def translate(text):
    """English to Swahili. Key from the environment only, never hardcoded."""
    key = os.environ.get('SUNBIRD_API_KEY')
    if not key:
        sys.exit('SUNBIRD_API_KEY is not set')
    req = urllib.request.Request(
        'https://api.sunbird.ai/tasks/translate',
        data=json.dumps({'source_language': 'eng', 'target_language': 'swa',
                         'text': text}).encode('utf8'),
        headers={'Authorization': 'Bearer ' + key,
                 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            d = json.loads(r.read().decode('utf8', 'replace'))
        return (d.get('output') or {}).get('translated_text')
    except Exception as e:
        print('    translate failed: %s' % e)
        return None


def words(s):
    return len([x for x in str(s).strip().split() if x])


def ceiling(en):
    return -(-words(en) * 3 // 2) + 3   # ceil(en * 1.5) + 3


def acronyms(s):
    return [a for a in re.findall(r'\b[A-Z]{3,}\b', s) if a != 'NGA']


def problems(en, sw):
    """Empty list means the line may ship."""
    out = []
    if not sw or not sw.strip():
        out.append('empty')
        return out
    if words(sw) > ceiling(en):
        out.append('over the ceiling by %d' % (words(sw) - ceiling(en)))
    if acronyms(sw):
        out.append('acronyms %s' % ','.join(acronyms(sw)))
    return out


_RESOLVED = {}


def resolved():
    """Place and action for every reading, read from js/message.js.

    That is the same file board.js runs, so the drafts generated here and
    the lines the app sends cannot drift apart again. One node call for all
    of them, not one per reading.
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
          % (os.path.join(ROOT, 'js', 'data.js'),
             os.path.join(ROOT, 'js', 'message.js')))
    out = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if out.returncode:
        sys.exit('node failed reading message.js: ' + out.stderr.strip())
    _RESOLVED = json.loads(out.stdout)
    return _RESOLVED


def resolve_place(r):
    return resolved()[r['id']]['place']


def resolve_action(r):
    return resolved()[r['id']]['action'] or None


def english_lines(r, districts):
    """The four lines the message is built from, in order.

    Line 4 is resolved the way board.js resolves it: a named district's own
    action beats the reading's, because advice for a place beats advice for
    the region. The reading's act is the fallback. Getting this wrong gives
    a draft whose instruction is not the instruction the app shows.
    """
    place = resolve_place(r)
    lines = [r['label'], place, r['body']]
    act = resolve_action(r)
    if act:
        lines.append(act)
    return lines


def best_line(en):
    """Translate one line, retrying while it breaks a gate.

    Keeps the first clean result. If none comes back clean the shortest is
    returned with its problems, so the caller can hold the whole reading
    and say which line broke what.
    """
    tries = []
    for _ in range(RETRIES):
        sw = translate(en)
        if not sw:
            continue
        sw = ' '.join(sw.split())          # the API sometimes pads newlines
        bad = problems(en, sw)
        if not bad:
            return sw, []
        tries.append((words(sw), sw, bad))
    if not tries:
        return None, ['no translation came back']
    tries.sort()
    return tries[0][1], tries[0][2]


HEAD = '''/* Machine Swahili for the %d standing readings.

   NOT a speaker's text, and not checked by one. Sunflower (Sunbird AI)
   translated each line through api.sunbird.ai, target language `swa`. It
   is offered in the push sheet as a machine draft and the sheet says so.

   NO GLOSSARY PASS, unlike machine-ngk.js. Gordon's workshop chart is
   Ngakarimojong vocabulary; applying it here would drop Ngakarimojong
   words into Swahili sentences. For the same reason the sheet hides the
   "Say it this way" rail in Swahili: those are the Ngakarimojong words
   for the terms, and they are not Swahili.

   NOBODY HAS CHECKED THESE. The Ngakarimojong drafts exist to be marked up
   at Gordon's workshops, which is a real review step with real speakers.
   Swahili has no such step in this project, so these drafts are further
   from verified than the Ngakarimojong ones, not closer, despite Swahili
   being the better served language. Find a speaker before this goes to a
   group that acts on it.

   TRANSLATED LINE BY LINE, then joined, so the API cannot change the line
   count. Each line is gated on its own against the English line it came
   from: no acronym runs, and within ceil(english * 1.5) + 3 words, the
   rule withinCeiling() applies in ngakarimojong.js.

   BAKED IN, not fetched, for the same three reasons machine-ngk.js is: the
   API takes seconds per line, these do not change between runs, and a
   browser call would put the API key in page source.

   Regenerate with tools/make_swahili.py when the English copy moves.
   Generated %s. */

(function () {
  'use strict';

  window.MACHINE_SW = {
'''

TAIL = '''  };

  /* Held back: a line here broke a gate, so machineText() does not see the
     reading and its card falls back to English. Nothing reads this object. */
  window.MACHINE_SW_HELD = {
%s  };
}());
'''


def main():
    standing = node('(window.KARAMOJA.timeline.standing || [])')
    districts = node('(window.KARAMOJA.districts || [])')
    print('%d readings' % len(standing))

    live, held, notes = {}, {}, []
    for r in standing:
        en = english_lines(r, districts)
        out, bad_lines = [], []
        for i, line in enumerate(en):
            sw, bad = best_line(line)
            if sw is None:
                bad_lines.append('line %d: %s' % (i + 1, '; '.join(bad)))
                break
            if bad:
                bad_lines.append('line %d: %s' % (i + 1, '; '.join(bad)))
            out.append(sw)
        if len(out) != len(en):
            held[r['id']] = '\n'.join(out)
            notes.append('%s HELD (%s)' % (r['id'], '; '.join(bad_lines)))
            print('  %-12s HELD  %s' % (r['id'], '; '.join(bad_lines)))
            continue
        text = '\n'.join(out)
        if bad_lines:
            held[r['id']] = text
            notes.append('%s HELD (%s)' % (r['id'], '; '.join(bad_lines)))
            print('  %-12s HELD  %s' % (r['id'], '; '.join(bad_lines)))
        else:
            live[r['id']] = text
            print('  %-12s ok    %d lines' % (r['id'], len(out)))

    import datetime
    body = ''.join('    %s: %s,\n' % (json.dumps(k), json.dumps(live[k]))
                   for k in sorted(live))
    held_body = ''.join('    %s: %s,\n' % (json.dumps(k), json.dumps(held[k]))
                        for k in sorted(held))
    io.open(OUT, 'w', encoding='utf-8').write(
        HEAD % (len(standing), datetime.date.today().isoformat())
        + body + TAIL % held_body)

    print('\nwrote js/machine-sw.js: %d live, %d held' % (len(live), len(held)))
    r = subprocess.run(['node', '--check', OUT], capture_output=True, text=True)
    if r.returncode:
        sys.exit('machine-sw.js does not parse:\n' + r.stderr)
    print('parses')
    return 0


sys.exit(main())
