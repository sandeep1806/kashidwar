#!/usr/bin/env python3
"""Regional text that has fallen behind its English source.

The content review edits English and Hindi; the 11 regional locales are translated in
separate catch-up passes. This lists every regional string whose English source changed
in a commit after the regional text was last changed, using git history (committed state
only) and one reference locale (default ta: all regional files are updated together).

Covers place/festival/project/food entries (content/i18n/entries/<L>.json), guide and
blog translations (content/guides/i18n/<L>.json, per title/fact/section/FAQ) and visitor
sections (content/details/<L>.json). Read-only; exit code 0 whatever it finds.

Usage: python3 scripts/stale-i18n.py [--locale ta] [--markdown]
"""
import argparse, glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN_FILES = {k: f"content/{k}.json" for k in ("places", "festivals", "projects", "food")}
# Fields a regional entry translates; everything else (ids, coordinates, sources…) is shared.
SKIP = {"i18n", "names", "sources", "id", "lat", "lng", "image", "faith", "placeIds", "months", "coordsVerified",
        "type", "organizer", "verified", "status", "agency", "timeline", "lastVerified", "milestones", "progress", "cost"}


def git(*args):
    return subprocess.run(["git", "-C", ROOT, *args], capture_output=True, text=True).stdout


def show(commit, path):
    out = subprocess.run(["git", "-C", ROOT, "show", f"{commit}:{path}"], capture_output=True, text=True)
    try:
        return json.loads(out.stdout) if out.returncode == 0 else None
    except json.JSONDecodeError:
        return None


def commits(path):
    return git("log", "--reverse", "--format=%H", "--", path).split()


def flat(o, pre=""):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from flat(v, f"{pre}|{k}" if pre else k)
    elif isinstance(o, list):
        yield pre, json.dumps(o, ensure_ascii=False)
    else:
        yield pre, o


def last_changed(path, keys_of):
    """{key: commit in which the value at key last changed} over the file's history."""
    last, prev = {}, {}
    for c in commits(path):
        cur = keys_of(show(c, path) or {})
        for k, v in cur.items():
            if prev.get(k) != v:
                last[k] = c
        prev = cur
    return last


def entries(L):
    def regional(t):
        return {k: v for kind, ents in t.items() if kind != "itineraries" and isinstance(ents, dict)
                for id_, e in ents.items() for k, v in flat(e, f"{kind}|{id_}")}

    def english(data):
        idx = {}
        for kind, arr in data.items():
            for e in arr or []:
                for k, v in flat({x: y for x, y in e.items() if x not in SKIP}):
                    idx[f"{kind}|{e['id']}|{k}"] = v
        return idx

    last = last_changed(f"content/i18n/entries/{L}.json", regional)
    now = english({k: json.load(open(os.path.join(ROOT, p))) for k, p in EN_FILES.items()})
    cache, stale = {}, []
    for k, c in last.items():
        if k not in now:
            continue
        if c not in cache:
            cache[c] = english({kind: show(c, p) for kind, p in EN_FILES.items()})
        then = cache[c].get(k)
        if then is not None and then != now[k]:
            stale.append(k)
    return sorted(stale)


