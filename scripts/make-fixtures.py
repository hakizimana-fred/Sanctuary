#!/usr/bin/env python3
"""Generates tiny EPUB/PDF/MD fixtures for the smoke test. Usage: make-fixtures.py <out-dir>"""
import sys, zipfile, os
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
z = zipfile.ZipFile(f"{out}/test.epub", "w")
z.writestr("mimetype", "application/epub+zip")
z.writestr("META-INF/container.xml", '<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>')
z.writestr("OEBPS/content.opf", '<package><metadata><dc:title>Test Epub on Grace</dc:title><dc:creator>A. Author</dc:creator></metadata><manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/></spine></package>')
z.writestr("OEBPS/c1.xhtml", "<html><body><h1>Grace</h1><p>Grace is the unmerited favour of God toward humanity, a theme developed at length by Augustine in his controversy with Pelagius over free will.</p><p>Justification by faith was central to the Reformation.</p></body></html>")
z.close()
content = b"BT /F1 14 Tf 72 720 Td (Eschatology concerns the last things, including resurrection and final judgment.) Tj ET"
objs = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream", b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
pdf = b"%PDF-1.4\n"; offs = []
for i, o in enumerate(objs):
    offs.append(len(pdf)); pdf += b"%d 0 obj\n" % (i + 1) + o + b"\nendobj\n"
x = len(pdf); pdf += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)
for o in offs: pdf += b"%010d 00000 n \n" % o
pdf += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF" % (len(objs) + 1, x)
open(f"{out}/test.pdf", "wb").write(pdf)
open(f"{out}/test.md", "w").write("# Notes on Sanctification\n\nSanctification is the lifelong process of being made holy.\n\nIt differs across traditions.")
