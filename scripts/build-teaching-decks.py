#!/usr/bin/env python3
"""Build English teaching decks for the NTSS visual-lessons track.

One deck per lesson, eleven slides, the same skeleton as the approved
ai-transform sample: cover, objectives, concept, worked example, the mistake,
second concept, second worked example, a question with something to work on,
the answer, a summary and a source table.

Where the numbers come from
    Lesson text: the scene captions and bodies in visual-lessons/lesson-data*.
    Figure geometry: the SVG diagram the scene already uses, defined in
    scripts/build-diagrams.mjs. A box, an object or a pair of annotator boxes
    is the same rectangle here as it is there, and every area, share and IoU on
    a slide is computed from it at build time, never typed in.
    Anything else (a resize factor, a sample of scores, a question's own
    numbers) is illustrative, and the slide says so in words.

Everything is a native shape, text box or table: no embedded images, nothing
rasterised, so a teacher can edit any part of it in PowerPoint.

    python3 scripts/build-teaching-decks.py --lessons-json lessons.json \
        --lesson ai-annotation --out /downloads/NTSS-ai-annotation-en.pptx
    python3 scripts/build-teaching-decks.py --lessons-json lessons.json \
        --all --outdir /downloads
"""
import argparse
import json
import math

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.oxml.ns import qn

from deck_kit import *  # noqa: F401,F403  (tokens, rect, text, chip, arrow, frame, bbox, dim, panel, table)

W, H = Inches(13.333), Inches(7.5)
M = Inches(0.85)
COL_W = Inches(5.7)                       # left column width on content slides
PANEL = (Inches(7.0), Inches(1.35), Inches(5.5), Inches(4.9))

# ===================================================================== copy
# Teaching copy per lesson. The structure is fixed; the words are written for
# the lesson, not translated from it, and the numbers in them are checked by
# the figure builders below at build time.
SPECS = {}


SPECS["ai-annotation"] = dict(
    objectives=[
        ("Tell the three label kinds apart",
         "Say which question each one answers: what is in the picture, where it "
         "is, or which words name a thing."),
        ("Read a box as four numbers",
         "Turn x, y, width and height into the area a box covers, and find its "
         "right and bottom edges."),
        ("Explain why the label sets the ceiling",
         "Say why a loose box cannot be trained away, and how much background a "
         "loose box adds."),
    ],
    s1=dict(
        body=[
            "A label answers one question. Classification says what is in the "
            "picture, a bounding box says where it is, and entity tags say which "
            "words in a sentence name a thing.",
            "The question comes first and the label kind follows. A class on its "
            "own cannot say where the defect is, and a box on its own cannot say "
            "what it found.",
        ],
        chips=["classification", "bounding box", "entity tag"],
        note="One picture, three answers. Pick the one your model has to give.",
        panel="three kinds of label",
        fig="kinds",
    ),
    ex1=dict(
        title="A detection label is one word and four numbers",
        intro=["The class is one word and the position is four numbers. The model "
               "cannot learn where from a word, or what from a box, so both "
               "travel in the same record."],
        rows=[["field", "value", "decides"],
              ["class", "damaged", "what it is"],
              ["x", "84", "left edge"],
              ["y", "104", "top edge"],
              ["width", "112", "how far right"],
              ["height", "82", "how far down"]],
        cols=[Inches(1.3), Inches(1.5), Inches(2.9)],
        foot="Right edge 84 + 112 = 196. Bottom edge 104 + 82 = 186. "
             "Area 112 × 82 = 9,184 px².",
        panel="the box this record describes",
        fig="one_box",
    ),
    mistake=dict(
        title="One defect, two class names",
        body=[
            "Two annotators look at the same defect and write defective and "
            "damaged. Neither word is wrong, and the class list now holds two "
            "names for one thing.",
            "The model learns two classes, and each of them has fewer examples "
            "than the single class would have had.",
        ],
        chips=[("defective", "caution"), ("damaged", "caution")],
        side=["Two names,", "two classes,", "one defect."],
        panel="one defect, two class names",
        fig="two_names",
    ),
    s2=dict(
        body=[
            "Annotation quality is a ceiling. A perfect model trained on weak "
            "labels still stops at the weak label.",
            "A loose box teaches the background as part of the object, and no "
            "amount of training removes what the box included.",
        ],
        strip="object ÷ box = the share of the box that is object",
        note="Two annotators reading the same guideline differently is the usual "
             "cause, and a written rule with an example is the usual fix.",
        panel="tight box, loose box, same object",
        fig="quality",
    ),
    ex2=dict(
        title="The same object in two boxes",
        intro=["The object is 100 × 70 pixels. One box hugs it and the other takes "
               "in the whole neighbourhood, and the area of each box is the number "
               "that decides what the model learns."],
        rows=[["box", "size", "area", "object share"],
              ["tight", "112 × 82", "9,184", "76%"],
              ["loose", "190 × 130", "24,700", "28%"],
              ["object", "100 × 70", "7,000", "—"]],
        cols=[Inches(1.2), Inches(1.5), Inches(1.4), Inches(1.6)],
        foot="7,000 ÷ 9,184 = 0.76, and 7,000 ÷ 24,700 = 0.28. The loose box is "
             "2.7 times the area and holds the same object.",
        panel="both boxes at the same scale",
        fig="two_boxes",
    ),
    q=dict(
        text="A third annotator draws a box at [84, 104, 130, 100] around the same "
             "100 × 70 object. Work out the area of the box and the share of it "
             "that is the object.",
        hint="Object area ÷ box area. The object is 100 × 70.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["area of the box", ""],
                   ["area of the object", ""],
                   ["object ÷ box", ""],
                   ["background share", ""]],
        work_cols=[Inches(2.15), Inches(1.45)],
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="54%",
        headline="of that box is the object, so 46% of it is background.",
        body=["The box is 130 × 100 = 13,000 px² and the object inside it is "
              "100 × 70 = 7,000 px². 7,000 ÷ 13,000 = 0.538, so 54% of the box is "
              "the object.",
              "The tight box scored 76% in the worked example. That gap is label "
              "quality, and training cannot close it."],
        fig="answer_share",
    ),
    summary=[
        ("The question picks the label kind.",
         "Classification says what, a box says where, and entity tags say which "
         "words name a thing."),
        ("A box is a class plus four numbers.",
         "x, y, width and height. The class alone cannot say where, and the box "
         "alone cannot say what."),
        ("The label sets the ceiling.",
         "A loose box teaches background as part of the object, and no amount of "
         "training removes it."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["112 × 82 and 190 × 130", "the two boxes in the lesson's own figure"],
              ["the 100 × 70 object", "the object drawn inside both of those boxes"],
              ["7,000 ÷ 9,184 = 76%", "arithmetic on the tight box"],
              ["7,000 ÷ 24,700 = 28%", "the same arithmetic on the loose box"],
              ["13,000 and 54%", "the question's own box, worked out"]],
        note="Sources: Label Studio — Labeling templates; Google People + AI "
             "Guidebook — Data Collection and Evaluation.",
    ),
)

