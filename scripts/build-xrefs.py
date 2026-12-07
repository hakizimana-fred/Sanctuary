#!/usr/bin/env python3
"""Compacts the OpenBible.info cross-reference data (https://www.openbible.info/labs/cross-references/, CC-BY; compiled mainly from the
public-domain Treasury of Scripture Knowledge) into resources/xrefs/openbible.tsv: numeric book ids, best-voted 10 targets per verse.
Usage: build-xrefs.py <cross_references.txt> <out.tsv>"""
import sys, collections
ORDER = "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split()
B = {a: i + 1 for i, a in enumerate(ORDER)}; assert len(B) == 66
def p(s):
    b, c, v = s.split("."); return B[b], int(c), int(v)
per = collections.defaultdict(list)
for line in open(sys.argv[1], encoding="utf8").read().splitlines()[1:]:
    f, t, votes = line.split("\t"); a, *rest = t.split("-")
    try: fb, fc, fv = p(f); tb, tc, tv = p(a); te = p(rest[0]) if rest else None
    except Exception: continue
    end = te[2] if te and te[0] == tb and te[1] == tc else tv
    if int(votes) > 0: per[(fb, fc, fv)].append((int(votes), tb, tc, tv, end))
n = 0
with open(sys.argv[2], "w") as o:
    for k in sorted(per):
        for votes, tb, tc, tv, end in sorted(per[k], reverse=True)[:10]: o.write(f"{k[0]}\t{k[1]}\t{k[2]}\t{tb}\t{tc}\t{tv}\t{end}\t{votes}\n"); n += 1
print(n, "links")
