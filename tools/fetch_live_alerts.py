#!/usr/bin/env python3
"""Fetch live conditions for Karamoja and rewrite the generated block in data.js.

Runs daily from .github/workflows/update-alerts.yml. Three keyless sources:

  Open-Meteo    observed daily rain for the last 30 days and a 16-day forecast,
                per district, which is what the dry-spell and heavy-rain
                thresholds below are measured against.
  ReliefWeb     Uganda reports from the last 14 days that mention Karamoja and
                one of drought, flood, food security or response.
  NOAA CPC      the Oceanic Nino Index, for the current El Nino / La Nina state.

WHAT THIS DOES NOT DO. It does not write prose. Every generated reading comes
from a fixed template with numbers slotted in, because the copy gates are
strict (24 words, two sentences, no repeat of a headline word) and a sentence
assembled loosely will fail them. The templates below were each run through
tools/check_copy.py before being committed.

Nor does it trust itself. The whole standing list, generated and manual, is
staged as JSON and put through tools/check_copy.py BEFORE anything is written.
A generated reading that fails a gate is dropped and reported, never shipped.
Nothing can reach the app without passing the same 34 checks a hand-written
reading passes.

A source that is down does not empty its alerts: the previous run's entries for
that source are carried forward, so a network blip cannot silently blank the
board. Same for ngk: a speaker-verified translation is carried forward by id.

    python3 tools/fetch_live_alerts.py            # write if anything changed
    python3 tools/fetch_live_alerts.py --dry-run  # report, write nothing
"""
import datetime, json, os, re, subprocess, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'js', 'data.js')
MACHINE = os.path.join(ROOT, 'js', 'machine-ngk.js')
GATE = os.path.join(ROOT, 'tools', 'check_copy.py')
START = '/* ===== LIVE ALERTS: GENERATED, DO NOT EDIT BY HAND ====='
END = '/* ===== END LIVE ALERTS ===== */'
DRY = '--dry-run' in sys.argv
TIMEOUT = 45

# Machine Ngakarimojong is OFF (2026-12-27, Pradeep). Sunbird's Karamojong
# scored 1 clear hit and 11 misses against Gordon's own 15 workshop terms
# (notes/api-vs-gordon-wordlist.md), and js/board.js no longer reads
# MACHINE_NGK, so translating here would call a paid API to write a file
# nothing displays. The key had also been returning 401 on every run since
# at least 21 Dec, which left the Kotido line saying 10 days while the
# English said 20.
#
# Flip this back to True the day the vocabulary is good enough, or point
# translate() at a better model. Nothing else has to change: a speaker's
# ngk on a standing reading has always won over the machine, and still
# does. Kiswahili is unaffected; it was never written from here.
MACHINE_NGK = False

# ---------------------------------------------------------------- thresholds
# Every number the script decides on lives here. Changing a trigger is a change
# to this dict, never to the logic below it.
THRESHOLDS = {
    'dry_spell_days': 10,        # consecutive days under dry_day_mm
    'dry_day_mm': 1.0,           # a day under this much rain counts as dry
    'observed_days': 30,         # how far back the dry-spell window looks
    'heavy_day_mm': 50.0,        # one day of rain at or above this is heavy
    'heavy_3day_mm': 100.0,      # three consecutive days totalling this
    'forecast_days': 16,         # Open-Meteo's free forecast horizon
    'reliefweb_days': 14,        # how recent a report has to be
    'oni_threshold': 0.5,        # ONI at or past this names an ENSO state
}