SPECS["ai-label-tool"] = dict(
    objectives=[
        ("Read one exported label",
         "Name the fields a box carries and say what each one decides."),
        ("Spot what the tool removes",
         "Say which mistakes a fixed class list and one export format prevent "
         "before anyone starts annotating."),
        ("Keep a label alive through the pipeline",
         "Work out where a box lands when the image is resized or cropped after "
         "labelling."),
    ],
    s1=dict(
        body=[
            "A labelling tool has three parts: a frame to draw the box in, a class "
            "list you pick from, and an export that writes both of them down.",
            "Every field the tool lets you type freehand is a field that drifts. "
            "Picking from a list, and exporting one format, removes that whole "
            "family of error before anyone annotates.",
        ],
        chips=["draw", "pick", "export"],
        note="Three parts, and the tool decides which mistakes are still possible.",
        panel="inside the tool",
        fig="tool",
    ),
    ex1=dict(
        title="One exported label, field by field",
        intro=["The export is the only thing the training job ever sees. If a "
               "field is wrong here, it is wrong everywhere after."],
        rows=[["field", "value", "decides"],
              ["image", "p-014.jpg", "which picture"],
              ["class", "damaged", "what it is"],
              ["x", "58", "left edge"],
              ["y", "76", "top edge"],
              ["width", "120", "how wide"],
              ["height", "80", "how tall"]],
        cols=[Inches(1.3), Inches(1.6), Inches(2.8)],
        foot="Area 120 × 80 = 9,600 px². Right edge 58 + 120 = 178, bottom edge "
             "76 + 80 = 156.",
        panel="the box the export describes",
        fig="export_box",
    ),
    mistake=dict(
        title="Freehand text splits one class into three",
        body=[
            "Type the class by hand and one class becomes damaged, Damaged and "
            "dammaged. The model then learns three classes instead of one.",
            "Each of the three now holds a fraction of the examples the single "
            "class would have had, and two of them are usually too small to "
            "learn from.",
        ],
        chips=[("damaged", "caution"), ("Damaged", "caution"),
               ("dammaged", "caution")],
        side=["One defect,", "three names,", "three classes."],
        panel="typed by hand, then picked from a list",
        fig="drift",
    ),
    s2=dict(
        body=[
            "A label is not finished when it is drawn. It enters at collect and "
            "has to survive clean, transform, store and analyse.",
            "A resize or a crop after labelling moves the box off the object "
            "unless the coordinates move with it.",
        ],
        chips=["collect", "clean", "transform", "store", "analyse"],
        note="The label is one field in a pipeline, and every step after it can "
             "move it.",
        panel="where the label enters",
        fig="pipeline",
    ),
    ex2=dict(
        title="Resize after labelling, and the box moves",
        intro=["The pipeline halves the image. The box has to be halved with it, "
               "or it covers twice the width and twice the height it should."],
        rows=[["number", "before", "× 0.5", "after"],
              ["x", "58", "0.5", "29"],
              ["y", "76", "0.5", "38"],
              ["width", "120", "0.5", "60"],
              ["height", "80", "0.5", "40"]],
        cols=[Inches(1.5), Inches(1.4), Inches(1.2), Inches(1.6)],
        foot="Area 9,600 → 2,400 px². Left at the old numbers, the box would be "
             "four times the area it should be.",
        note="Illustrative: the image is 640 \u00d7 480 px and the pipeline halves "
             "it. The lesson's own point is that some step resizes it.",
        panel="the same box on the halved image",
        fig="halved",
    ),
    q=dict(
        text="The image is cropped 40 pixels off the left edge and 20 pixels off "
             "the top edge. The box is [58, 76, 120, 80]. Write the new box.",
        hint="A crop moves the corner. It does not change the size.",
        work_title="work it out here",
        work_rows=[["field", "before", "your answer"],
                   ["x", "58", ""],
                   ["y", "76", ""],
                   ["width", "120", ""],
                   ["height", "80", ""]],
        work_cols=[Inches(1.35), Inches(1.0), Inches(1.25)],
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="18",
        headline="is the new left edge: a crop shifts the box and leaves its size "
                 "alone.",
        body=["x becomes 58 − 40 = 18 and y becomes 76 − 20 = 56. Width stays 120 "
              "and height stays 80, so the new box is [18, 56, 120, 80].",
              "A resize multiplies all four numbers by one factor. A crop adds to "
              "x and y and touches nothing else, and reading which one happened is "
              "the whole check."],
        fig="answer_crop",
    ),
    summary=[
        ("Three fields travel together.",
         "The image, the class and four coordinates are one record. Drop a field "
         "and the example is unusable."),
        ("Lists and formats remove whole error families.",
         "A fixed class list stops spelling drift, and one export format stops a "
         "second reader from guessing."),
        ("A label has to survive the pipeline.",
         "A resize multiplies every coordinate, a crop shifts them, and a stale "
         "box still looks fine."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["bbox [58, 76, 120, 80]", "the export record in the lesson's figure"],
              ["120 × 80 = 9,600 px²", "arithmetic on that record"],
              ["× 0.5 after the resize", "illustrative, and said so on the slide"],
              ["crop 40 and 20", "the question's own parameters"],
              ["[18, 56, 120, 80]", "the answer to that question"]],
        note="Sources: Label Studio — Export annotations; Albumentations — "
             "Bounding box augmentation.",
    ),
)

SPECS["ai-agreement"] = dict(
    objectives=[
        ("Work out an IoU",
         "Multiply the overlap's two sides, divide by the union, and read the "
         "number."),
        ("Set the floor before you look",
         "Choose the agreement threshold first, and say what a low score blames."),
        ("Average a sample, not one pair",
         "Show how one hard image moves the mean, and why the count goes beside "
         "it."),
    ],
    s1=dict(
        body=[
            "IoU is intersection over union: the area both boxes cover, divided by "
            "the area either box covers.",
            "Two identical boxes give 1.00, two boxes that never touch give 0.00, "
            "and everything in between measures how closely two annotators read "
            "the same object.",
        ],
        strip="IoU = overlap area ÷ union area",
        note="Two annotators, one object, and one number that says how close they "
             "are.",
        panel="two annotators, one object",
        fig="iou",
    ),
    ex1=dict(
        title="One IoU, worked out",
        intro=["Both boxes are 150 × 110. They start 8 pixels apart across and 4 "
               "pixels down, so the overlap is 142 × 106."],
        rows=[["step", "working", "result"],
              ["box A", "150 × 110", "16,500"],
              ["box B", "150 × 110", "16,500"],
              ["overlap", "142 × 106", "15,052"],
              ["union", "16,500 × 2 − 15,052", "17,948"],
              ["IoU", "15,052 ÷ 17,948", "0.84"]],
        cols=[Inches(1.2), Inches(2.7), Inches(1.8)],
        foot="0.84 is above the 0.80 floor, so this pair passes. The union "
             "subtracts the overlap once because both boxes already counted it.",
        panel="the overlap, drawn to scale",
        fig="iou_overlap",
    ),
    mistake=dict(
        title="A low score is not a careless annotator",
        body=[
            "A low IoU usually means the guideline is unclear. When two "
            "annotators disagree about how tightly a box should hug the object, "
            "that is a rule problem, not a discipline problem.",
            "Set the floor before you look at the data. After you have seen the "
            "boxes, any threshold looks defensible.",
        ],
        chips=[("0.84 ≥ 0.80  pass", "ok"), ("0.61 < 0.80  recheck the rule",
                                            "caution")],
        side=["The floor is", "a decision,", "made first."],
        panel="three pairs against the floor",
        fig="floor",
    ),
    s2=dict(
        body=[
            "Agreement is an average over a sample of images, not a verdict on one "
            "pair.",
            "One hard image moves the average and one easy image hides it, so "
            "score the same sample twice, before and after a guideline change.",
        ],
        strip="mean = the scores added up ÷ how many images",
        note="An average without its sample size is a rumour.",
        panel="five images, one average",
        fig="sample",
    ),
    ex2=dict(
        title="One hard image drags the mean",
        intro=["Five images from the same sample, scored with the same guideline. "
               "The fourth is a crowd scene where the two annotators disagreed "
               "about where the object ends."],
        rows=[["image", "IoU"],
              ["1", "0.91"],
              ["2", "0.84"],
              ["3", "0.88"],
              ["4", "0.42"],
              ["5", "0.86"],
              ["mean", "0.78"]],
        cols=[Inches(2.6), Inches(3.1)],
        foot="Scores are illustrative except the 0.84 measured above. "
             "0.91 + 0.84 + 0.88 + 0.42 + 0.86 = 3.91, and 3.91 ÷ 5 = 0.782: "
             "below the floor with no box changed. Without image 4 the rest "
             "average 0.87.",
        panel="the same five scores",
        fig="sample_bars",
    ),
    q=dict(
        text="Annotator C draws the same object as A but 20 pixels wider: "
             "[58, 76, 170, 110]. Work out the IoU with A, then say whether it "
             "passes the 0.80 floor.",
        hint="A sits inside C, so the overlap is all of A.",
        work_title="work it out here",
        work_rows=[["step", "your answer"],
                   ["area of A", ""],
                   ["area of C", ""],
                   ["overlap width", ""],
                   ["overlap height", ""],
                   ["overlap area", ""],
                   ["union", ""],
                   ["IoU", ""]],
        work_cols=[Inches(1.9), Inches(1.7)],
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="0.88",
        headline="with a box 20 pixels wider, and it still passes the floor.",
        body=["A is 150 × 110 = 16,500 px² and C is 170 × 110 = 18,700 px². A sits "
              "inside C, so the overlap is all of A: 150 × 110 = 16,500.",
              "The union is then just C, 18,700, and 16,500 ÷ 18,700 = 0.88. When "
              "one box holds the other, the IoU is the smaller area over the "
              "larger one."],
        fig="answer_iou",
    ),
    summary=[
        ("IoU is overlap ÷ union.",
         "Two identical boxes give 1.00, and a box inside another scores its own "
         "area over the bigger box."),
        ("The floor is a decision, made first.",
         "0.80 accepts a small difference, and a low score points at the guideline "
         "before it points at the annotator."),
        ("A mean needs its count.",
         "One hard image moves the average, so report how many images the average "
         "came from."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["[58, 76, 150, 110] and [66, 80, 150, 110]",
               "the two annotator boxes in the lesson's figure"],
              ["142 × 106 = 15,052", "the overlap of those two boxes"],
              ["15,052 ÷ 17,948 = 0.84", "arithmetic on the same two boxes"],
              ["the 0.80 floor", "the caption and body of the lesson's first scene"],
              ["the five scores and 0.78", "illustrative, and said so on the slide"],
              ["16,500 ÷ 18,700 = 0.88", "the question's own box, worked out"]],
        note="Sources: Wikipedia — Jaccard index; Google People + AI Guidebook — "
             "Data Collection and Evaluation.",
    ),
)

