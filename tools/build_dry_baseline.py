#!/usr/bin/env python3
"""Build the dry-spell baseline that fetch_live_alerts.py compares against.

Why this file exists (2026-12-27, Pradeep). The dry-spell trigger used to be
a flat 10 consecutive days for every district on every date. Karamoja's rains
run April to August, so November to March is the dry season by definition and
a flat trigger fires through all of it. Measured over 2015 to 2025, a Kotido
day in December sits inside a 10+ day dry run 51% of the time; in January 69%
and February 73%. The board was warning about ordinary weather for a third of
the year, which is worse than silence because it teaches a presenter to stop
reading the board.

So a dry spell is now news only when it is long FOR THE DATE. For every
district and every day of the year this writes the median and the 90th
percentile of the dry run ending on that date, pooled from an 11-year archive
over a 15-day window centred on the date (165 samples a point, so the
percentile is stable where a single calendar day would be noise).

Run by hand when the window needs extending. It is not wired into the daily
job: the climate normals do not move day to day, and a live job should not
depend on a second API.

    python3 tools/build_dry_baseline.py
"""

import json, sys, time, urllib.request, datetime, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'dry_baseline.json')

YEARS = ('2015-01-01', '2025-12-31')
WINDOW = 7            # days either side of the date, so 15 days pooled
DRY_DAY_MM = 1.0      # must match THRESHOLDS['dry_day_mm']

DISTRICTS = [
    ('kotido',        3.0283, 34.1331),
    ('kaabong',       3.5126, 34.1331),
    ('moroto',        2.5272, 34.6667),
    ('napak',         2.3500, 34.2500),
    ('amudat',        1.9500, 34.9500),
    ('nabilatuk',     2.0500, 34.5500),
    ('nakapiripirit', 1.9167, 34.7000),
    ('abim',          2.7069, 33.6761),
    ('karenga',       3.7500, 33.7500),
]

def archive(lat, lon):
    url = ('https://archive-api.open-meteo.com/v1/archive'
           '?latitude=%.4f&longitude=%.4f&start_date=%s&end_date=%s'
           '&daily=precipitation_sum&timezone=Africa%%2FKampala'
           % (lat, lon, YEARS[0], YEARS[1]))
    with urllib.request.urlopen(url, timeout=90) as r:
        d = json.loads(r.read().decode('utf8'))
    days = d['daily']
    mm = [0.0 if v is None else float(v) for v in days['precipitation_sum']]
    return list(zip(days['time'], mm))

def runs_by_date(rows):
    """For every observed day, the length of the dry run ending on it."""
    out, run = {}, 0
    for dt, v in rows:
        run = run + 1 if v < DRY_DAY_MM else 0
        out[dt] = run
    return out

def md_keys():
    """Every month-day, 29 February included."""
    d, out = datetime.date(2016, 1, 1), []
    while d.year == 2016:
        out.append(d.strftime('%m-%d'))
        d += datetime.timedelta(days=1)
    return out

def pct(sorted_vals, p):
    if not sorted_vals: return 0
    i = int(round((len(sorted_vals) - 1) * p))
    return sorted_vals[i]

def main():
    keys = md_keys()
    # month-day -> the month-days inside the window, so a date's pool is
    # found by lookup instead of parsing every observation again.
    idx = {k: i for i, k in enumerate(keys)}
    out = {}
    for name, lat, lon in DISTRICTS:
        rows = archive(lat, lon)
        runs = runs_by_date(rows)
        pool = {k: [] for k in keys}
        for dt, run in runs.items():
            md = dt[5:]
            if md not in idx:      # a leap day in a year the window skips
                continue
            c = idx[md]
            for off in range(-WINDOW, WINDOW + 1):
                pool[keys[(c + off) % len(keys)]].append(run)
        med, p90 = {}, {}
        for k in keys:
            v = sorted(pool[k])
            med[k] = pct(v, 0.50)
            p90[k] = pct(v, 0.90)
        out[name] = {'median': med, 'p90': p90}
        print('%-14s %4d days of archive, Dec 26 median %2d, p90 %2d'
              % (name, len(rows), med['12-26'], p90['12-26']))
        time.sleep(1)
    with open(OUT, 'w') as f:
        json.dump({'built': datetime.date.today().isoformat(),
                   'years': list(YEARS), 'window_days': WINDOW,
                   'dry_day_mm': DRY_DAY_MM,
                   'source': 'Open-Meteo historical reanalysis',
                   'districts': out}, f, separators=(',', ':'), sort_keys=True)
    print('wrote %s (%d KB)' % (OUT, os.path.getsize(OUT) // 1024))
    return 0

if __name__ == '__main__':
    sys.exit(main())