# Open-Meteo needs coordinates and the app's district records carry none, so the
# centroids live here rather than in data.js, which is the app's own shape.
# ---------------------------------------------------------------- baseline
# A dry spell is news only when it is long FOR THE DATE. Karamoja's rains run
# April to August, so a flat trigger fires through the whole of November to
# March: measured over 2015 to 2025, a Kotido day in December sits inside a
# 10+ day dry run 51% of the time, in January 69%, in February 73%. The board
# was warning about ordinary weather for a third of the year, which is worse
# than silence because it teaches a presenter to stop reading the board.
#
# tools/dry_baseline.json holds, per district and per day of the year, the
# median and the 90th percentile of the dry run ending on that date. A spell
# has to clear BOTH the old floor and that date's p90. Against the same 11
# years this takes firing days from 24.7% to 8.4%, about 3.5 spells a district
# a year, spread across the calendar instead of piled into the dry season, and
# it still catches the real ones: 61 days in March 2015, 54 in January 2017,
# and the 10-day gaps mid-rains that matter to a crop.
#
# Rebuild it with tools/build_dry_baseline.py. It is read once here, not
# fetched: climate normals do not move day to day and the daily job should
# not depend on a second API. (2026-12-27, Pradeep.)
BASELINE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                             'dry_baseline.json')

def load_baseline():
    with open(BASELINE_PATH) as f:
        return json.load(f)

DISTRICTS = [
    ('kotido',        'Kotido',        3.0283, 34.1331),
    ('kaabong',       'Kaabong',       3.5126, 34.1331),
    ('moroto',        'Moroto',        2.5272, 34.6667),
    ('napak',         'Napak',         2.3500, 34.2500),
    ('amudat',        'Amudat',        1.9500, 34.9500),
    ('nabilatuk',     'Nabilatuk',     2.0500, 34.5500),
    ('nakapiripirit', 'Nakapiripirit', 1.9167, 34.7000),
    ('abim',          'Abim',          2.7069, 33.6761),
    ('karenga',       'Karenga',       3.7500, 33.7500),
]

def get(url, as_json=True):
    req = urllib.request.Request(url, headers={'User-Agent': 'XylemRadio/1.0'})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        raw = r.read().decode('utf8', 'replace')
    return json.loads(raw) if as_json else raw

def today():
    return datetime.date.today()

def iso_now():
    return datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


# ------------------------------------------------------------------- sources

def open_meteo(lat, lon):
    """Observed daily rain for the past window plus the forecast, in mm."""
    past = THRESHOLDS['observed_days']
    url = ('https://api.open-meteo.com/v1/forecast'
           '?latitude=%.4f&longitude=%.4f&daily=precipitation_sum'
           '&past_days=%d&forecast_days=%d&timezone=Africa%%2FKampala'
           % (lat, lon, past, THRESHOLDS['forecast_days']))
    d = get(url)
    days = d.get('daily', {})
    dates = days.get('time') or []
    mm = [0.0 if v is None else float(v) for v in (days.get('precipitation_sum') or [])]
    rows = list(zip(dates, mm))
    cut = today().isoformat()
    observed = [(dt, v) for dt, v in rows if dt < cut]
    forecast = [(dt, v) for dt, v in rows if dt >= cut]
    return observed, forecast

def reliefweb():
    """Uganda reports from the last N days that are about Karamoja.

    v1 was decommissioned and v2 refuses an unregistered caller outright:
    "You are not using an approved appname." So this source is free but no
    longer keyless. Request one at https://apidoc.reliefweb.int/#appname and
    put it in RELIEFWEB_APPNAME. Without it the source is skipped by name in
    the run log, rather than failing quietly or pretending there is nothing
    to report.
    """
    app = os.environ.get('RELIEFWEB_APPNAME')
    if not app:
        raise RuntimeError('RELIEFWEB_APPNAME is not set; request one from ReliefWeb')
    since = (today() - datetime.timedelta(days=THRESHOLDS['reliefweb_days'])).isoformat()
    body = {
        'appname': app,
        'profile': 'list',
        'limit': 20,
        'sort': ['date.created:desc'],
        'fields': {'include': ['title', 'date.created', 'source.shortname', 'url']},
        'filter': {'operator': 'AND', 'conditions': [
            {'field': 'country.iso3', 'value': 'uga'},
            {'field': 'date.created', 'value': {'from': since + 'T00:00:00+00:00'}},
        ]},
        'query': {'value': 'Karamoja AND (drought OR flood OR "food security" OR response)',
                  'operator': 'AND'},
    }
    req = urllib.request.Request(
        'https://api.reliefweb.int/v2/reports?appname=' + app,
        data=json.dumps(body).encode('utf8'),
        headers={'Content-Type': 'application/json', 'User-Agent': 'XylemRadio/1.0'})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        d = json.loads(r.read().decode('utf8', 'replace'))
    out = []
    for item in d.get('data', []):
        f = item.get('fields', {})
        src = (f.get('source') or [{}])[0].get('shortname') or 'ReliefWeb'
        out.append({'title': (f.get('title') or '').strip(),
                    'date': (f.get('date', {}).get('created') or '')[:10],
                    'org': src,
                    'url': f.get('url') or ''})
    return out