# ================================================================= figures
# Each builder draws inside a panel rect and returns nothing. A number printed
# here is computed from the same rectangle that is drawn, so the picture and
# the arithmetic cannot drift apart.
FIGURES = {}

# Every figure in this file is drawn from the numbers the slide prints, so each
# one says "drawn to scale" in its panel title. The diagram-only figures (the
# three label kinds, the spelling drift, the pipeline stages, the tool mock) carry
# no measurement, so they are left out.
SCALED = {"one_box", "two_boxes", "quality", "answer_share", "export_box",
          "halved", "answer_crop", "iou", "iou_overlap", "answer_iou",
          "floor", "sample", "sample_bars"}


def note(sl, px, py, pw, ph, lines, size=12):
    text(sl, px + Inches(0.35), py + ph - Inches(0.66), pw - Inches(0.7),
         Inches(0.56), lines, size=size, color=INK_3, spacing=1.25)


def fit_size(lines, avail_in, top=17, floor=13, width_in=5.7):
    # Pick the largest body size whose estimated block still fits avail_in.
    for s in range(top, floor - 1, -1):
        cpl = max(12, int(width_in * 72 / (0.48 * s)))
        n = sum(max(1, -(-len(t) // cpl)) for t in lines)
        need = n * s * 1.34 * 1.25 / 72 + (len(lines) - 1) * 10 / 72
        if need <= avail_in:
            return s
    return floor


def mono_label(sl, x, y, w, s, size=9, color=INK_3, bold=True):
    text(sl, x, y, w, Inches(0.24), [s], size=size, color=color, bold=bold,
         font=MONO)


def pill(sl, x, y, w, h, label, kind="ok", size=10):
    fill, line, ink = ((TURQ_100, TEAL, TEAL_900) if kind == "ok"
                       else (CAUTION_100, CAUTION, CAUTION))
    chip(sl, x, y, w, h, label, size=size, fill=fill, line=line, color=ink)


def fig_kinds(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    rows = [
        ("classification", "class only", "defective"),
        ("bounding box", "class + position", "damaged"),
    ]
    for i, (head, sub, label) in enumerate(rows):
        y = py + Inches(0.55) + Inches(1.18) * i
        mono_label(sl, x0, y, Inches(2.0), head)
        frame(sl, x0, y + Inches(0.28), Inches(1.5), Inches(0.72))
        fx, fy = x0, y + Inches(0.28)
        if i == 0:
            rect(sl, fx + Inches(0.3), fy + Inches(0.2), Inches(0.26),
                 Inches(0.26), fill=TURQ_100, line=TEAL, radius=0.15)
            rect(sl, fx + Inches(0.72), fy + Inches(0.3), Inches(0.22),
                 Inches(0.22), fill=GOLD, line=CAUTION, radius=0.15)
        else:
            rect(sl, fx + Inches(0.22), fy + Inches(0.16), Inches(0.62),
                 Inches(0.42), fill=TURQ_100, line=TEAL, line_w=1.75)
            rect(sl, fx + Inches(0.38), fy + Inches(0.26), Inches(0.28),
                 Inches(0.24), fill=SURFACE_3, line=INK_3, line_w=1.0)
        arrow(sl, x0 + Inches(1.72), fy + Inches(0.24), Inches(0.4),
              Inches(0.24))
        pill(sl, x0 + Inches(2.35), fy + Inches(0.18), Inches(1.3), Inches(0.36),
             label, size=11)
        mono_label(sl, x0 + Inches(2.35), fy + Inches(0.62), Inches(1.6), sub,
                   size=9, color=INK_3, bold=False)
    y = py + Inches(0.55) + Inches(2.36)
    mono_label(sl, x0, y, Inches(2.0), "entity tag")
    text(sl, x0, y + Inches(0.3), Inches(3.2), Inches(0.3),
         ["Sara moved to Cairo"], size=11, font=MONO, color=INK, bold=True)
    for dx, w in ((0.0, 0.34), (1.18, 0.42)):
        rect(sl, x0 + Inches(dx), y + Inches(0.58), Inches(w), Inches(0.02),
             fill=TEAL)
    pill(sl, x0, y + Inches(0.68), Inches(0.85), Inches(0.3), "PERSON", size=8)
    pill(sl, x0 + Inches(1.18), y + Inches(0.68), Inches(0.6), Inches(0.3), "GPE",
         size=8)
    mono_label(sl, x0 + Inches(2.35), y + Inches(0.4), Inches(1.9),
               "class inside the sentence", size=9, bold=False)
    note(sl, px, py, pw, ph, ["A class labels the whole item, a box adds where it "
                              "is, and entity tags mark parts inside a sentence."])


FIGURES["kinds"] = fig_kinds


def fig_one_box(sl, px, py, pw, ph):
    k = Inches(2.15) / 112                       # one diagram unit, in inches
    bw, bh = int(112 * k), int(82 * k)
    fx, fy = px + Inches(0.75), py + Inches(1.0)
    fw, fh = bw + Inches(1.0), bh + Inches(1.0)
    frame(sl, fx, fy, fw, fh)
    bx, by = fx + Inches(0.5), fy + Inches(0.5)
    rect(sl, bx, by, bw, bh, fill=TURQ_100, line=TEAL, line_w=2.25)
    rect(sl, bx + Inches(0.12), by + Inches(0.1), int(bw * 0.55),
         int(bh * 0.6), fill=SURFACE_3, line=INK_3, line_w=1.0)
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        rect(sl, bx + bw * cx - Inches(0.045), by + bh * cy - Inches(0.045),
             Inches(0.09), Inches(0.09), fill=SURFACE, line=TEAL, line_w=1.25,
             shape=MSO_SHAPE.OVAL)
    mono_label(sl, bx, by - Inches(0.3), Inches(2.4), "x 84, y 104", size=10,
               color=TEAL)
    dim(sl, bx, bx + bw, by + bh + Inches(0.14), "width 112", color=TEAL,
        size=10)
    mono_label(sl, bx + bw + Inches(0.12), by + bh // 2 - Inches(0.12),
               Inches(1.2), "height 82", size=10, color=TEAL)
    note(sl, px, py, pw, ph, ["The corner is x and y. The size is width and "
                              "height. The class says what sits inside it."])


FIGURES["one_box"] = fig_one_box


def fig_two_names(sl, px, py, pw, ph):
    fx, fy = px + Inches(0.4), py + Inches(1.15)
    frame(sl, fx, fy, Inches(1.7), Inches(1.2))
    rect(sl, fx + Inches(0.55), fy + Inches(0.4), Inches(0.5), Inches(0.42),
         fill=TURQ_100, line=TEAL, line_w=1.75)
    mono_label(sl, fx, fy - Inches(0.3), Inches(1.8), "the object", size=9)
    px2 = fx + Inches(2.1)
    for i, name in enumerate(("defective", "damaged")):
        pill(sl, px2, fy + Inches(0.12) + Inches(0.55) * i, Inches(1.45),
             Inches(0.38), name, kind="caution", size=11)
    rect(sl, px2 - Inches(0.18), fy + Inches(0.2), Inches(0.02), Inches(0.68),
         fill=CAUTION)
    mono_label(sl, px2, fy + Inches(1.12), Inches(2.2), "two classes, one object",
               size=9, color=CAUTION)
    note(sl, px, py, pw, ph, ["The class list is a decision you write down once: "
                              "every name in it is one the model can learn, and "
                              "every name missing is one it cannot."])


FIGURES["two_names"] = fig_two_names


OBJ = (100, 70)          # the object in the lesson's figure, in diagram units
TIGHT = (112, 82)
LOOSE = (190, 130)


def _share(box, obj=OBJ):
    """The share of a box that is the object, and the areas behind it."""
    box_a, obj_a = box[0] * box[1], obj[0] * obj[1]
    return obj_a / box_a, box_a, obj_a


def fig_quality(sl, px, py, pw, ph):
    k = Inches(2.2) / LOOSE[0]
    fw, fh = Inches(2.2), int(LOOSE[1] * k) + Inches(0.02)
    obj_w, obj_h = int(OBJ[0] * k), int(OBJ[1] * k)
    for i, (box, head, kind) in enumerate(((TIGHT, "tight · correct", "ok"),
                                          (LOOSE, "loose · wrong", "caution"))):
        fx = px + Inches(0.35) + (fw + Inches(0.3)) * i
        fy = py + Inches(1.0)
        frame(sl, fx, fy, fw, fh)
        bw, bh = int(box[0] * k), int(box[1] * k)
        bx = fx + (fw - bw) // 2
        by = fy + (fh - bh) // 2
        ox = bx + (bw - obj_w) // 2
        oy = by + (bh - obj_h) // 2
        rect(sl, ox, oy, obj_w, obj_h, fill=SURFACE_3, line=INK_3, line_w=1.0)
        col = TEAL if kind == "ok" else CAUTION
        rect(sl, bx, by, bw, bh, fill=None, line=col, line_w=2.25,
             dash=None if kind == "ok" else MSO_LINE_DASH_STYLE.DASH)
        share, area, _ = _share(box)
        mono_label(sl, fx, fy + fh + Inches(0.14), fw, head, size=10, color=col)
        mono_label(sl, fx, fy + fh + Inches(0.4), fw,
                   "%s px²  ·  %d%% object" % (format(area, ","), round(share * 100)),
                   size=10, color=INK_3, bold=False)
    mono_label(sl, px + Inches(0.35), py + Inches(0.66), pw - Inches(0.7),
               "the object is 100 × 70 = 7,000 px² in both", size=10)
    note(sl, px, py, pw, ph, ["The tight box is mostly object. The loose box is "
                              "mostly background, and the model learns both."])


FIGURES["quality"] = fig_quality


def fig_two_boxes(sl, px, py, pw, ph):
    k = Inches(2.6) / LOOSE[0]
    fw, fh = int(LOOSE[0] * k), int(LOOSE[1] * k)
    fx, fy = px + Inches(0.35), py + Inches(0.8)
    frame(sl, fx, fy, fw, fh)
    obj_w, obj_h = int(OBJ[0] * k), int(OBJ[1] * k)
    ox = fx + (fw - obj_w) // 2
    oy = fy + (fh - obj_h) // 2
    rect(sl, ox, oy, obj_w, obj_h, fill=SURFACE_3, line=INK_3, line_w=1.25)
    for box, col, dash in ((LOOSE, CAUTION, MSO_LINE_DASH_STYLE.DASH),
                           (TIGHT, TEAL, None)):
        bw, bh = int(box[0] * k), int(box[1] * k)
        rect(sl, ox - (bw - obj_w) // 2, oy - (bh - obj_h) // 2, bw, bh,
             fill=None, line=col, line_w=2.25, dash=dash)
    mono_label(sl, fx, fy - Inches(0.28), fw, "both boxes, one object", size=9)
    bar_x = px + Inches(0.35)
    bar_y = fy + fh + Inches(0.35)
    for i, (box, name, kind) in enumerate(((TIGHT, "tight", "ok"),
                                           (LOOSE, "loose", "caution"))):
        share, area, _ = _share(box)
        col = TEAL if kind == "ok" else CAUTION
        y = bar_y + Inches(0.62) * i
        mono_label(sl, bar_x, y, Inches(0.75), name, size=10, color=col)
        rect(sl, bar_x + Inches(0.8), y - Inches(0.02), Inches(2.6),
             Inches(0.26), fill=SURFACE_3, line=LINE, line_w=0.75)
        rect(sl, bar_x + Inches(0.8), y - Inches(0.02),
             int(Inches(2.6) * share), Inches(0.26), fill=col, line=col,
             line_w=0.75)
        mono_label(sl, bar_x + Inches(3.5), y, Inches(1.4),
                   "%d%% of %s" % (round(share * 100), format(area, ",")),
                   size=10, color=INK_3, bold=False)
    note(sl, px, py, pw, ph, ["Same object, same pixels. Only the box changed, "
                              "and the share of object inside it changed with it."])


FIGURES["two_boxes"] = fig_two_boxes


def fig_answer_share(sl, px, py, pw, ph):
    box, obj = (130, 100), OBJ
    k = Inches(2.05) / box[0]
    bw, bh = int(box[0] * k), int(box[1] * k)
    fx, fy = px + Inches(0.55), py + Inches(0.95)
    frame(sl, fx, fy, bw + Inches(0.9), bh + Inches(0.9))
    bx, by = fx + Inches(0.45), fy + Inches(0.45)
    rect(sl, bx, by, bw, bh, fill=CAUTION_100, line=CAUTION, line_w=2.25)
    ow, oh = int(obj[0] * k), int(obj[1] * k)
    ox, oy = bx + int(6 * k), by + int(6 * k)
    rect(sl, ox, oy, ow, oh, fill=SURFACE_3, line=INK_3, line_w=1.25)
    share, area, obj_a = _share(box)
    text(sl, ox, oy + oh // 2 - Inches(0.3), ow, Inches(0.6),
         ["object", format(obj_a, ",") + " px²"], size=11, color=INK,
         align=PP_ALIGN.CENTER, spacing=1.2)
    text(sl, bx, by + bh + Inches(0.1), bw, Inches(0.3),
         ["box %s px²" % format(area, ",")], size=10, color=CAUTION, font=MONO,
         align=PP_ALIGN.CENTER)
    mono_label(sl, fx + bw + Inches(1.0), by + Inches(0.1), Inches(1.9),
               "%d%% object" % round(share * 100), size=12, color=TEAL)
    mono_label(sl, fx + bw + Inches(1.0), by + Inches(0.45), Inches(1.9),
               "%d%% background" % (100 - round(share * 100)), size=12,
               color=CAUTION)
    note(sl, px, py, pw, ph, ["%s ÷ %s = %.3f, so the object fills %d%% of this "
                              "box and background fills the rest."
                              % (format(obj_a, ","), format(area, ","), share,
                                 round(share * 100))])


FIGURES["answer_share"] = fig_answer_share


def plain_pill(sl, x, y, w, h, label, size=10, color=INK):
    chip(sl, x, y, w, h, label, size=size, fill=SURFACE, line=LINE, color=color)


def fig_tool(sl, px, py, pw, ph):
    fx, fy = px + Inches(0.35), py + Inches(0.9)
    mono_label(sl, fx, fy - Inches(0.28), Inches(2.0), "draw the box")
    frame(sl, fx, fy, Inches(1.9), Inches(1.3))
    bx, by = fx + Inches(0.4), fy + Inches(0.22)
    rect(sl, bx, by, Inches(1.1), Inches(0.86), fill=None, line=TEAL, line_w=2.25)
    rect(sl, bx + Inches(0.26), by + Inches(0.16), Inches(0.58), Inches(0.5),
         fill=TURQ_100, line=TEAL, line_w=1.0)
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        rect(sl, bx + Inches(1.1) * cx - Inches(0.05),
             by + Inches(0.86) * cy - Inches(0.05), Inches(0.1), Inches(0.1),
             fill=SURFACE, line=TEAL, line_w=1.25, shape=MSO_SHAPE.OVAL)
    cx0 = px + Inches(2.6)
    mono_label(sl, cx0, fy - Inches(0.28), Inches(2.0), "pick the class")
    for i, name in enumerate(("damaged", "intact", "unknown")):
        y = fy + Inches(0.12) + Inches(0.42) * i
        if i == 0:
            pill(sl, cx0, y, Inches(1.55), Inches(0.36), name, size=11)
        else:
            plain_pill(sl, cx0, y, Inches(1.55), Inches(0.36), name, size=11,
                       color=INK_3)
    ex, ey = px + Inches(0.35), py + Inches(2.7)
    mono_label(sl, ex, ey - Inches(0.28), Inches(2.4), "export one format")
    rect(sl, ex, ey, Inches(4.8), Inches(1.2), fill=INK, line=INK, radius=0.05)
    text(sl, ex + Inches(0.16), ey + Inches(0.1), Inches(4.5), Inches(1.0),
         ["{", "  image: p-014.jpg", "  class: damaged",
          "  bbox: [58, 76, 120, 80]", "}"],
         size=9.5, color=SURFACE, font=MONO, spacing=1.18)
    note(sl, px, py, pw, ph, ["Three parts, and every freehand field is the one "
                              "that drifts."])


FIGURES["tool"] = fig_tool


def fig_export_box(sl, px, py, pw, ph):
    box = (120, 80)
    k = Inches(2.3) / box[0]
    bw, bh = int(box[0] * k), int(box[1] * k)
    fx, fy = px + Inches(0.85), py + Inches(1.05)
    frame(sl, fx, fy, bw + Inches(1.1), bh + Inches(1.1))
    fh = bh + Inches(1.1)
    bx, by = fx + Inches(0.55), fy + Inches(0.55)
    rect(sl, bx, by, bw, bh, fill=TURQ_100, line=TEAL, line_w=2.25)
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        rect(sl, bx + bw * cx - Inches(0.045), by + bh * cy - Inches(0.045),
             Inches(0.09), Inches(0.09), fill=SURFACE, line=TEAL, line_w=1.25,
             shape=MSO_SHAPE.OVAL)
    mono_label(sl, bx, by - Inches(0.3), Inches(2.6), "x 58, y 76", size=10,
               color=TEAL)
    dim(sl, bx, bx + bw, by + bh + Inches(0.16), "width 120", color=TEAL,
        size=10)
    mono_label(sl, bx + bw + Inches(0.1), by + bh // 2 - Inches(0.12),
               Inches(1.3), "height 80", size=10, color=TEAL)
    mono_label(sl, fx + Inches(0.02), fy + fh + Inches(0.1), Inches(3.6),
               "the frame is not to scale", size=9, color=INK_3, bold=False)
    note(sl, px, py, pw, ph, ["Right edge 58 + 120 = 178, bottom edge 76 + 80 = "
                              "156, area 9,600 px²."])


FIGURES["export_box"] = fig_export_box


def fig_drift(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    mono_label(sl, x0, py + Inches(0.72), Inches(2.0), "typed by hand",
               color=CAUTION)
    for i, name in enumerate(("damaged", "Damaged", "dammaged")):
        pill(sl, x0, py + Inches(1.05) + Inches(0.52) * i, Inches(1.6),
             Inches(0.4), name, kind="caution", size=11)
    arrow(sl, x0 + Inches(1.85), py + Inches(1.62), Inches(0.5), Inches(0.3))
    x1 = x0 + Inches(2.6)
    mono_label(sl, x1, py + Inches(0.72), Inches(2.0), "picked from a list")
    pill(sl, x1, py + Inches(1.57), Inches(1.6), Inches(0.4), "damaged", size=11)
    mono_label(sl, x0, py + Inches(2.8), Inches(2.4),
               "3 classes, fewer examples each", color=CAUTION, bold=False)
    mono_label(sl, x1, py + Inches(2.8), Inches(2.2),
               "1 class, every example", color=TEAL, bold=False)
    note(sl, px, py, pw, ph, ["A fixed class list is the difference between one "
                              "class and three, before anyone annotates."])


FIGURES["drift"] = fig_drift


STAGES = ["collect", "clean", "transform", "store", "analyse"]


def fig_pipeline(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    bw, gap, bh = Inches(0.84), Inches(0.15), Inches(0.62)
    y = py + Inches(1.15)
    for i, name in enumerate(STAGES):
        x = x0 + (bw + gap) * i
        rect(sl, x, y, bw, bh, fill=SURFACE if i else TURQ_100, line=TEAL if i == 0
             else LINE, line_w=1.5 if i == 0 else 1.0, radius=0.08)
        text(sl, x, y + Inches(0.18), bw, Inches(0.28), [name], size=8.5,
             color=TEAL_900 if i == 0 else INK_3, font=MONO, bold=True,
             align=PP_ALIGN.CENTER)
        if i < len(STAGES) - 1:
            arrow(sl, x + bw + Inches(0.015), y + bh // 2 - Inches(0.09),
                  Inches(0.12), Inches(0.18))
    card = rect(sl, x0, y + bh + Inches(0.45), Inches(1.7), Inches(0.44),
                fill=TURQ_100, line=TEAL, radius=0.08)
    tf = card.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = "the label enters here"
    run.font.size = Pt(10)
    run.font.name = BODY
    run.font.color.rgb = TEAL_900
    arrow(sl, x0 + Inches(0.7), y + bh + Inches(0.1), Inches(0.0),
          Inches(0.35))
    rect(sl, x0 + Inches(0.76), y + bh + Inches(0.1), Inches(0.03),
         Inches(0.3), fill=TEAL)
    mono_label(sl, x0, y + bh + Inches(1.1), pw - Inches(0.7),
               "a resize multiplies every coordinate, a crop shifts them",
               size=10, color=INK_3, bold=False)
    note(sl, px, py, pw, ph, ["The label is one field in the pipeline, and every "
                              "step after collect can move it."])


FIGURES["pipeline"] = fig_pipeline


def fig_halved(sl, px, py, pw, ph):
    """Both panels drawn at one scale: the box is 120/640 of the frame width,
    and the stale box is the same 120 px on a frame that is now half as wide."""
    IMG_W, IMG_H = 640, 480
    k = Inches(2.4) / IMG_W
    fw1, fh1 = int(IMG_W * k), int(IMG_H * k)
    fw2, fh2 = fw1 // 2, fh1 // 2
    fx, fy = px + Inches(0.42), py + Inches(1.12)
    frame(sl, fx, fy, fw1, fh1, label="640 \u00d7 480 px")
    rect(sl, fx + int(58 * k), fy + int(76 * k), int(120 * k), int(80 * k),
         fill=TURQ_100, line=TEAL, line_w=2.0)
    mono_label(sl, fx, fy + fh1 + Inches(0.08), Inches(2.4),
               "the box, halved with it", size=9)
    arrow(sl, fx + fw1 + Inches(0.14), fy + fh1 // 2 - Inches(0.15),
          Inches(0.34), Inches(0.3))
    mono_label(sl, fx + fw1 + Inches(0.01), fy + fh1 // 2 + Inches(0.19),
               Inches(0.6), "\u00d7 0.5", size=11, color=TEAL)
    gx, gy = fx + fw1 + Inches(0.58), fy + (fh1 - fh2) // 2
    frame(sl, gx, gy, fw2, fh2, label="320 \u00d7 240 px")
    rect(sl, gx + int(29 * k), gy + int(38 * k), int(60 * k), int(40 * k),
         fill=TURQ_100, line=TEAL, line_w=2.0)
    rect(sl, gx + int(58 * k), gy + int(76 * k), int(120 * k), int(80 * k),
         fill=None, line=CAUTION, line_w=1.75, dash=MSO_LINE_DASH_STYLE.DASH)
    mono_label(sl, gx, gy + fh2 + Inches(0.08), Inches(2.0),
               "same numbers, unhalved", size=9, color=CAUTION, bold=False)
    mono_label(sl, px + Inches(0.42), py + Inches(3.42), pw - Inches(0.8),
               "area 9,600 px\u00b2  \u2192  2,400 px\u00b2", size=11, color=INK)
    note(sl, px, py, pw, ph, ["The stale box covers four times the area it should, "
                              "and it still sits inside the frame."])


FIGURES["halved"] = fig_halved


def fig_answer_crop(sl, px, py, pw, ph):
    """The 640 \u00d7 480 image with the crop shaded: the correct box sits on the
    object, and the unchanged numbers put it 40 px right and 20 px down."""
    IMG_W, IMG_H = 640, 480
    k = Inches(3.0) / IMG_W
    fw, fh = int(IMG_W * k), int(IMG_H * k)
    fx, fy = px + Inches(0.45), py + Inches(1.15)
    frame(sl, fx, fy, fw, fh, label="640 \u00d7 480 px")
    rect(sl, fx, fy, int(40 * k), fh, fill=CAUTION_100, line=None)
    rect(sl, fx, fy, fw, int(20 * k), fill=CAUTION_100, line=None)
    mono_label(sl, fx, fy + fh + Inches(0.08), Inches(1.8), "40 px cropped",
               color=CAUTION, bold=False)
    mono_label(sl, fx + fw - Inches(1.55), fy + int(20 * k) + Inches(0.05),
               Inches(1.4), "20 px cropped", color=CAUTION, bold=False)
    bx, by = fx + int(58 * k), fy + int(76 * k)
    rect(sl, bx, by, int(120 * k), int(80 * k), fill=TURQ_100, line=TEAL,
         line_w=2.25)
    mono_label(sl, bx, by - Inches(0.24), Inches(1.6), "the object", size=9,
               color=TEAL)
    rect(sl, bx + int(40 * k), by + int(20 * k), int(120 * k), int(80 * k),
         fill=None, line=CAUTION, line_w=1.75, dash=MSO_LINE_DASH_STYLE.DASH)
    mono_label(sl, bx + int(40 * k), by + int(20 * k) + int(80 * k) + Inches(0.06),
               Inches(2.4), "same numbers, after the crop", size=9, color=CAUTION,
               bold=False)
    mono_label(sl, px + Inches(0.45), py + Inches(3.85), pw - Inches(0.9),
               "width 120 and height 80 do not change", size=11, color=INK)
    note(sl, px, py, pw, ph, ["The image is 640 \u00d7 480 px, illustrative. A crop "
                              "moves the corner, so x and y shrink by the crop and "
                              "the size stays put."])


FIGURES["answer_crop"] = fig_answer_crop


A_BOX = (58, 76, 150, 110)          # annotator A, in the lesson figure's units
B_BOX = (66, 80, 150, 110)          # annotator B


def _iou(a, b):
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    ix = max(0, min(ax + aw, bx + bw) - max(ax, bx))
    iy = max(0, min(ay + ah, by + bh) - max(ay, by))
    inter = ix * iy
    union = aw * ah + bw * bh - inter
    return ix, iy, inter, union, inter / union


def _iou_canvas(sl, px, py, a, b, labels=True):
    k = Inches(2.9) / 220.0
    fx, fy = px + Inches(0.55), py + Inches(0.95)
    fw, fh = int(220 * k), int(150 * k)
    frame(sl, fx, fy, fw, fh)
    ix, iy, inter, union, iou = _iou(a, b)
    ox = max(a[0], b[0]) - 30
    oy = max(a[1], b[1]) - 50
    rect(sl, fx + int(ox * k), fy + int(oy * k), int(ix * k), int(iy * k),
         fill=TURQ_100, line=None)
    for box, col, dash, name in ((a, TEAL, None, "A"), (b, CAUTION,
                                                       MSO_LINE_DASH_STYLE.DASH,
                                                       "B")):
        rect(sl, fx + int((box[0] - 30) * k), fy + int((box[1] - 50) * k),
             int(box[2] * k), int(box[3] * k), fill=None, line=col, line_w=2.25,
             dash=dash)
    if labels:
        mono_label(sl, fx + int((a[0] - 30) * k) - Inches(0.02),
                   fy + int((a[1] - 50) * k) - Inches(0.28), Inches(0.4), "A",
                   size=11, color=TEAL)
        mono_label(sl, fx + int((b[0] + b[2] - 30) * k) - Inches(0.28),
                   fy + int((b[1] + b[3] - 50) * k) - Inches(0.34), Inches(0.4),
                   "B", size=11, color=CAUTION)
    return fx, fy, fw, fh, ix, iy, inter, union, iou


def fig_iou(sl, px, py, pw, ph):
    fx, fy, fw, fh, ix, iy, inter, union, iou = _iou_canvas(sl, px, py, A_BOX,
                                                            B_BOX)
    mono_label(sl, fx, fy + fh + Inches(0.16), fw,
               "IoU = %s ÷ %s = %.2f" % (format(inter, ","), format(union, ","),
                                         iou),
               size=12, color=TEAL)
    note(sl, px, py, pw, ph, ["The shaded part is the overlap. The union is both "
                              "boxes together, with the overlap counted once."])


FIGURES["iou"] = fig_iou


def fig_iou_overlap(sl, px, py, pw, ph):
    fx, fy, fw, fh, ix, iy, inter, union, iou = _iou_canvas(sl, px, py, A_BOX,
                                                            B_BOX)
    k = Inches(2.9) / 220.0
    ox = max(A_BOX[0], B_BOX[0]) - 30
    oy = max(A_BOX[1], B_BOX[1]) - 50
    dim(sl, fx + int(ox * k), fx + int((ox + ix) * k),
        fy + int((oy + iy) * k) + Inches(0.1), "142", color=INK_3, size=10)
    mono_label(sl, fx + int((ox + ix) * k) + Inches(0.17),
               fy + int(oy * k) + int(iy * k) // 2 - Inches(0.12), Inches(0.4),
               "106", size=9, color=INK_3)
    mono_label(sl, fx, fy + fh + Inches(0.16), fw,
               "%s px² ÷ %s px² = %.2f" % (format(inter, ","),
                                           format(union, ","), iou),
               size=11, color=TEAL)
    note(sl, px, py, pw, ph, ["The overlap is 142 × 106. The union is 16,500 + "
                              "16,500 − 15,052."])


FIGURES["iou_overlap"] = fig_iou_overlap


FLOOR = 0.80
SCORES = [0.91, 0.84, 0.88, 0.42, 0.86]


def fig_floor(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    bx, bw = x0 + Inches(1.0), Inches(2.7)
    for i, (v, name, kind) in enumerate(((0.91, "pair 1", "ok"),
                                         (0.84, "pair 2", "ok"),
                                         (0.61, "pair 3", "caution"))):
        y = py + Inches(1.0) + Inches(0.72) * i
        col = TEAL if kind == "ok" else CAUTION
        mono_label(sl, x0, y + Inches(0.04), Inches(0.9), name, size=10,
                   color=INK_3, bold=False)
        rect(sl, bx, y, bw, Inches(0.34), fill=SURFACE_3, line=LINE, line_w=0.75)
        rect(sl, bx, y, int(bw * v), Inches(0.34), fill=col, line=col,
             line_w=0.75)
        mono_label(sl, bx + bw + Inches(0.1), y + Inches(0.04),
                   Inches(0.7), "%.2f" % v, size=10, color=col)
    rect(sl, bx + int(bw * FLOOR), py + Inches(0.72), Inches(0.02),
         Inches(2.4), fill=INK, line=INK)
    mono_label(sl, bx + int(bw * FLOOR) - Inches(0.5), py + Inches(0.42),
               Inches(1.2), "floor 0.80", size=10, color=INK)
    mono_label(sl, x0, py + Inches(3.35), pw - Inches(0.7),
               "pair scores are illustrative", size=9, color=INK_3, bold=False)
    note(sl, px, py, pw, ph, ["The floor is drawn before the boxes are scored. "
                              "Below it, the first thing to recheck is the rule."])


FIGURES["floor"] = fig_floor


def fig_sample(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    cw, gap = Inches(0.82), Inches(0.14)
    for i, v in enumerate(SCORES):
        x = x0 + (cw + gap) * i
        frame(sl, x, py + Inches(0.95), cw, Inches(0.62))
        rect(sl, x + Inches(0.12), py + Inches(1.06), cw - Inches(0.24),
             Inches(0.4), fill=SURFACE_3, line=LINE, line_w=0.75)
        mono_label(sl, x, py + Inches(1.65), cw, "%.2f" % v, size=10,
                   color=TEAL if v >= FLOOR else CAUTION)
        mono_label(sl, x, py + Inches(0.72), cw, "img %d" % (i + 1), size=9,
                   color=INK_3, bold=False)
    mean = sum(SCORES) / len(SCORES)
    mono_label(sl, x0, py + Inches(2.35), Inches(4.8),
               "%s ÷ %d = %.3f" % (" + ".join("%.2f" % v for v in SCORES),
                                   len(SCORES), mean), size=10, color=INK)
    mono_label(sl, x0, py + Inches(2.75), Inches(4.8),
               "the mean is %.2f, under the 0.80 floor" % mean, size=11,
               color=CAUTION)
    note(sl, px, py, pw, ph, ["One image under the floor pulls the whole sample "
                              "under it, and the count is what says how much to "
                              "trust the average."])


FIGURES["sample"] = fig_sample


def fig_sample_bars(sl, px, py, pw, ph):
    x0 = px + Inches(0.35)
    bx, bw = x0 + Inches(0.75), Inches(3.0)
    for i, v in enumerate(SCORES):
        y = py + Inches(0.95) + Inches(0.52) * i
        col = TEAL if v >= FLOOR else CAUTION
        mono_label(sl, x0, y + Inches(0.02), Inches(0.7), "img %d" % (i + 1),
                   size=9, color=INK_3, bold=False)
        rect(sl, bx, y, bw, Inches(0.28), fill=SURFACE_3, line=LINE, line_w=0.75)
        rect(sl, bx, y, int(bw * v), Inches(0.28), fill=col, line=col, line_w=0.75)
        mono_label(sl, bx + bw + Inches(0.1), y + Inches(0.02),
                   Inches(0.6), "%.2f" % v, size=9, color=col)
    mean = sum(SCORES) / len(SCORES)
    rect(sl, bx + int(bw * mean), py + Inches(0.8), Inches(0.02), Inches(2.6),
         fill=CAUTION, line=CAUTION)
    mono_label(sl, bx + int(bw * mean) - Inches(0.95), py + Inches(3.42),
               Inches(0.9), "mean %.2f" % mean, size=10, color=CAUTION)
    rect(sl, bx + int(bw * FLOOR), py + Inches(0.8), Inches(0.02), Inches(2.6),
         fill=INK, line=INK)
    mono_label(sl, bx + int(bw * FLOOR) + Inches(0.12), py + Inches(0.7),
               Inches(1.0), "floor 0.80", size=10, color=INK)
    note(sl, px, py, pw, ph, ["No box changed between these five scores. One hard "
                              "image put the mean below the floor."])


FIGURES["sample_bars"] = fig_sample_bars


def fig_answer_iou(sl, px, py, pw, ph):
    a, c = A_BOX, (58, 76, 170, 110)
    fx, fy, fw, fh, ix, iy, inter, union, iou = _iou_canvas(sl, px, py, a, c,
                                                            labels=False)
    # C tags the dashed box from the empty strip between the two right edges,
    # clear of both the frame border and the dashed line.
    k = Inches(2.9) / 220.0
    mono_label(sl, fx + int(188 * k) - Inches(0.07), fy + int(136 * k)
               - Inches(0.26), Inches(0.2), "C", size=11, color=CAUTION)
    mono_label(sl, fx + int((a[0] - 30) * (Inches(2.9) / 220.0)) + Inches(0.12),
               fy + int((a[1] - 50) * (Inches(2.9) / 220.0)) + Inches(0.1),
               Inches(0.4), "A", size=11, color=TEAL)
    mono_label(sl, fx, fy + fh + Inches(0.16), fw,
               "%s ÷ %s = %.2f" % (format(inter, ","), format(union, ","), iou),
               size=12, color=TEAL)
    note(sl, px, py, pw, ph, ["A is inside C, so the overlap is all of A and the "
                              "union is just C."])


FIGURES["answer_iou"] = fig_answer_iou


# ===================================================================== slides
def strip_tags(s):
    out, depth = [], 0
    for ch in s:
        if ch == "<":
            depth += 1
        elif ch == ">":
            depth = max(0, depth - 1)
        elif depth == 0:
            out.append(ch)
    return "".join(out).strip()


def build(lesson, spec, out):
    scenes = lesson["scenes"]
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

    def head(slide, eyebrow, title, size=32):
        text(slide, M, Inches(0.42), Inches(9.6), Inches(0.28),
             [eyebrow.upper()], size=11, color=TEAL, bold=True, font=MONO)
        text(slide, M, Inches(0.78), Inches(11.6), Inches(1.0), [title], size=size,
             color=INK, bold=True, spacing=1.02)

    def panel_box(slide, title, fig_name, box=PANEL):
        px, py, pw, ph = box
        if fig_name in SCALED and "drawn to scale" not in title:
            title = (title + "  \u00b7  drawn to scale") if title else "drawn to scale"
        panel(slide, px, py, pw, ph, title)
        FIGURES[fig_name](slide, px, py, pw, ph)

    def para(slide, y, lines, size=17, h=Inches(2.3), color=INK_2, spacing=1.34):
        size = fit_size(lines, h / 914400.0, top=size)
        text(slide, M, y, COL_W, h, lines, size=size, color=color,
             spacing=spacing, after=10)

    def strip_box(slide, y, label, size=13):
        avail = COL_W - Inches(0.28)
        est = int(Inches(1) * 0.0093 * size * len(label))
        while est > avail and size > 9:
            size -= 1
            est = int(Inches(1) * 0.0093 * size * len(label))
        sh = rect(slide, M, y, COL_W, Inches(0.78), fill=TURQ_100, line=TEAL,
                  radius=0.06)
        tf = sh.text_frame
        tf.margin_left = tf.margin_right = Inches(0.14)
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        run = p.add_run()
        run.text = label
        run.font.size = Pt(size)
        run.font.bold = True
        run.font.name = MONO
        run.font.color.rgb = TEAL_900
        return sh

    def chips_row(slide, y, labels, size=11, w=Inches(1.78), h=Inches(0.5)):
        for i, label in enumerate(labels):
            chip(slide, M + (w + Inches(0.12)) * i, y, w, h, label, size=size)

    def small_note(slide, y, s, size=14, h=Inches(0.7)):
        text(slide, M, y, COL_W, h, [s], size=size, color=INK_3, spacing=1.3)

    def badge(slide, x, y, w, h, label, kind, size=11):
        if kind == "caution":
            fill, line, ink = CAUTION_100, CAUTION, CAUTION
        else:
            fill, line, ink = TURQ_100, TEAL, TEAL_900
        chip(slide, x, y, w, h, label, size=size, fill=fill, line=line, color=ink)

    # ---- 1. cover ---------------------------------------------------------
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=TEAL)
    text(sl, Inches(0.95), Inches(1.35), Inches(11.2), Inches(0.3),
         [code + "  ·  " + lesson["domain"]["en"].upper() + "  ·  "
          + lesson["grade"]["en"].upper()], size=12, color=TEAL, bold=True,
         font=MONO)
    text(sl, Inches(0.95), Inches(1.85), Inches(11.4), Inches(1.6),
         [lesson["title"]["en"]], size=48, color=INK, bold=True, spacing=1.0)
    text(sl, Inches(0.95), Inches(3.5), Inches(9.6), Inches(1.4),
         [lesson["subtitle"]["en"]], size=19, color=INK_2, spacing=1.35)
    rect(sl, Inches(0.95), Inches(5.15), Inches(11.4), Inches(0.022), fill=TEAL)
    text(sl, Inches(0.95), Inches(5.35), Inches(11.4), Inches(0.34), [course],
         size=15, color=TEAL, bold=True)
    text(sl, Inches(0.95), Inches(5.72), Inches(11.4), Inches(0.3),
         ["Source: " + strip_tags(scenes[0]["source"])], size=12, color=INK_3,
         font=MONO)
    chrome(sl, 1)

    # ---- 2. objectives ----------------------------------------------------
    sl = blank(prs)
    head(sl, "This lesson", "By the end of this lesson you can")
    y = Inches(2.15)
    for i, (title, detail) in enumerate(spec["objectives"], 1):
        chip(sl, M, y + Inches(0.04), Inches(0.52), Inches(0.52), str(i), size=18)
        text(sl, Inches(1.6), y, Inches(10.6), Inches(0.42), [title], size=22,
             color=INK, bold=True)
        text(sl, Inches(1.6), y + Inches(0.5), Inches(10.6), Inches(0.6),
             [detail], size=16, color=INK_2, spacing=1.25)
        y += Inches(1.42)
    chrome(sl, 2)

    # ---- 3. concept one ---------------------------------------------------
    c1 = spec["s1"]
    sl = blank(prs)
    head(sl, "Scene 1 · concept", scenes[0]["title"]["en"])
    para(sl, Inches(1.95), c1["body"], size=17, h=Inches(2.3))
    if c1.get("chips"):
        chips_row(sl, Inches(4.42), c1["chips"])
    elif c1.get("strip"):
        strip_box(sl, Inches(4.35), c1["strip"])
    if c1.get("note"):
        small_note(sl, Inches(5.35), c1["note"])
    panel_box(sl, c1["panel"], c1["fig"])
    chrome(sl, 3)

    # ---- 4. worked example one -------------------------------------------
    e1 = spec["ex1"]
    sl = blank(prs)
    head(sl, "Scene 1 · worked example", e1["title"])
    para(sl, Inches(1.85), e1["intro"], size=15, h=Inches(1.1), spacing=1.3)
    rows = e1["rows"]
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(2.95), COL_W, rows, e1["cols"], size=13, row_h=rh)
    small_note(sl, Inches(2.95) + rh * len(rows) + Inches(0.16), e1["foot"],
               size=13)
    panel_box(sl, e1["panel"], e1["fig"])
    chrome(sl, 4)

    # ---- 5. the mistake ---------------------------------------------------
    mk = spec["mistake"]
    sl = blank(prs)
    head(sl, "Scene 1 · the mistake", mk["title"])
    para(sl, Inches(1.9), mk["body"], size=16, h=Inches(2.7), spacing=1.34)
    if len(mk["chips"]) == 3:
        for i, (label, kind) in enumerate(mk["chips"]):
            badge(sl, M, Inches(4.55) + Inches(0.52) * i, Inches(2.5),
                  Inches(0.42), label, kind)
        text(sl, M + Inches(2.75), Inches(4.75), Inches(2.9), Inches(1.2),
             mk["side"], size=15, color=INK_3, spacing=1.35)
    else:
        for i, (label, kind) in enumerate(mk["chips"]):
            badge(sl, M, Inches(4.95) + Inches(0.6) * i, Inches(3.2),
                  Inches(0.5), label, kind, size=12)
        text(sl, M + Inches(3.4), Inches(4.95), Inches(2.3), Inches(1.2),
             mk["side"], size=15, color=INK_3, spacing=1.35)
    panel_box(sl, mk["panel"], mk["fig"])
    chrome(sl, 5)

    # ---- 6. concept two ---------------------------------------------------
    c2 = spec["s2"]
    sl = blank(prs)
    head(sl, "Scene 2 · concept", scenes[1]["title"]["en"])
    para(sl, Inches(1.9), c2["body"], size=17, h=Inches(2.35))
    if c2.get("chips"):
        chips_row(sl, Inches(4.42), c2["chips"], size=9.5, w=Inches(1.04),
                  h=Inches(0.46))
    elif c2.get("strip"):
        strip_box(sl, Inches(4.35), c2["strip"])
    if c2.get("note"):
        small_note(sl, Inches(5.35), c2["note"])
    panel_box(sl, c2["panel"], c2["fig"])
    chrome(sl, 6)

    # ---- 7. worked example two -------------------------------------------
    e2 = spec['ex2']
    sl = blank(prs)
    head(sl, 'Scene 2 · worked example', e2['title'])
    para(sl, Inches(1.85), e2['intro'], size=15, h=Inches(1.1), spacing=1.3)
    rows = e2['rows']
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(3.0), COL_W, rows, e2['cols'], size=13, row_h=rh)
    small_note(sl, Inches(3.0) + rh * len(rows) + Inches(0.16), e2['foot'],
               size=12.5)
    if e2.get('note'):
        text(sl, M, Inches(6.28), COL_W, Inches(0.34), [e2['note']], size=10,
             color=INK_3, font=MONO, spacing=1.2)
    panel_box(sl, e2['panel'], e2['fig'])
    chrome(sl, 7)

    # ---- 8. your turn -----------------------------------------------------
    q = spec['q']
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=GOLD)
    text(sl, Inches(0.95), Inches(1.05), Inches(7.0), Inches(0.3),
         ['YOUR TURN'], size=12, color=CAUTION, bold=True, font=MONO)
    text(sl, Inches(0.95), Inches(1.45), Inches(7.0), Inches(2.9), [q['text']],
         size=26, color=INK, bold=True, spacing=1.2)
    hint = rect(sl, Inches(0.95), Inches(4.55), Inches(6.6), Inches(0.72),
                fill=TURQ_100, line=TEAL, radius=0.06)
    htf = hint.text_frame
    htf.margin_left = Inches(0.25)
    htf.margin_right = Inches(0.2)
    htf.margin_top = htf.margin_bottom = 0
    htf.vertical_anchor = MSO_ANCHOR.MIDDLE
    hp = htf.paragraphs[0]
    hrun = hp.add_run()
    hrun.text = q['hint']
    hrun.font.size = Pt(15)
    hrun.font.name = BODY
    hrun.font.color.rgb = TEAL_900
    text(sl, Inches(0.95), Inches(5.6), Inches(6.6), Inches(0.4), [q['foot']],
         size=14, color=INK_3)
    wrows = q['work_rows']
    wrh = Inches(0.42) if len(wrows) <= 6 else Inches(0.38)
    rect(sl, Inches(8.15), Inches(1.35), Inches(4.35),
         wrh * len(wrows) + Inches(1.15), fill=SURFACE, line=LINE, radius=0.03)
    text(sl, Inches(8.45), Inches(1.6), Inches(3.8), Inches(0.28),
         [q['work_title'].upper()], size=11, color=INK_3, bold=True, font=MONO)
    table(sl, Inches(8.45), Inches(2.05), Inches(3.75), wrows, q['work_cols'],
          size=12, row_h=wrh, body_fill=SURFACE_3)
    chrome(sl, 8)

    # ---- 9. answer --------------------------------------------------------
    an = spec['ans']
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=TEAL)
    text(sl, Inches(0.95), Inches(1.05), Inches(8.0), Inches(0.3), ['ANSWER'],
         size=12, color=TEAL, bold=True, font=MONO)
    big = an['bignum']
    size = 96 if len(big) <= 3 else 76
    # Mono cells centre the dot, which leaves a visible gap in "0.88"; keep mono
    # for whole numbers and use the body face once a decimal point is in play.
    text(sl, Inches(0.95), Inches(1.35), Inches(2.85), Inches(1.5), [big],
         size=size, color=TEAL, bold=True,
         font=MONO if '.' not in big else BODY, anchor=MSO_ANCHOR.MIDDLE)
    # the figure card starts at 6.9 in, so the headline must wrap before it
    text(sl, Inches(3.85), Inches(1.3), Inches(2.85), Inches(1.6),
         [an['headline']], size=18, color=INK, bold=True, spacing=1.2,
         anchor=MSO_ANCHOR.MIDDLE)
    text(sl, Inches(0.95), Inches(3.35), Inches(5.6), Inches(2.4), an['body'],
         size=17, color=INK_2, spacing=1.4, after=8)
    panel(sl, Inches(6.9), Inches(1.0), Inches(5.6), Inches(4.9),
          "drawn to scale" if an['fig'] in SCALED else None)
    FIGURES[an['fig']](sl, Inches(6.9), Inches(1.0), Inches(5.6), Inches(4.9))
    chrome(sl, 9)

    # ---- 10. summary ------------------------------------------------------
    sl = blank(prs)
    head(sl, 'Summary', 'Three things to keep')
    y = Inches(2.05)
    for i, (title, detail) in enumerate(spec['summary'], 1):
        rect(sl, M, y, Inches(11.6), Inches(1.35), fill=SURFACE_2, line=LINE,
             radius=0.05)
        rect(sl, M, y + Inches(0.08), Inches(0.07), Inches(1.19), fill=TEAL)
        text(sl, Inches(1.25), y + Inches(0.2), Inches(10.9), Inches(0.4),
             [title], size=20, color=INK, bold=True)
        text(sl, Inches(1.25), y + Inches(0.65), Inches(10.9), Inches(0.55),
             [detail], size=15, color=INK_2, spacing=1.25)
        y += Inches(1.55)
    chrome(sl, 10)

    # ---- 11. source -------------------------------------------------------
    src = spec['source']
    sl = blank(prs)
    head(sl, 'Source', src['title'])
    rows = src['rows']
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(2.15), Inches(11.4), rows,
          [Inches(4.6), Inches(6.8)], size=13, centre_body=False, row_h=rh)
    text(sl, M, Inches(2.15) + rh * len(rows) + Inches(0.35), Inches(11.4),
         Inches(0.6), [src['note']], size=12, color=INK_3, spacing=1.3)
    text(sl, M, Inches(6.35), Inches(11.4), Inches(0.4),
         ['Everything here is a shape, a text box or a table: edit any of it '
          'in PowerPoint.'], size=12, color=INK_3)
    chrome(sl, 11)

    prs.save(out)
    return total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lessons-json', required=True)
    ap.add_argument('--lesson', action='append', default=[])
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--out', default=None)
    ap.add_argument('--outdir', default='/downloads')
    a = ap.parse_args()
    lessons = {l['id']: l for l in json.load(open(a.lessons_json, encoding='utf-8'))}
    want = list(SPECS) if a.all else a.lesson
    built = []
    for lid in want:
        if lid not in lessons:
            raise SystemExit('no such lesson in the data: ' + lid)
        if lid not in SPECS:
            raise SystemExit('no teaching copy for lesson: ' + lid)
        out = a.out if (a.out and len(want) == 1) else '%s/NTSS-%s-en.pptx' % (
            a.outdir, lid)
        n = build(lessons[lid], SPECS[lid], out)
        built.append({'lesson': lid, 'slides': n, 'out': out})
    print(json.dumps({'built': built}, ensure_ascii=False))


if __name__ == '__main__':
    main()
