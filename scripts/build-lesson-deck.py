#!/usr/bin/env python3
"""Build a PowerPoint deck for one NTSS lesson from the lesson data.

Stage 5 of the master prompt, as the user asked for it: instead of an mp4, a
.pptx where every step is a slide. Everything is a native, editable object —
text boxes, rounded rectangles, rotated rectangles — no bitmaps.

The lesson data is the single source: run with a lesson id and it reads the
same window.VL_LESSONS table the site renders, so the deck cannot drift from
the page. Arabic first, right-to-left, the site's own palette and terms.

Usage:
  node -e '<extract lesson to JSON>'   (see build-lesson-deck.md)
  python3 scripts/build-lesson-deck.py --lesson-json /tmp/ai-transform.json \
      --out /downloads/NTSS-ai-transform.pptx
"""

import argparse
import json
import re
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

# --- the site's palette, read from design/tokens.css -------------------------
TEAL = RGBColor(0x11, 0x6B, 0x65)
TEAL_900 = RGBColor(0x0B, 0x4A, 0x46)
TURQ_100 = RGBColor(0xDF, 0xF3, 0xF1)
GOLD = RGBColor(0xD9, 0xB8, 0x00)
INK = RGBColor(0x17, 0x2E, 0x2C)
INK_2 = RGBColor(0x2A, 0x47, 0x44)
INK_3 = RGBColor(0x4C, 0x68, 0x64)
SURFACE = RGBColor(0xFF, 0xFF, 0xFF)
SURFACE_2 = RGBColor(0xF5, 0xF8, 0xF7)
SURFACE_3 = RGBColor(0xED, 0xF4, 0xF2)
LINE = RGBColor(0xD6, 0xE4, 0xE1)

AR = "Arial"          # Arial carries Arabic on Windows and macOS
W, H = Inches(13.333), Inches(7.5)


def rtl(paragraph):
    """Arabic runs read right to left: set it on the paragraph, not the run."""
    p = paragraph._p
    pPr = p.get_or_add_pPr()
    pPr.set("rtl", "1")
    pPr.set("algn", "r")
    paragraph.alignment = PP_ALIGN.RIGHT


def text(slide, x, y, w, h, lines, size=18, color=INK, bold=False,
         align=PP_ALIGN.RIGHT, spacing=1.25, anchor=MSO_ANCHOR.TOP, rtl_text=True):
    """One text box, one or more paragraphs, never autofit: the box is sized by
    hand so a long Arabic line wraps where the design wants it."""
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Emu(0)
    tf.margin_top = tf.margin_bottom = Emu(0)
    for i, item in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        run = p.add_run()
        run.text = item
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
        run.font.name = AR
        # a Latin font on the same run keeps digits and code in the same face
        rPr = run._r.get_or_add_rPr()
        for tag in ("a:latin", "a:cs"):
            el = rPr.find(qn(tag))
            if el is None:
                el = rPr.makeelement(qn(tag), {})
                rPr.append(el)
            el.set("typeface", AR)
        if rtl_text:
            rtl(p)
    return box


def rect(slide, x, y, w, h, fill=None, line=None, radius=None, rotation=0,
         line_w=1.25, dash=None):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE, x, y, w, h)
    if radius:
        shape.adjustments[0] = radius
    if fill is None:
        shape.fill.background()
    else:
        shape.fill.solid()
        shape.fill.fore_color.rgb = fill
    if line is None:
        shape.line.fill.background()
    else:
        shape.line.color.rgb = line
        shape.line.width = Pt(line_w)
        if dash:
            shape.line.dash_style = dash
    shape.rotation = rotation
    shape.shadow.inherit = False
    spPr = shape._element.spPr
    if spPr.find(qn("a:effectLst")) is None:
        spPr.append(spPr.makeelement(qn("a:effectLst"), {}))
    style = shape._element.find(qn("p:style"))   # theme effectRef brings a shadow back
    if style is not None:
        shape._element.remove(style)
    return shape


def label(shape, txt, size=14, color=INK, bold=False, align=PP_ALIGN.CENTER):
    tf = shape.text_frame
    tf.word_wrap = False
    tf.margin_left = tf.margin_right = Emu(0)
    tf.margin_top = tf.margin_bottom = Emu(0)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = txt
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = AR
    rtl(p)