def noaa_oni():
    """Latest three-month ONI value and season label from CPC's ascii table."""
    txt = get('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt', as_json=False)
    rows = [ln.split() for ln in txt.strip().split('\n')[1:] if ln.strip()]
    rows = [r for r in rows if len(r) >= 4]
    if not rows:
        raise ValueError('no ONI rows')
    season, year, _total, anom = rows[-1][0], rows[-1][1], rows[-1][2], rows[-1][3]
    return {'season': season, 'year': year, 'oni': float(anom)}


# ----------------------------------------------------------------- templates
# Each of these was run through tools/check_copy.py before being committed.
# Numbers are slotted in; the wording never varies, because loosely assembled
# prose does not survive a 24-word body with two sentences and no repeat of a
# headline word. Change a template and re-run the gate before you trust it.

def dry_reading(did, name, days, upto, median):
    return {
        'id': 'auto-dry-' + did, 'gen': True,
        'arrived': iso_now(), 'from': upto[:7], 'to': None,
        'basis': 'recorded', 'tone': 'warning', 'cat': 'dry',
        'districts': [did],
        # Past tense, not a window. "No rain in Kotido for 20 days" reads as
        # a forecast to an English speaker, and a presenter says this sentence
        # out loud. The count is backwards: days already elapsed under the
        # threshold, up to `upto` (2026-12-27, Pradeep).
        'label': '%s has had no rain for %d days' % (name, days),
        # The count alone says nothing. A listener cannot tell whether 20 days
        # is bad, and neither could we until the baseline was measured, so the
        # body carries what normal looks like on this date. Keep it first: it
        # is the sentence that makes the number mean something.
        'body': ('Normal for this date is %d days. '
                 'Water sources and grazing thin out as this runs longer.'
                 % median),
        # Open-Meteo measures rain. It did not write this advice, and
        # crediting it was the kind of attribution error that is invisible
        # until somebody checks a number against the body that issued it.
        # Only Napak carries a 'dry'-tagged district action, so for the
        # other eight districts this line is what actually goes out; it is
        # the standing Kotido line word for word, water office included
        # (js/data.js s-dry), under the source that really wrote it.
        'act': ['Ask your local council which water points still work. '
                'Water office: 0200 907 749.',
                'Broadcast script, November 2026'],
        'src': ('Open-Meteo daily observations, %d consecutive days under %.0f mm '
                'to %s, against a 2015 to 2025 normal of %d'
                % (days, THRESHOLDS['dry_day_mm'], upto, median)),
    }

def heavy_day_reading(did, name, mm, when):
    return {
        'id': 'auto-rain-' + did, 'gen': True,
        'arrived': iso_now(), 'from': when[:7], 'to': None,
        'basis': 'started', 'tone': 'warning', 'cat': 'rain',
        'districts': [did],
        'label': 'Heavy rain expected in %s' % name,
        'body': 'Forecasts show %d mm in one day. Low ground and crossings flood first.' % round(mm),
        'act': ['Move herds off low ground and clear drains.', 'Open-Meteo'],
        'src': 'Open-Meteo forecast, %d mm on %s' % (round(mm), when),
    }

