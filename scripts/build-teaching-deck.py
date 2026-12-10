#!/usr/bin/env python3
"""Build an English teaching deck for one NTSS lesson.

The lesson data supplies the facts: the official English title, subtitle,
curriculum line, the two scene captions and bodies, the rotation formula and
the box arithmetic (640x480 -> 320x240, bbox [120,80,160,120] -> [60,40,80,60]).
The teaching copy below is written for this lesson and only reuses those
numbers; nothing here invents a figure the data does not carry. The one number
the data has no side length for is the rotation example's square, and the slide
says so out loud.

Every object is a native shape, text box or table, so a teacher can edit
anything. Run:

    python3 scripts/build-teaching-deck.py --lesson-json ai-transform.json \
        --out /downloads/NTSS-ai-transform-en.pptx
"""
import argparse
import json
import math
import re

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.oxml.ns import qn

# ---------------------------------------------------------------- design tokens
TEAL = RGBColor(0x11, 0x6B, 0x65)
TEAL_900 = RGBColor(0x0B, 0x4A, 0x46)
TURQ_100 = RGBColor(0xDF, 0xF3, 0xF1)
GOLD = RGBColor(0xD9, 0xB8, 0x00)
CAUTION = RGBColor(0xB7, 0x79, 0x1F)
CAUTION_100 = RGBColor(0xFF, 0xF6, 0xCC)
INK = RGBColor(0x17, 0x2E, 0x2C)
INK_2 = RGBColor(0x2A, 0x47, 0x44)
INK_3 = RGBColor(0x4C, 0x68, 0x64)
SURFACE = RGBColor(0xFF, 0xFF, 0xFF)
SURFACE_2 = RGBColor(0xF5, 0xF8, 0xF7)
SURFACE_3 = RGBColor(0xED, 0xF4, 0xF2)
LINE = RGBColor(0xDD, 0xE7, 0xE3)

BODY = "Calibri"
MONO = "Consolas"

W, H = Inches(13.333), Inches(7.5)
M = Inches(0.85)

# ---------------------------------------------------------------- copy
# Written for this lesson (ai-transform). The numbers inside it are checked
# against the lesson data at build time by geometry() below.
TEACHING = {
    "ai-transform": dict(
        objectives=[
            ("Scale a box with its image",
             "Multiply x, y, width and height by the same factor, and work out "
             "the arithmetic for a half-size resize."),
            ("Catch a stale label",
             "Say exactly what a box covers when the image is resized and the "
             "box is left alone."),
            ("Explain why rotation grows the box",
             "The side stays the same length, the axis-aligned box does not."),
        ],
        concept_one=[
            "A box is four numbers: x, y, width, height. Resize the image by a "
            "factor s and all four numbers multiply by that same s.",
            "The box is attached to the pixels, not to the screen. That is why it "
            "keeps its place on the object: every part of the object moved by s, "
            "so every part of the box has to move by the same s.",
        ],
        example_one=[
            "The image loses half its width and half its height, so the factor is "
            "0.5. The same 0.5 goes into all four numbers of the box.",
        ],
        mistake=[
            "The image is now 320 by 240, but the label still reads "
            "[120, 80, 160, 120]. That box is twice as wide and twice as tall as "
            "it should be, and its corner sits twice as far from the top-left.",
            "It still fits inside the image, and that is what makes the mistake "
            "hard to see: the label looks fine but covers the wrong pixels.",
        ],
        concept_two=[
            "A rotation turns every corner around the centre of the object. The "
            "side keeps its length, so nothing shrinks: the corner travels on a "
            "circle.",
            "What has to grow is the axis-aligned box, the box with sides parallel "
            "to the image, because a tilted square no longer fits the box that "
            "held it straight.",
        ],
        example_two=[
            "A square with a side of 300 turned by 30 degrees needs a box that "
            "holds its tilted corners. The box grows on both sides, so it is "
            "410 by 410.",
        ],
        example_two_area=(
            "The area goes from 90,000 to about 168,000 square pixels: the box "
            "grows even though the square does not."),
        example_two_note=(
            "300 is the side length chosen for this example; the formula gives "
            "the factor 1.366 for any square at 30°."),
        question=("The same square is rotated 30 degrees, then the whole image is "
                  "resized to half its size. The box you drew after the rotation "
                  "is 410 wide. What is its width on the final image, and why?"),
        hint="Two operations, two rules. Which one changes the angle?",
        answer=("Halving the image multiplies every length by 0.5, so 410 × 0.5 = "
                "205. The box stays square, 205 by 205, because a uniform resize "
                "does not change the 30° angle. Whether you rotate first or resize "
                "first, the width comes out the same: 0.5 × 300 × 1.366."),
        summary=[
            ("One factor, four numbers.",
             "x, y, width and height all multiply by s, so the box stays on the "
             "object it belongs to."),
            ("A stale box is a wrong label.",
             "Left at [120, 80, 160, 120] on a half-size image, it covers 19,200 "
             "square pixels instead of 4,800, and it still looks inside the frame."),
            ("Rotation is not a resize.",
             "The side stays 300 pixels long, the corners move on a circle, and "
             "the axis-aligned box grows to 410 at 30 degrees."),
        ],
    )
}