def guides(L):
    def regional(t):
        out = {}
        for slug, v in t.items():
            for k in ("title", "description", "lead"):
                out[(slug, k)] = v.get(k)
            for name, arr in (("fact", v.get("facts", [])), ("section", v.get("sections", [])), ("faq", v.get("faq", []))):
                for i, x in enumerate(arr):
                    out[(slug, f"{name} {i + 1}")] = json.dumps(x, ensure_ascii=False)
        return out

    def english(g):
        s = g["slug"]
        out = {(s, "title"): g["title_en"], (s, "description"): g["description_en"], (s, "lead"): g["lead_en"]}
        for i, f in enumerate(g.get("facts", [])):
            out[(s, f"fact {i + 1}")] = (f["label_en"], f["value_en"])
        for i, x in enumerate(g["sections"]):
            out[(s, f"section {i + 1}")] = (x["heading_en"], x["body_en"], x.get("list_en", []))
        for i, f in enumerate(g["faq"]):
            out[(s, f"faq {i + 1}")] = (f["q_en"], f["a_en"])
        return out

    files = {}
    for f in glob.glob(os.path.join(ROOT, "content/guides/*.json")) + glob.glob(os.path.join(ROOT, "content/blog/*.json")):
        if not f.endswith("calendar.json"):
            files[json.load(open(f))["slug"]] = os.path.relpath(f, ROOT)
    last = last_changed(f"content/guides/i18n/{L}.json", regional)
    current = {slug: english(json.load(open(os.path.join(ROOT, p)))) for slug, p in files.items()}
    cache, stale = {}, {}
    for (slug, k), c in last.items():
        if slug not in files:
            continue
        if (c, slug) not in cache:
            g = show(c, files[slug])
            cache[(c, slug)] = english(g) if g else {}
        then, now = cache[(c, slug)].get((slug, k)), current[slug].get((slug, k))
        if then is not None and now is not None and then != now:
            stale.setdefault(slug, []).append(k)
    # Parts the translation does not have at all (a new section or FAQ) fall back to English on the page.
    tr = json.load(open(os.path.join(ROOT, f"content/guides/i18n/{L}.json")))
    for slug, keys in current.items():
        if slug not in tr:
            stale.setdefault(slug, []).append("not translated")
            continue
        t = tr[slug]
        for i, x in enumerate(json.load(open(os.path.join(ROOT, files[slug])))["sections"]):
            ts = t["sections"][i] if i < len(t["sections"]) else None
            if not ts or len(ts.get("body", [])) != len(x["body_en"]) or len(ts.get("list", []) or []) != len(x.get("list_en", []) or []):
                stale.setdefault(slug, []).append(f"section {i + 1} (shape)")
    return {s: sorted(set(v)) for s, v in sorted(stale.items())}


def details(L):
    path = f"content/details/{L}.json"
    if not os.path.exists(os.path.join(ROOT, path)):
        return []
    last = last_changed(path, lambda t: {(kind, id_, i): json.dumps(s, ensure_ascii=False)
                                         for kind, ents in t.items() if isinstance(ents, dict)
                                         for id_, secs in ents.items() for i, s in enumerate(secs)})
    en = json.load(open(os.path.join(ROOT, "content/details/en.json")))
    cache, stale = {}, []
    for (kind, id_, i), c in last.items():
        if c not in cache:
            cache[c] = show(c, "content/details/en.json") or {}
        try:
            if cache[c][kind][id_][i] != en[kind][id_][i]:
                stale.append(f"{kind}|{id_}|section {i + 1}")
        except (KeyError, IndexError, TypeError):
            continue
    reg = json.load(open(os.path.join(ROOT, path)))
    for kind, ents in en.items():
        if isinstance(ents, dict):
            for id_, secs in ents.items():
                if len(reg.get(kind, {}).get(id_, [])) != len(secs):
                    stale.append(f"{kind}|{id_}|section count")
    return sorted(set(stale))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--locale", default="ta")
    ap.add_argument("--markdown", action="store_true", help="a pull-request section; prints nothing when all is current")
    a = ap.parse_args()
    e, g, d = entries(a.locale), guides(a.locale), details(a.locale)
    n = len(e) + sum(len(v) for v in g.values()) + len(d)
    if a.markdown:
        if not n:
            return
        print(f"### Regional text behind English ({n} items, reference locale {a.locale})")
        print("The English changed after these were translated; the 11 regional locales still show the old text. Ask for a regional catch-up pass.")
        for k in e:
            print(f"- entry `{k}`")
        for s, parts in g.items():
            print(f"- guide `{s}`: {', '.join(parts)}")
        for k in d:
            print(f"- details `{k}`")
        return
    print(f"{n} regional items behind English (reference {a.locale})")
    for k in e:
        print("  entry  ", k)
    for s, parts in g.items():
        print("  guide  ", s, parts)
    for k in d:
        print("  details", k)


if __name__ == "__main__":
    sys.exit(main())