def heavy_spell_reading(did, name, mm, when):
    return {
        'id': 'auto-rain-' + did, 'gen': True,
        'arrived': iso_now(), 'from': when[:7], 'to': None,
        'basis': 'started', 'tone': 'warning', 'cat': 'rain',
        'districts': [did],
        'label': 'Heavy rain over three days in %s' % name,
        'body': 'Forecasts show %d mm across that spell. Low ground and crossings flood first.' % round(mm),
        'act': ['Move herds off low ground and clear drains.', 'Open-Meteo'],
        'src': 'Open-Meteo forecast, %d mm over three days from %s' % (round(mm), when),
    }

RW_TOPICS = [('flood', 'flood', 'rain'), ('drought', 'drought', 'dry'),
             ('food security', 'food security', 'food'), ('response', 'response', 'aid')]

def reliefweb_reading(item):
    low = item['title'].lower()
    topic, word, cat = next(((t, w, c) for t, w, c in RW_TOPICS if t in low),
                            ('response', 'response', 'aid'))
    key = re.sub(r'[^a-z0-9]+', '', low)[:16] or 'report'
    when = item['date'] or today().isoformat()
    nice = datetime.date.fromisoformat(when).strftime('%d %B').lstrip('0')
    return {
        'id': 'auto-rw-' + key, 'gen': True,
        'arrived': iso_now(), 'from': when[:7], 'to': None,
        'basis': 'recorded', 'tone': 'info', 'cat': cat,
        'label': 'New %s report for Karamoja' % word,
        'body': '%s published it on %s. Read it before planning this week.' % (item['org'], nice),
        'src': '%s via ReliefWeb, %s. %s %s' % (item['org'], when, item['title'], item['url']),
    }

def enso_reading(o):
    """The ocean reading, written as a thing to DO about the coming season.

    It used to stop at "Pacific waters are warm this season", which is a
    fact about an ocean far from here and asks nothing of anyone. A card
    that reports a condition and names no act is one a presenter has to
    invent an ending for on air. So the headline carries what it means
    here, the body carries the figure and what years like it did, and the
    act carries the precaution plus a number to ring.

    The NAME still sits in the body and never the headline, per the
    standing rule: a headline has to land on its own, and El Nino is a
    handle the listener hears from government radio and the sub-county, so
    dropping it would leave them unable to tie this to what everyone else
    is calling it.
    """
    warm = o['oni'] >= THRESHOLDS['oni_threshold']
    strong = abs(o['oni']) >= 1.5
    if warm:
        label = 'Heavy rain is likely into early 2027'
        body = ('A%s El Nino, at plus %.2f. Low ground and crossings flood first.'
                % (' strong' if strong else '', o['oni']))
        # Fire and Rescue, because the precaution here is drains and roofs
        # and what goes wrong is water. The numbers were supplied by
        # Pradeep on 2026-12-14; this script never looks one up.
        act = ['Clear drains and check roofs now. Fire and rescue: 0800 121 222.',
               'Uganda Fire and Rescue Services']
    else:
        label = 'Rain may fall short into early 2027'
        body = ('A%s La Nina, at minus %.2f. Thin rain here means thin pasture.'
                % (' strong' if strong else '', abs(o['oni'])))
        act = ['Save water now and plan for less pasture. Water office: 0200 907 749.',
               'Karamoja water and sanitation office, Moroto']
    return {
        'id': 'auto-enso', 'gen': True,
        'arrived': iso_now(), 'from': today().isoformat()[:7], 'to': None,
        'basis': 'recorded',
        # A reading that tells someone to clear a drain is not an FYI. The
        # tone follows the strength: a strong event earns the warning
        # colour, a borderline one stays informational.
        'tone': 'warning' if strong else 'info',
        'cat': 'season',
        'label': label, 'body': body, 'act': act,
        'src': 'NOAA CPC Oceanic Nino Index, %s %s' % (o['season'], o['year']),
    }

# ------------------------------------------------------------------ detection

def longest_dry_run(observed):
    """Length of the dry run ENDING at the latest observation, and its date."""
    run, upto = 0, None
    for dt, mm in reversed(observed):
        if mm < THRESHOLDS['dry_day_mm']:
            run += 1
            upto = upto or dt
        else:
            break
    return run, (upto or (observed[-1][0] if observed else today().isoformat()))