def blank(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


def chrome(slide, lesson, n, total):
    """The same footer on every slide: lesson key on the right, page on the left."""
    cur = lesson["curriculum"]["ar"]
    if "—" in cur:
        key, rest = cur.split("—", 1)
        cur = "\u2066" + key.strip() + "\u2069 — " + rest.strip()
    text(slide, Inches(0.6), H - Inches(0.55), Inches(7.2), Inches(0.3),
         [cur], size=10, color=INK_3)
    text(slide, W - Inches(2.0), H - Inches(0.55), Inches(1.4), Inches(0.3),
         ["\u2066" + str(n) + " / " + str(total) + "\u2069"], size=10, color=INK_3,
         align=PP_ALIGN.LEFT, rtl_text=False)


def eyebrow(slide, txt, color=TEAL):
    bar = rect(slide, W - Inches(0.75), Inches(0.52), Inches(0.14), Inches(0.24), fill=color)
    text(slide, W - Inches(6.6), Inches(0.46), Inches(5.8), Inches(0.36),
         [txt], size=13, color=color, bold=True)
    return bar


def ar_count(n, one, two, few, many, numeral=True):
    """Arabic counted noun for a numeral: 1 takes the singular, 2 the dual,
    3 to 10 the plural, 11 and up the singular accusative. A generated
    sentence that says "2 مشاهد" reads as broken Arabic."""
    if n == 1:
        return one
    if n == 2:
        return two
    prefix = str(n) + " " if numeral else ""
    if 3 <= n <= 10:
        return prefix + few
    return prefix + many


def pair_geometry(caption):
    """Read the before/after geometry straight out of the scene's own caption:
    two "W×H" image sizes, then four "a,b" pairs (position and size, before
    then after). Raises instead of drawing a picture that contradicts the
    words printed next to it."""
    sizes = [(int(a), int(b)) for a, b in re.findall(r"(\d+)\s*×\s*(\d+)", caption)]
    pairs = [(int(a), int(b)) for a, b in re.findall(r"(\d+)\s*,\s*(\d+)", caption)]
    if len(sizes) < 2 or len(pairs) < 4:
        raise ValueError("scene caption carries no before/after geometry: " + caption)
    return dict(img0=sizes[0], img1=sizes[1],
                pos0=pairs[0], size0=pairs[1], pos1=pairs[2], size1=pairs[3])


def build(lesson, out):
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    scenes = lesson["scenes"]
    # cover + agenda + two slides per scene + sources
    total = 3 + 2 * len(scenes)

    # --- 1. cover -----------------------------------------------------------
    s = blank(prs)
    rect(s, 0, 0, W, H, fill=SURFACE_2)
    rect(s, 0, 0, Inches(0.22), H, fill=TEAL)
    text(s, Inches(0.9), Inches(1.95), Inches(11.4), Inches(1.0),
         [lesson["title"]["ar"]], size=44, color=INK, bold=True)
    text(s, Inches(0.9), Inches(3.1), Inches(11.4), Inches(1.5),
         [lesson["subtitle"]["ar"]], size=20, color=INK_2, spacing=1.35)
    rect(s, Inches(0.9), Inches(4.55), Inches(11.53), Inches(0.022), fill=TEAL)
    text(s, Inches(0.9), Inches(4.78), Inches(11.4), Inches(0.6),
         [lesson["domain"]["ar"] + " · " + lesson["grade"]["ar"]], size=16, color=TEAL,
         bold=True)
    # the curriculum line lives in the footer only: twice on one slide reads
    # like a copy-paste mistake
    chrome(s, lesson, 1, total)

    # --- 2. what the deck walks through -------------------------------------
    s = blank(prs)
    eyebrow(s, "خطوات الدرس")
    text(s, W - Inches(11.9), Inches(1.15), Inches(11.2), Inches(0.8),
         ["الدرس في " + ar_count(len(scenes), "مشهد واحد", "مشهدين", "مشاهد", "مشهدًا")
          + "، كل مشهد فكرة واحدة"], size=30, color=INK, bold=True)
    y = Inches(2.3)
    for i, sc in enumerate(scenes, 1):
        card = rect(s, Inches(0.9), y, Inches(11.5), Inches(1.55),
                    fill=SURFACE, line=LINE, radius=0.12)
        num = rect(s, W - Inches(2.1), y + Inches(0.4), Inches(0.75), Inches(0.75),
                   fill=TEAL, radius=0.5)
        label(num, str(i), size=22, color=SURFACE, bold=True)
        text(s, Inches(1.2), y + Inches(0.28), Inches(9.6), Inches(0.5),
             [sc["title"]["ar"]], size=24, color=INK, bold=True)
        text(s, Inches(1.2), y + Inches(0.85), Inches(9.6), Inches(0.5),
             [sc["keyline"]["ar"]], size=15, color=INK_3)
        y += Inches(1.85)
    chrome(s, lesson, 2, total)

    # --- one pair of slides per scene --------------------------------------
    n = 3
    RIGHT_X, COL_W = Inches(0.9), Inches(5.6)
    TEXT_X = W - Inches(0.9) - Inches(5.9)
    for si, sc in enumerate(scenes, 1):
        s = blank(prs)
        eyebrow(s, "المشهد " + str(si) + " من " + str(len(scenes)))
        text(s, TEXT_X, Inches(0.95), Inches(5.9), Inches(0.95),
             [sc["title"]["ar"]], size=32, color=INK, bold=True)
        text(s, TEXT_X, Inches(1.95), Inches(5.9), Inches(3.05),
             [sc["caption"]["ar"]], size=19, color=INK_2, spacing=1.55,
             anchor=MSO_ANCHOR.MIDDLE)
        key = rect(s, TEXT_X, Inches(5.15), Inches(5.9), Inches(0.95),
                   fill=TURQ_100, line=TEAL, radius=0.18)
        label(key, sc["keyline"]["ar"], size=15, color=TEAL_900, bold=True)

        fx, fy, fw, fh = RIGHT_X, Inches(1.45), Inches(5.6), Inches(4.15)
        rect(s, fx, fy, fw, fh, fill=SURFACE, line=LINE, radius=0.06)
        cx, cy = fx + fw / 2, fy + fh / 2 - Inches(0.15)
        if sc["id"] == "rotate":
            side = Inches(1.55)
            rect(s, cx - side / 2, cy - side / 2, side, side, fill=TURQ_100, line=TEAL)
            rect(s, cx - side / 2, cy - side / 2, side, side, fill=None,
                 line=GOLD, rotation=30, line_w=2.5)
            box = Inches(1.55 * 0.866 + 1.55 * 0.5)
            rect(s, cx - box / 2, cy - box / 2, box, box, fill=None, line=INK_3,
                 line_w=1.25, dash=5)
            text(s, fx + Inches(0.25), fy + Inches(0.2), Inches(2.9), Inches(0.35),
                 ["الصندوق الموازي للمحاور"], size=11, color=INK_3)
            text(s, fx + Inches(0.25), fy + fh - Inches(0.5), Inches(2.2), Inches(0.35),
                 ["\u2066θ = 30°\u2069"], size=13, color=GOLD, bold=True, rtl_text=False)
            text(s, fx + fw - Inches(2.6), fy + fh - Inches(0.5), Inches(2.35), Inches(0.35),
                 ["المربع المايل"], size=11, color=GOLD, bold=True)
        else:
            # "after" is exactly half of "before", and the picture and the box
            # are drawn from the numbers the caption prints, on one scale
            g = pair_geometry(sc["caption"]["ar"])
            pad = Inches(0.45)
            avail_w = fw - 2 * pad
            avail_h = fh - Inches(1.75)
            w0 = min(avail_w * 0.62, avail_h * g["img0"][0] / g["img0"][1])
            h0 = w0 * g["img0"][1] / g["img0"][0]
            w1 = w0 * g["img1"][0] / g["img0"][0]
            h1 = h0 * g["img1"][1] / g["img0"][1]
            base = fy + Inches(0.6) + max(h0, h1)
            panels = (
                (fx + pad, base - h0, w0, g["img0"], g["pos0"], g["size0"],
                 SURFACE_3, INK_3, "قبل", INK_3),
                (fx + fw - pad - w1, base - h1, w1, g["img1"], g["pos1"], g["size1"],
                 TURQ_100, TEAL, "بعد", TEAL),
            )
            for ox, oy, pw, (iw, ih), pos, size, fill, line, lab, lab_col in panels:
                rect(s, ox, oy, pw, pw * ih / iw, fill=fill, line=line)
                k = pw / iw
                rect(s, ox + pos[0] * k, oy + pos[1] * k, size[0] * k, size[1] * k,
                     fill=None, line=GOLD, line_w=2.25)
                text(s, ox, base + Inches(0.16), max(pw, Inches(1.5)), Inches(0.32),
                     [lab + " \u2066" + str(iw) + "×" + str(ih) + "\u2069"], size=12,
                     color=lab_col, bold=(lab == "بعد"))
            text(s, fx + Inches(0.25), fy + fh - Inches(0.52), Inches(5.1), Inches(0.35),
                 ["نفس النسبة: الصورة والمربع بيصغروا مع بعض"], size=11, color=INK_3)
        chrome(s, lesson, n, total)
        n += 1

        # the body: the two sentences, one card each, never shrunk to fit
        s = blank(prs)
        eyebrow(s, "المشهد " + str(si) + " من " + str(len(scenes)) + " · الشرح")
        text(s, W - Inches(11.9), Inches(1.0), Inches(11.2), Inches(0.8),
             [sc["title"]["ar"]], size=32, color=INK, bold=True)
        y = Inches(2.05)
        for para in sc["body"]:
            rect(s, Inches(0.9), y, Inches(11.5), Inches(1.95), fill=SURFACE,
                 line=LINE, radius=0.1)
            rect(s, W - Inches(1.3), y + Inches(0.25), Inches(0.11), Inches(1.45), fill=TEAL)
            text(s, Inches(1.35), y + Inches(0.22), Inches(10.4), Inches(1.5),
                 [para["ar"]], size=19, color=INK, spacing=1.45,
                 anchor=MSO_ANCHOR.MIDDLE)
            y += Inches(2.25)
        chrome(s, lesson, n, total)
        n += 1

    # --- last: the source line, so nothing on the slides is unsourced ------
    s = blank(prs)
    eyebrow(s, "المصدر")
    text(s, W - Inches(11.9), Inches(1.2), Inches(11.2), Inches(0.9),
         ["مصادر " + ar_count(len(scenes), "المشهد", "المشهدين", "المشاهد", "المشاهد",
                              numeral=False)],
         size=30, color=INK, bold=True)
    # one card per distinct source, with the scenes it backs: the same URL
    # twice reads like filler
    by_source = {}
    for sc in scenes:
        key = re.sub(r"<[^>]+>", "", sc["source"]).strip()
        by_source.setdefault(key, []).append(sc["title"]["ar"])
    y = Inches(2.35)
    for src, titles in by_source.items():
        rect(s, Inches(0.9), y, Inches(11.5), Inches(1.5), fill=SURFACE,
             line=LINE, radius=0.1)
        rect(s, W - Inches(1.3), y + Inches(0.25), Inches(0.11), Inches(1.0), fill=TEAL)
        text(s, Inches(1.35), y + Inches(0.24), Inches(10.4), Inches(0.55),
             ["\u2066" + src + "\u2069"], size=15, color=INK, spacing=1.3,
             align=PP_ALIGN.LEFT, rtl_text=False)
        text(s, Inches(1.35), y + Inches(0.86), Inches(10.4), Inches(0.45),
             ["بيغطّي: " + " · ".join(titles)], size=12, color=INK_3)
        y += Inches(1.75)
    text(s, Inches(0.9), max(y + Inches(0.35), Inches(5.15)), Inches(11.5), Inches(1.2),
         ["كل رقم في العرض جاي من بيانات المشهد نفسه، وكل عنصر في السلايد قابل للتعديل: مفيش صور مسطّحة."],
         size=15, color=INK_3, spacing=1.4)
    chrome(s, lesson, total, total)

    prs.save(out)
    return total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lesson-json", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    lesson = json.load(open(a.lesson_json, encoding="utf-8"))
    n = build(lesson, a.out)
    print(json.dumps({"out": a.out, "slides": n, "lesson": lesson["id"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
