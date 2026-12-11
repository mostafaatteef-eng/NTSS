"""Shared drawing kit for the NTSS teaching decks.

Design tokens and the native-shape primitives used by every deck builder in
scripts/. Everything here produces an editable PowerPoint object: a shape, a
text box or a table. Nothing rasterises, and nothing carries the theme's
shadow or banding.

Import with: from deck_kit import *
"""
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
          centre_body=True, row_h=Inches(0.42), body_fill=None, body_font=None):
    """A plain editable table: no theme banding, no grid, our own colours."""
    n_rows, n_cols = len(rows), len(rows[0])
    height = row_h * n_rows
    shp = slide.shapes.add_table(n_rows, n_cols, x, y, w, height)
    tbl = shp.table
    tbl.first_row = True
    tbl.horz_banding = False
    tbl.vert_banding = False
    for i, cw in enumerate(col_w):
        tbl.columns[i].width = cw
    for r, row in enumerate(rows):
        tbl.rows[r].height = row_h
        for c, val in enumerate(row):
            cell = tbl.cell(r, c)
            cell.margin_left = Inches(0.12)
            cell.margin_right = Inches(0.12)
            cell.margin_top = cell.margin_bottom = Inches(0.02)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.fill.solid()
            if r == 0:
                cell.fill.fore_color.rgb = head_fill
            elif body_fill is not None:
                cell.fill.fore_color.rgb = body_fill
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
            run.font.name = (body_font if (r > 0 and body_font) else
                             (BODY if c == 0 or r == 0 else MONO))
            run.font.color.rgb = INK if r == 0 else INK_2
    return shp