def heavy_in_forecast(forecast):
    """(kind, mm, date) for the worst trigger in the forecast, or None."""
    for dt, mm in forecast:
        if mm >= THRESHOLDS['heavy_day_mm']:
            return ('day', mm, dt)
    for i in range(len(forecast) - 2):
        tot = sum(v for _, v in forecast[i:i + 3])
        if tot >= THRESHOLDS['heavy_3day_mm']:
            return ('spell', tot, forecast[i][0])
    return None


# ------------------------------------------------------- read / gate / write

def load_standing():
    js = ("global.window={};require(%r);"
          "console.log(JSON.stringify(global.window.KARAMOJA.timeline.standing));" % DATA)
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if r.returncode:
        sys.exit('could not read data.js:\n' + r.stderr)
    return json.loads(r.stdout)

def gate(rows):
    """Run every reading through the copy gates. Returns the failing ids."""
    tmp = os.path.join(ROOT, '.staged-readings.json')
    json.dump(rows, open(tmp, 'w'), ensure_ascii=False)
    try:
        r = subprocess.run([sys.executable, GATE, '--staged', tmp, '--json'],
                           capture_output=True, text=True)
        try:
            fails = json.loads(r.stdout or '[]')
        except ValueError:
            sys.exit('gate produced unreadable output:\n' + r.stdout + r.stderr)
    finally:
        os.path.exists(tmp) and os.remove(tmp)
    bad = {}
    for f in fails:
        m = re.search(r'\[([^\]]+)\]', f.get('where', ''))
        if m:
            bad.setdefault(m.group(1), []).append('gate %s: %s' % (f['gate'], f['why']))
    return bad

def js_entry(r):
    order = ['id', 'gen', 'fetched', 'arrived', 'from', 'to', 'basis', 'tone',
             'cat', 'districts', 'reading', 'short', 'label', 'body', 'act',
             'ngk', 'src']
    parts = []
    for k in order:
        if k not in r:
            continue
        # `to: null` is meaningful: it says the reading has no end date yet,
        # which is not the same as nobody having considered one. Every other
        # empty key is simply left out.
        if r[k] is None:
            if k == 'to':
                parts.append('to: null')
            continue
        parts.append('%s: %s' % (k, json.dumps(r[k], ensure_ascii=False)))
    return '      { ' + ',\n        '.join(parts) + ' },'

def write_block(entries):
    """Replace everything between the two markers. Nothing outside moves.

    The one subtlety is the comma. The generated entries are array elements,
    so the LAST manual reading above them needs a trailing comma when the
    block has content and must not have one when it is empty. The manual
    reading itself is not edited; only that character is managed, and only
    because an array cannot be written correctly without it.
    """
    src = open(DATA, encoding='utf8').read()
    i, j = src.index(START), src.index(END)
    marker_end = src.index('*/', i) + 2
    comment = src[i:marker_end]
    head = src[:i].rstrip()
    if entries and head.endswith('}'):
        head += ','
    elif not entries and head.endswith('},'):
        head = head[:-1]
    head += '\n\n      '
    body = ('\n\n' + '\n'.join(js_entry(e) for e in entries) + '\n\n      ') if entries else '\n      '
    open(DATA, 'w', encoding='utf8').write(head + comment + body + src[j:])


# ------------------------------------------------------------- Ngakarimojong