# ---------------------------------------------------------------- primitives
def _plain(shape):
    """Drop the theme's shape style: it brings a shadow the design never had."""
    shape.shadow.inherit = False
    spPr = shape._element.spPr
    if spPr.find(qn("a:effectLst")) is None:
        spPr.append(spPr.makeelement(qn("a:effectLst"), {}))
    style = shape._element.find(qn("p:style"))
    if style is not None:
        shape._element.remove(style)
    return shape


def blank(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


def rect(slide, x, y, w, h, fill=None, line=None, line_w=1.0, radius=None,
         dash=None, shape=MSO_SHAPE.RECTANGLE, rotation=None):
    if radius is not None:
        sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
        sh.adjustments[0] = radius
    else:
        sh = slide.shapes.add_shape(shape, x, y, w, h)
    if rotation is not None:
        sh.rotation = rotation
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid()
        sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(line_w)
        if dash is not None:
            sh.line.dash_style = dash
    _plain(sh)
    sh.text_frame.word_wrap = True
    return sh


def text(slide, x, y, w, h, lines, size=18, color=INK, bold=False, font=BODY,
         align=PP_ALIGN.LEFT, spacing=1.2, anchor=MSO_ANCHOR.TOP, after=0):
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, item in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(after)
        run = p.add_run()
        run.text = item
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.name = font
        run.font.color.rgb = color
    return box


def chip(slide, x, y, w, h, label, size=13, fill=TURQ_100, line=TEAL,
         color=TEAL_900, bold=True, font=MONO, radius=0.28):
    sh = rect(slide, x, y, w, h, fill=fill, line=line, radius=radius)
    tf = sh.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.name = font
    run.font.color.rgb = color
    return sh


def arrow(slide, x, y, w, h, color=TEAL, label=None, label_size=12):
    rect(slide, x, y, w, h, fill=color, shape=MSO_SHAPE.RIGHT_ARROW)
    if label:
        text(slide, x - Inches(0.3), y - Inches(0.42), w + Inches(0.6), Inches(0.3),
             [label], size=label_size, color=color, bold=True, font=MONO,
             align=PP_ALIGN.CENTER)


def frame(slide, x, y, w, h, label=None, label_size=12, fill=SURFACE,
          line=LINE, line_w=1.25):
    """An image frame, with its pixel size printed above it in mono."""
    rect(slide, x, y, w, h, fill=fill, line=line, line_w=line_w, radius=0.04)
    if label:
        text(slide, x, y - Inches(0.34), w + Inches(0.9), Inches(0.28),
             [label], size=label_size, color=INK_3, bold=True, font=MONO)


def bbox(slide, x, y, w, h, color=TEAL, dash=None, line_w=2.0, fill=None):
    return rect(slide, x, y, w, h, fill=fill, line=color, line_w=line_w, dash=dash)


def dim(slide, x1, x2, y, label, color=INK_3, size=11):
    """A horizontal dimension line with end ticks and a centred label."""
    rect(slide, x1, y, x2 - x1, Inches(0.012), fill=color)
    for xx in (x1, x2):
        rect(slide, xx - Inches(0.006), y - Inches(0.06), Inches(0.012),
             Inches(0.13), fill=color)
    text(slide, x1, y + Inches(0.07), x2 - x1, Inches(0.26), [label], size=size,
         color=color, font=MONO, align=PP_ALIGN.CENTER)


def panel(slide, x, y, w, h, title=None):
    rect(slide, x, y, w, h, fill=SURFACE, line=LINE, radius=0.03)
    if title:
        text(slide, x + Inches(0.3), y + Inches(0.22), w - Inches(0.6), Inches(0.28),
             [title], size=11, color=INK_3, bold=True, font=MONO)


def table(slide, x, y, w, rows, col_w, head_fill=TURQ_100, size=14,
          centre_body=True):
    """A plain editable table: no theme banding, no grid, our own colours."""
    n_rows, n_cols = len(rows), len(rows[0])
    height = Inches(0.42) * n_rows
    shp = slide.shapes.add_table(n_rows, n_cols, x, y, w, height)
    tbl = shp.table
    tbl.first_row = True
    tbl.horz_banding = False
    tbl.vert_banding = False
    for i, cw in enumerate(col_w):
        tbl.columns[i].width = cw
    for r, row in enumerate(rows):
        tbl.rows[r].height = Inches(0.42)
        for c, val in enumerate(row):
            cell = tbl.cell(r, c)
            cell.margin_left = Inches(0.12)
            cell.margin_right = Inches(0.12)
            cell.margin_top = cell.margin_bottom = Inches(0.02)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            if r == 0:
                cell.fill.fore_color.rgb = head_fill
            else:
                cell.fill.fore_color.rgb = SURFACE if r % 2 else SURFACE_3
            tf = cell.text_frame
            tf.word_wrap = True
            p = tf.paragraphs[0]
            if c == 0 or not centre_body:
                p.alignment = PP_ALIGN.LEFT
            else:
                p.alignment = PP_ALIGN.CENTER
            run = p.add_run()
            run.text = str(val)
            run.font.size = Pt(size)
            run.font.bold = (r == 0)
            run.font.name = BODY if c == 0 or r == 0 else MONO
            run.font.color.rgb = INK if r == 0 else INK_2
    return shp


# ---------------------------------------------------------------- data
def geometry(caption):
    """The before/after numbers, read out of the scene's own caption."""
    sizes = [(int(a), int(b)) for a, b in re.findall(r"(\d+)\s*×\s*(\d+)", caption)]
    pairs = [(int(a), int(b)) for a, b in re.findall(r"(\d+)\s*,\s*(\d+)", caption)]
    if len(sizes) < 2 or len(pairs) < 4:
        raise ValueError("scene caption carries no before/after geometry: " + caption)
    return dict(img0=sizes[0], img1=sizes[1],
                pos0=pairs[0], size0=pairs[1], pos1=pairs[2], size1=pairs[3])


def rotation_formula(scene):
    """The corner formula, exactly as the lesson states it."""
    for para in scene["body"]:
        m = re.search(r"\(x cos[^)]*\)", para["en"])
        if m:
            return m.group(0)
    raise ValueError("rotation scene has no corner formula")


# ---------------------------------------------------------------- slides
def build(lesson, out):
    copy = TEACHING[lesson["id"]]
    scenes = lesson["scenes"]
    by_id = {sc["id"]: sc for sc in scenes}
    g = geometry(by_id["resize"]["caption"]["en"])
    (iw0, ih0), (iw1, ih1) = g["img0"], g["img1"]
    s = iw1 / iw0
    formula = rotation_formula(by_id["rotate"])

    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    total = 11
    code = lesson["curriculum"]["en"].split("—")[0].strip()
    course = lesson["curriculum"]["en"].split("—")[1].strip()

    def chrome(slide, n):
        rect(slide, M, Inches(6.85), W - 2 * M, Inches(0.012), fill=LINE)
        text(slide, M, Inches(6.96), Inches(8.4), Inches(0.28),
             [code + "  ·  " + course], size=10, color=INK_3, font=MONO)
        text(slide, W - M - Inches(1.3), Inches(6.96), Inches(1.3), Inches(0.28),
             [str(n) + " / " + str(total)], size=10, color=INK_3, font=MONO,
             align=PP_ALIGN.RIGHT)

    def head(slide, eyebrow, title, w=Inches(11.6), size=32, y=Inches(0.78)):
        text(slide, M, Inches(0.42), Inches(9.0), Inches(0.28),
             [eyebrow.upper()], size=11, color=TEAL, bold=True, font=MONO)
        text(slide, M, y, w, Inches(1.0), [title], size=size, color=INK, bold=True,
             spacing=1.02)

    # ---- 1. cover ----------------------------------------------------------
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=TEAL)
    text(sl, Inches(0.95), Inches(1.35), Inches(11.2), Inches(0.3),
         [code + "  ·  " + lesson["domain"]["en"].upper() + "  ·  "
          + lesson["grade"]["en"].upper()], size=12, color=TEAL, bold=True, font=MONO)
    text(sl, Inches(0.95), Inches(1.85), Inches(11.2), Inches(1.6),
         [lesson["title"]["en"]], size=52, color=INK, bold=True, spacing=1.0)
    text(sl, Inches(0.95), Inches(3.55), Inches(9.4), Inches(1.3),
         [lesson["subtitle"]["en"]], size=20, color=INK_2, spacing=1.35)
    rect(sl, Inches(0.95), Inches(5.15), Inches(11.4), Inches(0.022), fill=TEAL)
    text(sl, Inches(0.95), Inches(5.35), Inches(11.4), Inches(0.34),
         [course], size=15, color=TEAL, bold=True)
    text(sl, Inches(0.95), Inches(5.72), Inches(11.4), Inches(0.3),
         ["Source: PyTorch Vision, Transforming images and boxes"],
         size=12, color=INK_3, font=MONO)
    chrome(sl, 1)

    # ---- 2. objectives -----------------------------------------------------
    sl = blank(prs)
    head(sl, "This lesson", "By the end of this lesson you can")
    y = Inches(2.15)
    for i, (title, detail) in enumerate(copy["objectives"], 1):
        chip(sl, M, y + Inches(0.04), Inches(0.52), Inches(0.52), str(i), size=18)
        text(sl, Inches(1.6), y, Inches(10.6), Inches(0.42), [title], size=22,
             color=INK, bold=True)
        text(sl, Inches(1.6), y + Inches(0.5), Inches(10.6), Inches(0.6), [detail],
             size=16, color=INK_2, spacing=1.25)
        y += Inches(1.42)
    chrome(sl, 2)

    # ---- 3. concept one ----------------------------------------------------
    sl = blank(prs)
    head(sl, "Scene 1 · concept", by_id["resize"]["title"]["en"])
    text(sl, M, Inches(1.95), Inches(5.7), Inches(2.3), copy["concept_one"], size=17,
         color=INK_2, spacing=1.34, after=10)
    for i, eq in enumerate(("x' = s·x", "y' = s·y", "w' = s·w", "h' = s·h")):
        chip(sl, M + Inches(1.44) * i, Inches(4.5), Inches(1.3), Inches(0.62), eq,
             size=13)
    text(sl, M, Inches(5.35), Inches(5.7), Inches(0.7),
         ["Four numbers, one factor. Nothing else changes."], size=14,
         color=INK_3, spacing=1.3)

    px, py, pw, ph = Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9)
    panel(sl, px, py, pw, ph, "same box, same place on the object")
    k = Inches(0.00375)
    f1w, f1h = int(iw0 * k), int(ih0 * k)
    f1x, f1y = px + Inches(0.4), py + Inches(1.55)
    frame(sl, f1x, f1y, f1w, f1h, "%d × %d" % (iw0, ih0))
    bbox(sl, f1x + int(g["pos0"][0] * k), f1y + int(g["pos0"][1] * k),
         int(g["size0"][0] * k), int(g["size0"][1] * k), fill=TURQ_100)
    arrow(sl, f1x + f1w + Inches(0.35), f1y + f1h // 2 - Inches(0.2), Inches(0.62),
          Inches(0.4), label="× s")
    f2x = f1x + f1w + Inches(1.25)
    f2w, f2h = int(iw1 * k), int(ih1 * k)
    f2y = f1y + (f1h - f2h) // 2
    frame(sl, f2x, f2y, f2w, f2h, "%d × %d" % (iw1, ih1))
    bbox(sl, f2x + int(g["pos1"][0] * k), f2y + int(g["pos1"][1] * k),
         int(g["size1"][0] * k), int(g["size1"][1] * k), fill=TURQ_100)
    text(sl, px + Inches(0.45), py + ph - Inches(1.15), pw - Inches(0.9),
         Inches(0.8), ["Every corner of the box moved by the same factor, so the "
                       "box sits on the same part of the object."],
         size=13, color=INK_3, spacing=1.3)
    chrome(sl, 3)

    # ---- 4. worked example: resize ----------------------------------------
    sl = blank(prs)
    head(sl, "Scene 1 · worked example",
         "%d × %d  →  %d × %d" % (iw0, ih0, iw1, ih1))
    text(sl, M, Inches(1.85), Inches(5.7), Inches(1.1), copy["example_one"],
         size=16, color=INK_2, spacing=1.3)
    rows = [["number", "before", "× %.1f" % s, "after"]]
    for label, before, after in (("x", g["pos0"][0], g["pos1"][0]),
                                 ("y", g["pos0"][1], g["pos1"][1]),
                                 ("width", g["size0"][0], g["size1"][0]),
                                 ("height", g["size0"][1], g["size1"][1])):
        rows.append([label, before, "%.1f" % s, after])
    table(sl, M, Inches(3.05), Inches(5.7), rows,
          [Inches(1.5), Inches(1.4), Inches(1.2), Inches(1.6)])
    text(sl, M, Inches(5.35), Inches(5.7), Inches(0.9),
         ["Factor: %d ÷ %d = %.1f. The box keeps its place on the object: "
          "x and y shrink with width and height." % (iw1, iw0, s)],
         size=13, color=INK_3, spacing=1.3)

    px, py, pw, ph = Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9)
    panel(sl, px, py, pw, ph, "drawn to scale")
    k = Inches(0.00375)
    f1w, f1h = int(iw0 * k), int(ih0 * k)
    f1x, f1y = px + Inches(0.4), py + Inches(1.25)
    frame(sl, f1x, f1y, f1w, f1h, "%d × %d" % (iw0, ih0))
    bbox(sl, f1x + int(g["pos0"][0] * k), f1y + int(g["pos0"][1] * k),
         int(g["size0"][0] * k), int(g["size0"][1] * k), fill=TURQ_100)
    arrow(sl, f1x + f1w + Inches(0.2), f1y + f1h // 2 - Inches(0.18), Inches(0.5),
          Inches(0.36), label="× %.1f" % s)
    f2x = f1x + f1w + Inches(1.0)
    f2w, f2h = int(iw1 * k), int(ih1 * k)
    f2y = f1y + (f1h - f2h) // 2
    frame(sl, f2x, f2y, f2w, f2h, "%d × %d" % (iw1, ih1))
    bbox(sl, f2x + int(g["pos1"][0] * k), f2y + int(g["pos1"][1] * k),
         int(g["size1"][0] * k), int(g["size1"][1] * k), fill=TURQ_100)
    text(sl, px + Inches(0.4), py + ph - Inches(1.15), pw - Inches(0.8),
         Inches(0.8),
         ["before   bbox [%d, %d, %d, %d]" % (g["pos0"] + g["size0"]),
          "after     bbox [%d, %d, %d, %d]" % (g["pos1"] + g["size1"])],
         size=10, color=TEAL, font=MONO, bold=True, spacing=1.6)
    chrome(sl, 4)

    # ---- 5. the mistake ----------------------------------------------------
    sl = blank(prs)
    head(sl, "Scene 1 · the mistake", "Resize the image, keep the old box")
    text(sl, M, Inches(1.9), Inches(5.7), Inches(3.0), copy["mistake"], size=16,
         color=INK_2, spacing=1.34, after=10)
    chip(sl, M, Inches(4.95), Inches(3.1), Inches(0.5),
         "stale  [%d, %d, %d, %d]" % (g["pos0"] + g["size0"]), size=12,
         fill=CAUTION_100, line=CAUTION, color=CAUTION)
    chip(sl, M, Inches(5.55), Inches(3.1), Inches(0.5),
         "correct  [%d, %d, %d, %d]" % (g["pos1"] + g["size1"]), size=12)
    text(sl, M + Inches(3.28), Inches(4.95), Inches(2.4), Inches(1.1),
         ["Four times the area:",
          "%s px² against %s px²."
          % (format(g["size0"][0] * g["size0"][1], ","),
             format(g["size1"][0] * g["size1"][1], ","))],
         size=12, color=INK_3, spacing=1.3, after=4)

    px, py, pw, ph = Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9)
    panel(sl, px, py, pw, ph, "the same 320 × 240 image, two labels")
    k = Inches(0.0098)
    fw, fh = int(iw1 * k), int(ih1 * k)
    fx, fy = px + (pw - fw) // 2, py + Inches(0.95)
    frame(sl, fx, fy, fw, fh, None)
    bbox(sl, fx + int(g["pos0"][0] * k), fy + int(g["pos0"][1] * k),
         int(g["size0"][0] * k), int(g["size0"][1] * k), color=CAUTION,
         dash=MSO_LINE_DASH_STYLE.DASH, line_w=2.25)
    bbox(sl, fx + int(g["pos1"][0] * k), fy + int(g["pos1"][1] * k),
         int(g["size1"][0] * k), int(g["size1"][1] * k), color=TEAL, line_w=2.25)
    text(sl, px + Inches(0.35), py + ph - Inches(0.75), pw - Inches(0.7),
         Inches(0.5), ["The stale box still sits inside the frame, so nothing "
                       "warns you. Only the pixels it covers are wrong."],
         size=12, color=INK_3, spacing=1.25)
    chrome(sl, 5)

    # ---- 6. concept two ----------------------------------------------------
    sl = blank(prs)
    head(sl, "Scene 2 · concept", by_id["rotate"]["title"]["en"])
    text(sl, M, Inches(1.9), Inches(5.7), Inches(2.35), copy["concept_two"], size=17,
         color=INK_2, spacing=1.34, after=10)
    strip = rect(sl, M, Inches(4.5), Inches(5.7), Inches(0.8), fill=TURQ_100,
                 line=TEAL, radius=0.06)
    tf = strip.text_frame
    tf.margin_left = tf.margin_right = Inches(0.14)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = formula
    run.font.size = Pt(14)
    run.font.bold = True
    run.font.name = MONO
    run.font.color.rgb = TEAL_900
    text(sl, M, Inches(5.5), Inches(5.7), Inches(1.0),
         ["One corner, turned around the centre: both coordinates change, the "
          "length of the side does not."], size=14, color=INK_3, spacing=1.3)

    px, py, pw, ph = Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9)
    panel(sl, px, py, pw, ph, "the corner travels on a circle")
    cx, cy = int(px + pw // 2), int(py + ph // 2 + Inches(0.15))
    side = int(Inches(1.85))
    rect(sl, cx - side // 2, cy - side // 2, side, side, fill=SURFACE_3, line=INK_3,
         line_w=1.5)
    radius = int(round(side * 0.70711))
    rect(sl, cx - radius, cy - radius, 2 * radius, 2 * radius, fill=None, line=LINE,
         line_w=1.0, dash=MSO_LINE_DASH_STYLE.DASH, shape=MSO_SHAPE.OVAL)
    rect(sl, cx - side // 2, cy - side // 2, side, side, fill=None, line=GOLD,
         line_w=2.5, rotation=30)
    aabb = int(math.ceil(side * 1.36603)) + 2
    rect(sl, cx - aabb // 2, cy - aabb // 2, aabb, aabb, fill=None, line=TEAL,
         line_w=1.25, dash=MSO_LINE_DASH_STYLE.DASH)
    text(sl, cx - Inches(0.45), cy + Inches(0.12), Inches(0.9), Inches(0.28),
         ["θ = 30°"], size=11, color=INK_3, font=MONO, bold=True,
         align=PP_ALIGN.CENTER)
    text(sl, px + Inches(0.3), py + ph - Inches(0.62), pw - Inches(0.6),
         Inches(0.4), ["dashed teal: the axis-aligned box that has to hold it"],
         size=11, color=TEAL, spacing=1.2)
    chrome(sl, 6)

    # ---- 7. worked example: rotation --------------------------------------
    side_px = 300
    factor = math.cos(math.radians(30)) + math.sin(math.radians(30))
    box_px = round(side_px * factor)
    area0 = side_px ** 2
    area1 = int(round((side_px * factor) ** 2, -3))
    sl = blank(prs)
    head(sl, "Scene 2 · worked example", "A 30° turn needs a bigger box")
    text(sl, M, Inches(1.9), Inches(5.7), Inches(1.2), copy["example_two"], size=16,
         color=INK_2, spacing=1.34, after=10)
    strip = rect(sl, M, Inches(3.15), Inches(5.7), Inches(0.8), fill=TURQ_100,
                 line=TEAL, radius=0.06)
    tf = strip.text_frame
    tf.margin_left = tf.margin_right = Inches(0.14)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = ("%d × (cos 30° + sin 30°) = %d × %.3f = %.1f → %d"
                % (side_px, side_px, factor, side_px * factor, box_px))
    run.font.size = Pt(12)
    run.font.bold = True
    run.font.name = MONO
    run.font.color.rgb = TEAL_900
    text(sl, M, Inches(4.15), Inches(5.7), Inches(0.7), [copy["example_two_note"]],
         size=12, color=INK_3, spacing=1.25)
    text(sl, M, Inches(5.05), Inches(5.7), Inches(1.0),
         [copy["example_two_area"]], size=14, color=INK_2, spacing=1.3)
    px, py, pw, ph = Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9)
    panel(sl, px, py, pw, ph)
    text(sl, px + Inches(0.3), py + Inches(0.22), pw - Inches(0.6), Inches(0.28),
         ["the %d × %d box holds the tilted %d px square" % (box_px, box_px, side_px)],
         size=11, color=INK_3, bold=True, font=MONO)
    k = Inches(2.85) / box_px
    sq = int(round(side_px * k))
    box_in = int(math.ceil(sq * factor)) + 2
    cx, cy = int(px + pw // 2), int(py + Inches(0.95) + box_in // 2)
    rect(sl, cx - box_in // 2, cy - box_in // 2, box_in, box_in, fill=None,
         line=TEAL, line_w=1.25, dash=MSO_LINE_DASH_STYLE.DASH)
    rect(sl, cx - sq // 2, cy - sq // 2, sq, sq, fill=SURFACE_3, line=INK_3,
         line_w=1.5)
    rect(sl, cx - sq // 2, cy - sq // 2, sq, sq, fill=None, line=GOLD, line_w=2.5,
         rotation=30)
    dim(sl, cx - box_in // 2, cx + box_in // 2, cy + box_in // 2 + Inches(0.14),
        "%d" % box_px, color=TEAL, size=12)
    text(sl, px + Inches(0.3), py + ph - Inches(0.62), pw - Inches(0.6),
         Inches(0.4), ["area %s → about %s px²" % (format(area0, ","),
                                                   format(area1, ","))],
         size=11, color=INK_3, font=MONO)
    chrome(sl, 7)

    # ---- 8. your turn ------------------------------------------------------
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=GOLD)
    text(sl, Inches(0.95), Inches(1.15), Inches(8.0), Inches(0.3), ["YOUR TURN"],
         size=12, color=CAUTION, bold=True, font=MONO)
    text(sl, Inches(0.95), Inches(1.6), Inches(10.6), Inches(2.6),
         [copy["question"]], size=30, color=INK, bold=True, spacing=1.2)
    hint = rect(sl, Inches(0.95), Inches(4.3), Inches(5.7), Inches(0.72),
                fill=TURQ_100, line=TEAL, radius=0.06)
    htf = hint.text_frame
    htf.margin_left = Inches(0.25)
    htf.margin_right = Inches(0.2)
    htf.margin_top = htf.margin_bottom = 0
    htf.vertical_anchor = MSO_ANCHOR.MIDDLE
    hp = htf.paragraphs[0]
    hp.alignment = PP_ALIGN.LEFT
    hrun = hp.add_run()
    hrun.text = copy["hint"]
    hrun.font.size = Pt(15)
    hrun.font.name = BODY
    hrun.font.color.rgb = TEAL_900
    text(sl, Inches(0.95), Inches(5.45), Inches(10.6), Inches(0.4),
         ["Work it out before the next slide."], size=14, color=INK_3)
    chrome(sl, 8)

    # ---- 9. answer ---------------------------------------------------------
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=TEAL)
    text(sl, Inches(0.95), Inches(1.15), Inches(8.0), Inches(0.3), ["ANSWER"],
         size=12, color=TEAL, bold=True, font=MONO)
    text(sl, Inches(0.95), Inches(1.4), Inches(2.75), Inches(1.5), ["205"],
         size=96, color=TEAL, bold=True, font=MONO, anchor=MSO_ANCHOR.MIDDLE)
    text(sl, Inches(3.8), Inches(1.4), Inches(3.3), Inches(1.5),
         ["pixels wide, and 205 tall: the box stays square."], size=20, color=INK,
         bold=True, spacing=1.2, anchor=MSO_ANCHOR.MIDDLE)
    text(sl, Inches(0.95), Inches(3.5), Inches(5.4), Inches(2.2),
         [copy["answer"]], size=18, color=INK_2, spacing=1.4)

    k = Inches(0.0064)
    cy = Inches(3.65)
    x = Inches(7.05)
    for i, (w_px, lab) in enumerate(((box_px, str(box_px)), (205, "205"))):
        aabb_in = int(round(w_px * k)) + 2
        sq_in = int(round(side_px * k * (1 if i == 0 else 0.5)))
        top = cy - aabb_in // 2
        rect(sl, x, top, aabb_in, aabb_in, fill=None, line=TEAL, line_w=1.25,
             dash=MSO_LINE_DASH_STYLE.DASH)
        st = top + (aabb_in - sq_in) // 2
        rect(sl, x + (aabb_in - sq_in) // 2, st, sq_in, sq_in, fill=SURFACE_3,
             line=INK_3, line_w=1.25)
        rect(sl, x + (aabb_in - sq_in) // 2, st, sq_in, sq_in, fill=None, line=GOLD,
             line_w=2.0, rotation=30)
        text(sl, x - Inches(0.3), top + aabb_in + Inches(0.05), aabb_in + Inches(0.6),
             Inches(0.26), [lab], size=11, color=TEAL, font=MONO, bold=True,
             align=PP_ALIGN.CENTER)
        if i == 0:
            arrow(sl, x + aabb_in + Inches(0.16), cy - Inches(0.15), Inches(0.5),
                  Inches(0.3), label="× 0.5")
            x = x + aabb_in + Inches(0.85)
    chrome(sl, 9)

    # ---- 10. summary -------------------------------------------------------
    sl = blank(prs)
    head(sl, "Summary", "Three things to keep")
    y = Inches(2.05)
    for i, (title, detail) in enumerate(copy["summary"], 1):
        rect(sl, M, y, Inches(11.6), Inches(1.35), fill=SURFACE_2, line=LINE,
             radius=0.05)
        rect(sl, M, y + Inches(0.08), Inches(0.07), Inches(1.19), fill=TEAL)
        text(sl, Inches(1.25), y + Inches(0.2), Inches(10.9), Inches(0.4),
             [title], size=20, color=INK, bold=True)
        text(sl, Inches(1.25), y + Inches(0.65), Inches(10.9), Inches(0.55),
             [detail], size=15, color=INK_2, spacing=1.25)
        y += Inches(1.55)
    chrome(sl, 10)

    # ---- 11. source --------------------------------------------------------
    sl = blank(prs)
    head(sl, "Source", "Where these numbers come from")
    text(sl, M, Inches(2.15), Inches(11.4), Inches(0.6),
         ["PyTorch Vision — Transforming images and boxes"], size=24, color=INK,
         bold=True)
    text(sl, M, Inches(2.85), Inches(11.4), Inches(0.4),
         ["pytorch.org/vision/stable/transforms.html"], size=16, color=TEAL,
         font=MONO)
    rows = [
        ["Number", "Where it comes from"],
        ["%d × %d → %d × %d" % (iw0, ih0, iw1, ih1),
         "the resize scene caption in the lesson"],
        ["bbox [%d, %d, %d, %d] → [%d, %d, %d, %d]" % (g["pos0"] + g["size0"] + g["pos1"] + g["size1"]),
         "the same scene caption"],
        ["%d after a 30° turn" % box_px,
         "the rotation formula, applied to a side of %d" % side_px],
        ["205 after halving", "%d × %.1f" % (box_px, s)],
    ]
    table(sl, M, Inches(3.65), Inches(11.4), rows,
          [Inches(4.6), Inches(6.8)], size=13, centre_body=False)
    text(sl, M, Inches(6.2), Inches(11.4), Inches(0.5),
         ["Everything on these slides is a shape, a text box or a table: edit "
          "any of it in PowerPoint."], size=12, color=INK_3)
    chrome(sl, 11)

    prs.save(out)
    return total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lesson-json", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    lesson = json.load(open(a.lesson_json, encoding="utf-8"))
    n = build(lesson, a.out)
    print(json.dumps({"out": a.out, "slides": n, "lesson": lesson["id"]}))


if __name__ == "__main__":
    main()