def translate(text):
    """Sunbird Sunflower, English to Karamojong. Key from the environment only."""
    key = os.environ.get('SUNBIRD_API_KEY')
    if not key:
        return None
    req = urllib.request.Request(
        'https://api.sunbird.ai/tasks/translate',
        data=json.dumps({'source_language': 'eng', 'target_language': 'kdj',
                         'text': text}).encode('utf8'),
        headers={'Authorization': 'Bearer ' + key,
                 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            d = json.loads(r.read().decode('utf8', 'replace'))
        return (d.get('output') or {}).get('translated_text')
    except Exception as e:
        print('  translate failed: %s' % e)
        return None

def message_lines(r):
    place = ('Across Karamoja, Uganda' if not r.get('districts')
             else r['districts'][0].title() + ', Uganda')
    lines = [r['label'], place, r['body']]
    if r.get('act'):
        lines.append(r['act'][0])
    return '\n'.join(lines)

def apply_glossary(english, karamojong):
    js = ("global.window={};require(%r);"
          "const g=global.window.NGAKARIMOJONG.applyGlossary(%s,%s);"
          "console.log(JSON.stringify({text:g.text,ok:g.ok}));"
          % (os.path.join(ROOT, 'js', 'ngakarimojong.js'),
             json.dumps(english), json.dumps(karamojong)))
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if r.returncode:
        return None
    return json.loads(r.stdout)

def read_machine():
    js = ("global.window={};require(%r);console.log(JSON.stringify("
          "{live:global.window.MACHINE_NGK||{},held:global.window.MACHINE_NGK_HELD||{}}));"
          % MACHINE)
    r = subprocess.run(['node', '-e', js], capture_output=True, text=True)
    if r.returncode:
        return {'live': {}, 'held': {}}
    return json.loads(r.stdout)

def write_machine(live, held):
    src = open(MACHINE, encoding='utf8').read()
    head = src.split('window.MACHINE_NGK = {')[0]
    def block(d):
        return '\n'.join('    %s: %s,' % (json.dumps(k), json.dumps(v, ensure_ascii=False))
                         for k, v in sorted(d.items())).rstrip(',')
    out = (head + 'window.MACHINE_NGK = {\n' + block(live) + '\n  };\n\n'
           '  /* Held back: these failed a gate in ngakarimojong.js, so\n'
           '     machineText() does not see them and their cards fall back to\n'
           '     English with the glossary rail. Nothing reads this object. */\n'
           '  window.MACHINE_NGK_HELD = {\n' + block(held) + '\n  };\n}());\n')
    open(MACHINE, 'w', encoding='utf8').write(out)


# -------------------------------------------------------------------- main

def main():
    # Hard failure, before anything is written. A missing or unreadable
    # baseline must not quietly fall back to the flat trigger: that would put
    # the dry season back on the board with nothing in the log to say so.
    baseline = load_baseline()
    print('dry baseline built %s from %s to %s'
          % (baseline['built'], baseline['years'][0], baseline['years'][1]))

    standing = load_standing()
    manual = [r for r in standing if not r.get('gen')]
    previous = {r['id']: r for r in standing if r.get('gen')}
    print('%d manual readings, %d generated from the last run'
          % (len(manual), len(previous)))

    fresh, failed_sources = [], []

    # --- Open-Meteo, per district -----------------------------------------
    for did, name, lat, lon in DISTRICTS:
        try:
            observed, forecast = open_meteo(lat, lon)
        except Exception as e:
            failed_sources.append('open-meteo/%s (%s)' % (did, e))
            fresh += [r for k, r in previous.items() if k.endswith('-' + did)]
            continue
        run, upto = longest_dry_run(observed)
        norm = baseline['districts'].get(did, {})
        md = upto[5:]
        usual = norm.get('median', {}).get(md)
        unusual = norm.get('p90', {}).get(md)
        # Both tests, not either. The floor keeps a 3-day gap out of the board
        # in a month whose normal is 2; the p90 keeps the dry season out.
        if (run >= THRESHOLDS['dry_spell_days'] and unusual is not None
                and run >= unusual):
            fresh.append(dry_reading(did, name, run, upto, usual))
        heavy = heavy_in_forecast(forecast)
        if heavy:
            kind, mm, when = heavy
            fresh.append((heavy_day_reading if kind == 'day' else heavy_spell_reading)
                         (did, name, mm, when))

    # --- ReliefWeb ---------------------------------------------------------
    try:
        seen = set()
        for item in reliefweb():
            r = reliefweb_reading(item)
            if r['id'] not in seen:
                seen.add(r['id'])
                fresh.append(r)
    except Exception as e:
        failed_sources.append('reliefweb (%s)' % e)
        fresh += [r for k, r in previous.items() if k.startswith('auto-rw-')]

    # --- NOAA CPC ----------------------------------------------------------
    try:
        o = noaa_oni()
        if abs(o['oni']) >= THRESHOLDS['oni_threshold']:
            fresh.append(enso_reading(o))
    except Exception as e:
        failed_sources.append('noaa-cpc (%s)' % e)
        fresh += [r for k, r in previous.items() if k == 'auto-enso']

    for s in failed_sources:
        print('  SOURCE DOWN, carried forward: %s' % s)

    # A down source is not a normal day, and until 2026-12-27 it read as
    # one. reliefweb had been down on every single run since the pipeline
    # shipped, because RELIEFWEB_APPNAME was never set, and every run
    # still reported success. Carrying a source forward keeps the board
    # current, which is right; reporting that as a clean run is not. The
    # script still writes and the workflow still commits, so the board
    # does not go stale while this is red. Only the exit code changes.
    status = 3 if failed_sources else 0

    # A speaker's Ngakarimojong outlives the reading it was written for, and
    # so does the moment the reading first landed. Until 2026-12-27 every
    # builder stamped 'arrived': iso_now() and nothing carried the old value
    # back, so a reading that had stood for eleven days was restamped with
    # today's date every morning. The board sorts by `arrived` and isNew()
    # reads it, so every generated reading sat permanently at the top wearing
    # a permanent New badge: the Kotido dry spell read as though it had landed
    # that morning when it had been counting up since 17 Dec. `fetched` is the
    # field that means "as of now". `arrived` means "first seen", and only one
    # of the two may move.
    for r in fresh:
        old = previous.get(r['id'])
        if old and old.get('ngk'):
            r['ngk'] = old['ngk']
        if old and old.get('arrived'):
            r['arrived'] = old['arrived']
        r['fetched'] = iso_now()

    # --- the gate, before anything is written ------------------------------
    bad = gate(manual + fresh)
    if any(i in bad for i in [r['id'] for r in manual]):
        sys.exit('a MANUAL reading fails the copy gates; fix it before running this')
    kept = [r for r in fresh if r['id'] not in bad]
    for r in fresh:
        if r['id'] in bad:
            print('  DROPPED %s: %s' % (r['id'], '; '.join(bad[r['id']])))
    print('%d generated readings pass the gates, %d dropped'
          % (len(kept), len(fresh) - len(kept)))

    before = {k: (v.get('label'), v.get('body')) for k, v in previous.items()}
    after = {r['id']: (r['label'], r['body']) for r in kept}
    changed = sorted(set(after) - set(before)) + \
              sorted(k for k in set(after) & set(before) if after[k] != before[k])
    gone = sorted(set(before) - set(after))
    if not changed and not gone:
        print('nothing changed')
        return status
    print('new or changed: %s' % (', '.join(changed) or 'none'))
    print('no longer standing: %s' % (', '.join(gone) or 'none'))

    if DRY:
        print('dry run, nothing written')
        return status

    write_block(sorted(kept, key=lambda r: r['id']))
    r = subprocess.run(['node', '--check', DATA], capture_output=True, text=True)
    if r.returncode:
        sys.exit('generated data.js does not parse:\n' + r.stderr)

    m = read_machine()
    live, held = m['live'], m['held']
    for i in list(live) + list(held):
        if i.startswith('auto-') and i not in after:
            live.pop(i, None); held.pop(i, None)
    if not MACHINE_NGK:
        print('  machine Ngakarimojong is off; no translation attempted')
    for rid in (changed if MACHINE_NGK else []):
        r = next(x for x in kept if x['id'] == rid)
        if r.get('ngk'):
            continue
        ka = translate(message_lines(r))
        if not ka:
            continue
        g = apply_glossary(message_lines(r), ka)
        if not g:
            continue
        (live if g['ok'] else held)[rid] = g['text']
        print('  translated %s%s' % (rid, '' if g['ok'] else ' (held, failed a gate)'))
    write_machine(live, held)
    print('wrote js/data.js and js/machine-ngk.js')
    return status

sys.exit(main())
