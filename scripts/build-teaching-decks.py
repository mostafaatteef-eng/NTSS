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
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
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
        panel="the box and the object",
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
        panel="the crop and the box",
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
        panel="the union and the overlap",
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
          "floor", "sample", "sample_bars", "bars", "split", "dots", "markers",
          "resize_box", "rotate_box"}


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
    # the dashed box is the same numbers moved by the crop: draw it first, so the
    # object's own outline stays unbroken where the two boxes overlap
    rect(sl, bx + int(40 * k), by + int(20 * k), int(120 * k), int(80 * k),
         fill=None, line=CAUTION, line_w=1.75, dash=MSO_LINE_DASH_STYLE.DASH)
    rect(sl, bx, by, int(120 * k), int(80 * k), fill=TURQ_100, line=TEAL,
         line_w=2.25)
    # both labels sit clear of every line: right of both boxes, and under them
    mono_label(sl, bx + int(160 * k) + Inches(0.10), by + Inches(0.05),
               Inches(1.0), "the object", size=9, color=TEAL)
    mono_label(sl, bx + int(40 * k),
               by + int(20 * k) + int(80 * k) + Inches(0.07),
               Inches(2.4), "same numbers, after the crop", size=8,
               color=CAUTION, bold=False)
    mono_label(sl, px + Inches(0.45), py + Inches(3.85), pw - Inches(0.9),
               "width 120 and height 80 do not change", size=11, color=INK)
    note(sl, px, py, pw, ph, ["The image is 640 \u00d7 480 px, illustrative. A crop "
                              "moves the corner, so x and y shrink by the crop and "
                              "the size stays put."])


FIGURES["answer_crop"] = fig_answer_crop


# ------------------------------------------------------- generic figures
# These take their data from the lesson's own numbers, so a new lesson is a
# SPECS entry plus a params dict, not a new drawing routine.
KIND_COL = {"ok": (TEAL, TURQ_100), "caution": (CAUTION, CAUTION_100),
            "ink": (INK_3, SURFACE_3)}


def fig_steps(sl, px, py, pw, ph, steps=None, gate=None, note_text=None):
    """A numbered vertical flow. One step can be marked as the gate."""
    steps = steps or []
    top = py + Inches(0.95)
    row = Inches(0.86)
    for i, (name, sub) in enumerate(steps):
        y = top + row * i
        is_gate = (gate is not None and i == gate)
        if is_gate:
            # The gate is a property of this row, so the row carries a band and
            # the label sits inside that band rather than floating in the card.
            rect(sl, px + Inches(0.26), y - Inches(0.1), pw - Inches(0.52),
                 Inches(0.62), fill=TURQ_100, line=None, radius=0.06)
        fill = TEAL if is_gate else TURQ_100
        ink = SURFACE if is_gate else TEAL_900
        sh = rect(sl, px + Inches(0.4), y, Inches(0.42), Inches(0.42), fill=fill,
                  line=TEAL, radius=0.2)
        tf = sh.text_frame
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        pp = tf.paragraphs[0]
        pp.alignment = PP_ALIGN.CENTER
        r = pp.add_run()
        r.text = str(i + 1)
        r.font.size = Pt(12)
        r.font.bold = True
        r.font.name = MONO
        r.font.color.rgb = ink
        text(sl, px + Inches(1.0), y - Inches(0.02), Inches(3.4), Inches(0.28),
             [name], size=14, color=INK, bold=True)
        text(sl, px + Inches(1.0), y + Inches(0.24), Inches(3.9), Inches(0.3),
             [sub], size=10, color=INK_3, spacing=1.15)
        if is_gate:
            chip(sl, px + pw - Inches(1.05), y + Inches(0.06), Inches(0.75),
                 Inches(0.3), "gate", size=9, fill=TEAL, line=TEAL,
                 color=SURFACE)
        if i < len(steps) - 1:
            rect(sl, px + Inches(0.6), y + Inches(0.44), Inches(0.02),
                 Inches(0.4), fill=LINE)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["steps"] = fig_steps


def fig_bars(sl, px, py, pw, ph, rows=None, vmax=1.0, unit="", note_text=None,
             caption=None, decimals=None):
    """Horizontal bars drawn from their values: bar length is value / vmax."""
    rows = rows or []
    x0 = px + Inches(2.15)
    span = Inches(2.75)
    # The value box must end at least 0.25in inside the card, and a long value
    # shrinks the bar instead of pushing its own box out of the panel.
    avail = pw - (x0 - px) - Inches(0.12) - Inches(0.25)
    top = py + (Inches(1.35) if caption else Inches(1.05))
    gap = Inches(0.78)
    if caption:
        mono_label(sl, px + Inches(0.4), py + Inches(0.72), pw - Inches(0.8),
                   caption, size=10)
    for i, (label, value, kind) in enumerate(rows):
        y = top + gap * i
        col, fill = KIND_COL.get(kind, KIND_COL["ink"])
        mono_label(sl, px + Inches(0.4), y + Inches(0.05), Inches(1.7), label,
                   size=10, color=col)
        if decimals is not None and not isinstance(value, int):
            _v = ("%." + str(int(decimals)) + "f") % value
        else:
            _v = (format(value, ",") if isinstance(value, int)
                  else ("%.4f" % value).rstrip("0").rstrip("."))
        vtxt = "%s%s" % (_v, unit)
        vw = min(Inches(1.45), Inches(0.098 * len(vtxt) + 0.14))
        bspan = min(span, avail - vw)
        if bspan < Inches(1.15):
            bspan = Inches(1.15)
        rect(sl, x0, y, bspan, Inches(0.34), fill=SURFACE_3, line=LINE, line_w=0.75)
        w = int(bspan * (float(value) / float(vmax)))
        rect(sl, x0, y, max(w, Inches(0.02)), Inches(0.34), fill=col, line=col,
             line_w=0.75)
        text(sl, x0 + bspan + Inches(0.12), y - Inches(0.02), vw,
             Inches(0.3), [vtxt],
             size=11, color=INK, bold=True, font=MONO)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["bars"] = fig_bars


def fig_split(sl, px, py, pw, ph, parts=None, total=None, unit="", label=None,
              note_text=None):
    """One bar cut into its parts, each part as wide as its share of the total."""
    parts = parts or []
    total = total or sum(p[1] for p in parts)
    span = Inches(4.2)
    x0 = px + Inches(0.55)
    y = py + Inches(1.45)
    x = x0
    for name, value, kind in parts:
        col, _ = KIND_COL.get(kind, KIND_COL["ink"])
        w = int(span * (float(value) / float(total)))
        rect(sl, x, y, max(w, Inches(0.015)), Inches(0.62), fill=col, line=None)
        x += w
    rect(sl, x0, y, span, Inches(0.62), fill=None, line=LINE, line_w=1.0)
    # a legend, not labels under the slices: a thin slice has no room for text
    for i, (name, value, kind) in enumerate(parts):
        col, _ = KIND_COL.get(kind, KIND_COL["ink"])
        ly = y + Inches(0.85) + Inches(0.34) * i
        rect(sl, x0, ly + Inches(0.05), Inches(0.17), Inches(0.17), fill=col,
             line=None)
        mono_label(sl, x0 + Inches(0.28), ly, Inches(1.9), name, size=9,
                   color=col, bold=False)
        mono_label(sl, x0 + Inches(2.1), ly, Inches(1.5),
                   "%s%s" % (format(value, ","), unit), size=10, color=INK)
    mono_label(sl, px + Inches(0.55), y - Inches(0.34), Inches(3.0),
               (label or "total %s%s" % (format(total, ","), unit)), size=10)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["split"] = fig_split


def fig_dots(sl, px, py, pw, ph, inside=None, outside=None, in_avg=None,
             out_avg=None, all_avg=None, note_text=None):
    """Who the frame reached: dots inside the frame, and the ones it missed."""
    inside = inside or []
    outside = outside or []
    d = Inches(0.13)
    step = Inches(0.235)
    fx, fy = px + Inches(0.55), py + Inches(1.15)
    cols = 6
    rows = (len(inside) + cols - 1) // cols
    fw = step * cols + Inches(0.2)
    fh = step * rows + Inches(0.2)
    frame(sl, fx, fy, fw, fh, label="the frame")
    for i in range(len(inside)):
        cx = fx + Inches(0.1) + step * (i % cols)
        cy = fy + Inches(0.1) + step * (i // cols)
        rect(sl, cx, cy, d, d, fill=TEAL, line=None, shape=MSO_SHAPE.OVAL)
    oy = fy + fh + Inches(0.35)
    for i in range(len(outside)):
        cx = fx + Inches(0.1) + step * (i % 5)
        cy = oy + step * (i // 5)
        rect(sl, cx, cy, d, d, fill=CAUTION, line=None, shape=MSO_SHAPE.OVAL)
    mono_label(sl, fx + fw + Inches(0.2), fy + Inches(0.05), Inches(1.9),
               "inside: %d" % len(inside), size=10, color=TEAL)
    mono_label(sl, fx + fw + Inches(0.2), fy + Inches(0.29), Inches(1.9),
               "average %s" % in_avg, size=10, color=TEAL, bold=False)
    mono_label(sl, fx + fw + Inches(0.2), oy, Inches(1.9),
               "outside: %d" % len(outside), size=10, color=CAUTION)
    mono_label(sl, fx + fw + Inches(0.2), oy + Inches(0.24), Inches(1.9),
               "average %s" % out_avg, size=10, color=CAUTION, bold=False)
    mono_label(sl, px + Inches(0.55), oy + Inches(0.62), pw - Inches(1.0),
               "all %d together: average %s" % (len(inside) + len(outside),
                                                all_avg), size=10, color=INK)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["dots"] = fig_dots


def fig_markers(sl, px, py, pw, ph, values=None, mean=None, median=None,
                vmax=None, note_text=None):
    """Every value as a dot on one axis, with the mean and the median marked."""
    values = values or []
    vmax = vmax or max(values)
    x0 = px + Inches(0.6)
    span = Inches(4.1)
    y = py + Inches(1.95)
    rect(sl, x0, y + Inches(0.55), span, Inches(0.014), fill=INK_3)
    # the axis labels sit centred on their own tick, so the far dot and the
    # value it carries read at the same place
    text(sl, x0 - Inches(0.3), y + Inches(0.72), Inches(0.6), Inches(0.24),
         ["0"], size=9, color=INK_3, bold=False, font=MONO,
         align=PP_ALIGN.CENTER)
    text(sl, x0 + span - Inches(0.35), y + Inches(0.72), Inches(0.7),
         Inches(0.24), [format(vmax, ",")], size=9, color=INK_3, bold=False,
         font=MONO, align=PP_ALIGN.CENTER)
    # dots that would collide are stacked upward, so five values in a narrow
    # band stay five readable dots instead of one blob
    prev_cx, level = None, 0
    for v in sorted(values):
        cx = x0 + int(span * (float(v) / float(vmax)))
        if prev_cx is not None and cx - prev_cx < Inches(0.15):
            level += 1
        else:
            level = 0
        prev_cx = cx
        rect(sl, cx - Inches(0.06), y - Inches(0.06) - Inches(0.17) * level,
             Inches(0.13), Inches(0.13),
             fill=TEAL, line=None, shape=MSO_SHAPE.OVAL)
    # the markers sit close together on a skewed axis, so their labels stack
    for row, (val, name, col) in enumerate(((median, "median", TEAL),
                                           (mean, "mean", CAUTION))):
        if val is None:
            continue
        cx = x0 + int(span * (float(val) / float(vmax)))
        rect(sl, cx, y - Inches(1.0), Inches(0.02), Inches(1.68), fill=col)
        mono_label(sl, cx - Inches(0.4), y + Inches(0.92) + Inches(0.26) * row,
                   Inches(1.9), "%s %s" % (name, val), size=9, color=col)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["markers"] = fig_markers


def fig_signals(sl, px, py, pw, ph, rows=None, note_text=None):
    """Three numbers, each with the question it answers about the same request.

    The value and its qualifier share one baseline inside a single paragraph,
    so the qualifier always sits directly after the value it belongs to. A
    separate box placed at a fixed offset drifted to the far edge of a narrow
    card and read as a second column with no header.
    """
    rows = rows or []
    x0 = px + Inches(0.45)
    y = py + Inches(0.95)
    inner = pw - Inches(0.9)
    for i, (label, value, question, kind) in enumerate(rows):
        yy = y + Inches(0.98) * i
        col = KIND_COL.get(kind, KIND_COL["ink"])[0]
        mono_label(sl, x0, yy, inner, label, size=9.5, color=col)
        box = sl.shapes.add_textbox(x0, yy + Inches(0.22), inner, Inches(0.56))
        tf = box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.line_spacing = 1.0
        r1 = p.add_run()
        r1.text = value
        r1.font.size = Pt(21)
        r1.font.bold = True
        r1.font.name = MONO
        r1.font.color.rgb = col
        r2 = p.add_run()
        r2.text = "   " + question
        r2.font.size = Pt(12)
        r2.font.name = BODY
        r2.font.color.rgb = INK_2
        if i < len(rows) - 1:
            rect(sl, x0, yy + Inches(0.82), inner, Inches(0.01), fill=LINE)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["signals"] = fig_signals


def fig_symptom_cause(sl, px, py, pw, ph, symptom=None, cause=None, check=None,
                      note_text=None):
    """The numbers you can see, the cause they point to, and the check between."""
    symptom = symptom or []
    x0 = px + Inches(0.42)
    w1 = Inches(1.95)
    y = py + Inches(1.0)
    frame(sl, x0, y, w1, Inches(2.0), label="the symptom")
    for i, line in enumerate(symptom):
        mono_label(sl, x0 + Inches(0.16), y + Inches(0.48) + Inches(0.42) * i,
                   w1 - Inches(0.3), line, size=10, color=INK, bold=True)
    arrow(sl, x0 + w1 + Inches(0.18), y + Inches(0.8), Inches(0.45), Inches(0.28))
    x1 = x0 + w1 + Inches(0.8)
    w2 = pw - (x1 - px) - Inches(0.42)
    frame(sl, x1, y, w2, Inches(2.0), label="the cause")
    text(sl, x1 + Inches(0.18), y + Inches(0.55), w2 - Inches(0.36),
         Inches(1.2), [cause], size=15, color=INK, bold=True, spacing=1.3)
    if check:
        rect(sl, x0, y + Inches(2.3), pw - Inches(0.84), Inches(0.66),
             fill=TURQ_100, line=TEAL, radius=0.06)
        text(sl, x0 + Inches(0.2), y + Inches(2.46), pw - Inches(1.24),
             Inches(0.4), [check], size=12, color=TEAL_900, bold=True)
    if note_text:
        note(sl, px, py, pw, ph, [note_text])


FIGURES["symptom_cause"] = fig_symptom_cause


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
    import html as _html
    return _html.unescape("".join(out)).strip()


# ================================================================= new lessons
def _cols(*xs):
    return [int(Inches(x)) for x in xs]


SPECS["ai-projects"] = dict(
    objectives=[
        ("Run the four steps in order",
         "Define the classes, the output format and the acceptance rule; annotate; review a sample; then deliver."),
        ("Size the review from the set",
         "Work out the review sample and what its error rate says about the whole set."),
        ("Keep the sample honest",
         "Say why a sample that looks like the set is the only one that can be trusted."),
    ],
    s1=dict(
        body=["A project is four steps and one gate. Define writes the classes, the "
              "output format and the acceptance rule, annotate produces the boxes, "
              "review measures a sample against that rule, and deliver waits for the "
              "review to pass.",
              "The gate is the whole point of the order. Without a written rule the "
              "review has nothing to measure against, and without the gate a delivery "
              "can pass a review that never happened."],
        chips=["define", "annotate", "review"],
        note="1,200 images, a 10% review sample of 120, and a delivery that waits for "
             "the review.",
        panel="four steps, one gate",
        fig={"k": "steps", "args": {
            "steps": [["Define", "classes, output format, acceptance rule"],
                      ["Annotate", "1,200 images, drawn by that rule"],
                      ["Review", "120 images measured against it"],
                      ["Deliver", "only after the review passes"]],
            "gate": 2,
            "note_text": "The review is the gate: a tenth of the set, checked before "
                         "anything ships."}},
    ),
    ex1=dict(
        title="A hundred images before twelve hundred",
        intro=["The pilot is not a smaller delivery. It is the run where the rule you "
               "forgot to write shows up, while a hundred images still cost a "
               "hundred images."],
        rows=[["step", "size", "what it decides"],
              ["pilot", "100 images", "classes and rule"],
              ["review sample", "120 images", "whether the rule held"],
              ["delivery", "1,200 images", "what the student sees"]],
        cols=_cols(1.3, 1.7, 2.7),
        foot="The pilot is 100 ÷ 1,200 = 8.3% of the set, and the review sample is "
             "120 ÷ 1,200 = 10%.",
        panel="the pilot inside the set",
        fig={"k": "split", "args": {
            "parts": [["pilot", 100, "caution"], ["the rest", 1100, "ink"]],
            "total": 1200, "unit": " images", "label": "1,200 images",
            "note_text": "A hundred images is where a wrong rule is still cheap to "
                         "find."}},
    ),
    mistake=dict(
        title="A review that only sees a tenth",
        body=["Ten percent is a sample, not a check of everything. If that sample is "
              "drawn from the easy images, the error rate it reports belongs to the "
              "easy images and to nothing else.",
              "The fix is not a bigger sample on its own. It is a sample drawn across "
              "the whole set, plus a rule written before anyone draws a box."],
        chips=[("easy images only", "caution"), ("written rule", "ok")],
        side=["A sample", "you chose", "proves nothing."],
        panel="what the gate actually looks at",
        fig={"k": "split", "args": {
            "parts": [["reviewed", 120, "ok"], ["never reviewed", 1080, "caution"]],
            "total": 1200, "unit": " images", "label": "1,200 images, 10% reviewed",
            "note_text": "The gate sees a tenth, so the sample has to look like the "
                         "whole tenth."}},
    ),
    s2=dict(
        body=["A sample that scores 4.5 while the whole set scores 3.8 was not drawn "
              "from the whole set. Whatever is not online was never in the frame to be "
              "drawn, and it answers differently.",
              "Split the sample across the conditions in the data, then weight the "
              "error rate by how much of each condition exists. Keep an evaluation set "
              "out of training from the start, so the final number is a test and not a "
              "memory."],
        strip="the set's error = each condition's error × its share",
        note="A sample you chose to look good is not a sample.",
        panel="the sample and the set",
        fig={"k": "bars", "args": {
            "rows": [["the sample", 4.5, "ok"], ["the whole set", 3.8, "ink"]],
            "vmax": 5, "unit": " / 5",
            "note_text": "The gap between 4.5 and 3.8 is the size of the group the "
                         "frame left out."}},
    ),
    ex2=dict(
        title="From the pilot rate to the set",
        intro=["Eight images fail the rule in the pilot of a hundred. The rate is the "
               "part that travels; the count has to be worked out again for the set."],
        rows=[["step", "working", "result"],
              ["pilot", "100 images", "100"],
              ["failures", "8 of 100", "8%"],
              ["the set", "1,200 images", "1,200"],
              ["expected", "1,200 × 8%", "96"]],
        cols=_cols(1.2, 2.6, 1.9),
        foot="8 ÷ 100 = 0.08, and 1,200 × 0.08 = 96. The pilot found 8 of the 96 while "
             "they were still cheap to fix.",
        note="Illustrative: the eight failures are the pilot's own, and the lesson "
             "does not state a rate.",
        panel="the pilot and the set",
        fig={"k": "bars", "args": {
            "rows": [["pilot", 8, "ok"], ["the set", 96, "caution"]],
            "vmax": 100, "unit": "",
            "note_text": "The same rate at twelve times the size: 8 in 100, about 96 "
                         "in 1,200."}},
    ),
    q=dict(
        text="The pilot of 100 images found 8 that fail the acceptance rule. The set is "
             "1,200 images. Work out the failure rate and the number you expect in the "
             "set.",
        hint="The rate is failures ÷ images. The estimate is the rate × 1,200.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["failure rate", ""],
                   ["images in the set", ""], ["expected failures", ""],
                   ["expected clean images", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="96",
        panel="the pilot, scaled up",
        headline="images are expected to fail at the pilot's rate, and the pilot is why "
                 "you know before delivery.",
        body=["8 ÷ 100 = 0.08 and 1,200 × 0.08 = 96, so 1,104 images are expected to "
              "pass and 96 ÷ 1,200 = 8% keeps the rate visible.",
              "The estimate is only as good as the pilot's sample. If those hundred "
              "images were the easiest hundred, 96 is the number of failures you will "
              "not find."],
        fig={"k": "split", "args": {
            "parts": [["expected failures", 96, "caution"],
                      ["expected clean", 1104, "ok"]],
            "total": 1200, "unit": " images", "label": "1,200 images",
            "note_text": "The pilot turns an unknown into 96, with 1,104 expected to "
                         "pass."}},
    ),
    summary=[
        ("Four steps, one gate.",
         "Define, annotate, review, deliver. The delivery waits for the review, and the "
         "review measures a rule written before it started."),
        ("The rate travels, the count does not.",
         "8% of the pilot is 96 of the set: the rate stays, and the count is worked out "
         "again for the new size."),
        ("A sample has to look like the set.",
         "Draw it across the conditions in the data, and keep an evaluation set out of "
         "training so the final number is a test."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["1,200 images and the 10% sample", "the lesson's own project figure"],
              ["120 reviewed", "10% of 1,200"],
              ["4.5 and 3.8 out of 5", "the lesson's sample and set scores"],
              ["100 pilot images", "the lesson's own subtitle"],
              ["8 failures and 96 expected", "illustrative, and said so on slide 7"]],
        note="Sources: Google People + AI Guidebook — Data Collection and Evaluation.",
    ),
)


SPECS["data-sourcing"] = dict(
    objectives=[
        ("Name the frame",
         "Say which list the sample was actually drawn from, and who could not have "
         "been in it."),
        ("Measure what the frame missed",
         "Work out the average of the whole set from the average inside and outside the "
         "frame."),
        ("Make a pipeline show its losses",
         "Read rows in, rows rejected and rows out as proof that nothing was dropped "
         "quietly."),
    ],
    s1=dict(
        body=["The sampling frame is the list you can actually draw from. It is almost "
              "never the whole population: the people without a phone, the orders that "
              "never reached the database, the images the crawler never saw.",
              "The gap between 4.5 and 3.8 is not noise. It is the size of the group the "
              "frame left out, and more sampling inside the frame does not move it."],
        chips=["the frame", "inside", "outside"],
        note="Thirty dots sit inside the frame and answer 4.5 out of 5; the ten outside "
             "answer lower, and the whole set averages 3.8.",
        panel="who the frame reached",
        fig={"k": "dots", "args": {
            "inside": list(range(30)), "outside": list(range(10)),
            "in_avg": "4.5", "out_avg": "1.7", "all_avg": "3.8",
            "note_text": "Thirty answers of 4.5 and ten of 1.7 are the set's 3.8."}},
    ),
    ex1=dict(
        title="The average of the whole set",
        intro=["The lesson gives two of the three averages. The third one, the average "
               "outside the frame, is what the gap is made of."],
        rows=[["group", "count", "average", "total"],
              ["inside the frame", "30", "4.5", "135"],
              ["outside the frame", "10", "1.7", "17"],
              ["all forty", "40", "3.8", "152"]],
        cols=_cols(1.6, 0.9, 1.4, 1.8),
        foot="30 × 4.5 = 135 and 10 × 1.7 = 17, so 135 + 17 = 152 and 152 ÷ 40 = 3.8. "
             "The ten outside pull the set 0.7 below the thirty inside.",
        note="The 1.7 outside is worked out from the other two rows, not measured on "
             "its own.",
        panel="the three averages",
        fig={"k": "bars", "args": {
            "rows": [["inside the frame", 4.5, "ok"],
                     ["outside the frame", 1.7, "caution"],
                     ["all forty", 3.8, "ink"]],
            "vmax": 5, "unit": " / 5",
            "note_text": "The set sits between the two groups, nearer the thirty it is "
                         "mostly made of."}},
    ),
    mistake=dict(
        title="A bigger sample from the wrong frame",
        body=["Sampling more from inside the frame tightens the estimate of the inside "
              "average and leaves the gap exactly where it was. The ten outside are not "
              "rare, they are missing.",
              "Ask who could not have been in the sample. If the answer is a group with "
              "a different average, the estimate is wrong in a direction you can name."],
        chips=[("more of the same", "caution"), ("a wider frame", "ok")],
        side=["A frame is a", "decision."],
        panel="the thirty and the ten",
        fig={"k": "split", "args": {
            "parts": [["inside", 30, "ok"], ["outside", 10, "caution"]],
            "total": 40, "unit": " answers", "label": "40 answers in the set",
            "note_text": "Three quarters of the set is inside the frame, and the set's "
                         "average follows the ten it missed."}},
    ),
    s2=dict(
        body=["Every stage logs what it lost. Rows in, rows out and rows rejected are "
              "the three numbers that let a pipeline prove it did not quietly drop "
              "data.",
              "A stage that rejects 158 rows out of 10,000 is fine if it says so, and a "
              "problem if it does not. Record the source and the collection date with "
              "every table, because a dataset without a date cannot be audited."],
        strip="rows in = rows out + rows rejected",
        note="A pipeline that hides its rejects hides its bias.",
        panel="ten thousand rows, one stage",
        fig={"k": "split", "args": {
            "parts": [["rows out", 9842, "ok"], ["rejected", 158, "caution"]],
            "total": 10000, "unit": " rows", "label": "10,000 rows in",
            "note_text": "9,842 rows out and 158 rejected: the two numbers add back to "
                         "the input."}},
    ),
    ex2=dict(
        title="The three numbers a stage owes you",
        intro=["The reject rate is the number to watch. It is small enough to look like "
               "nothing and big enough to change an average."],
        rows=[["number", "value", "what it proves"],
              ["rows in", "10,000", "what the stage was given"],
              ["rows rejected", "158", "what the rule cut"],
              ["rows out", "9,842", "what the next stage got"],
              ["reject rate", "1.58%", "158 ÷ 10,000"]],
        cols=_cols(1.5, 1.5, 2.7),
        foot="158 ÷ 10,000 = 0.0158, so 1.58% never reached the table, and "
             "10,000 − 158 = 9,842 did.",
        panel="the stage, drawn from its rows",
        fig={"k": "bars", "args": {
            "rows": [["rows out", 9842, "ok"], ["rejected", 158, "caution"]],
            "vmax": 10000, "unit": "",
            "note_text": "On one axis the rejects are a sliver, and they are still 158 "
                         "rows."}},
    ),
    q=dict(
        text="A second pipeline takes 8,400 rows and rejects 126 of them. Work out the "
             "reject rate, then the rows that reach the table.",
        hint="Reject rate = rejected ÷ rows in. Rows out = rows in − rejected.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["rows in", "8,400"],
                   ["rows rejected", "126"], ["reject rate", ""], ["rows out", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="1.5%",
        panel="what the stage rejected",
        headline="is the share this stage rejected: 126 of 8,400, leaving 8,274 rows for "
                 "the next stage.",
        body=["126 ÷ 8,400 = 0.015, so 1.5% never reached the table, and "
              "8,400 − 126 = 8,274 did. The rate is what you compare between stages, "
              "and the count is what you chase.",
              "A stage that reports its 1.5% and a stage that reports nothing are not "
              "the same stage, even when both lose the same 126 rows."],
        fig={"k": "split", "args": {
            "parts": [["rows out", 8274, "ok"], ["rejected", 126, "caution"]],
            "total": 8400, "unit": " rows", "label": "8,400 rows in",
            "note_text": "126 rows rejected and 8,274 kept: 1.5% of the input."}},
    ),
    summary=[
        ("The frame is the list you can draw from.",
         "It is almost never the whole population, and whoever it misses never enters "
         "the estimate."),
        ("The gap is the missing group.",
         "Thirty answers of 4.5 and ten of 1.7 make a set average of 3.8, and more "
         "sampling inside the frame does not close it."),
        ("A pipeline owes you three numbers.",
         "Rows in, rows rejected, rows out. If they do not add up, something was dropped "
         "quietly."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["30, 10, 4.5 and 3.8", "the lesson's own frame figure"],
              ["1.7 outside the frame", "worked out from the other two rows"],
              ["10,000, 158 and 9,842", "the lesson's own pipeline numbers"],
              ["1.58%", "158 ÷ 10,000"],
              ["8,400 and 126", "the question's own pipeline"]],
        note="Sources: Pew Research Center — Methods; PostgreSQL Documentation — "
             "Constraints.",
    ),
)


SPECS["stats-intro"] = dict(
    cover_title=["Describe the sample,", "then judge the claim"],
    objectives=[
        ("Pick the summary that fits the shape",
         "Use the mean for a symmetric shape and the median when a tail pulls the mean "
         "away."),
        ("Work out both from the same rows",
         "Compute the mean and the median from six values and see the gap the tail "
         "makes."),
        ("Say what the standard error is",
         "Read 10 ÷ √n as the size of the variation between samples, and say what "
         "happens when n quadruples."),
    ],
    s1=dict(
        body=["The mean and the median answer the same question, where the middle is, "
              "and they disagree as soon as the shape is not symmetric. A long tail "
              "pulls the mean toward itself and leaves the median near the bulk of the "
              "rows.",
              "So a summary number is a claim about the shape. Report the median and the "
              "quartiles for income, house prices and waiting times, and report the mean "
              "when the shape supports it."],
        chips=["mean", "median", "the shape"],
        strip="the mean follows the tail, the median stays with the rows",
        note="Six values, one of them far out: the mean lands at 18.33 and the median at "
             "10.5.",
        panel="six values on one axis",
        fig={"k": "markers", "args": {
            "values": [8, 9, 10, 11, 12, 60], "mean": 18.33, "median": 10.5,
            "vmax": 60,
            "note_text": "The value at 60 pulls the mean to 18.33 while the median stays "
                         "at 10.5."}},
    ),
    ex1=dict(
        title="Two summaries of the same six rows",
        intro=["The six values are 8, 9, 10, 11, 12 and 60. One of them is more than "
               "twelve times the smallest, and that is enough to move the mean."],
        rows=[["step", "working", "result"],
              ["sum", "8+9+10+11+12+60", "110"],
              ["count", "six values", "6"],
              ["mean", "110 ÷ 6", "18.33"],
              ["median", "(10 + 11) ÷ 2", "10.5"],
              ["gap", "18.33 − 10.5", "7.83"]],
        cols=_cols(1.2, 2.7, 1.8),
        foot="The mean sits 7.83 above the median, and not one value changed: only the "
             "shape did.",
        note="Illustrative: the six values are a small example of a skewed shape, and "
             "the arithmetic on them is exact.",
        panel="the six values",
        fig={"k": "markers", "args": {
            "values": [8, 9, 10, 11, 12, 60], "mean": 18.33, "median": 10.5,
            "vmax": 60,
            "note_text": "Five values between 8 and 12, one at 60, and the mean lands in "
                         "the empty space between them."}},
    ),
    mistake=dict(
        title="Reporting the mean and calling it typical",
        body=["With a tail, the mean is a number no row is near. Reporting it alone "
              "describes the tail rather than the data, and a decision made on it lands "
              "on the wrong person.",
              "Report the median with the quartiles, and report the mean only next to "
              "the shape that makes it meaningful."],
        chips=[("mean alone", "caution"), ("median + quartiles", "ok")],
        side=["A number nobody", "is near."],
        panel="the mean and the median",
        fig={"k": "bars", "args": {
            "rows": [["median", 10.5, "ok"], ["mean", 18.33, "caution"]],
            "vmax": 20, "unit": "",
            "note_text": "The mean is 7.83 above the median, in a set whose values stop "
                         "at 12 before the one at 60."}},
    ),
    s2=dict(
        body=["Inference asks how often a result this far from the expectation would "
              "appear by chance. A sample statistic moves from sample to sample, and the "
              "standard error is the size of that movement.",
              "It shrinks with the square root of n, so the error halves when the sample "
              "quadruples. Inference never proves the claim; it reports how surprising "
              "the data would be if the claim were true."],
        chips=["sample", "standard error", "the claim"],
        strip="standard error = s ÷ √n",
        note="Quadruple the sample and the error halves, not quarters.",
        panel="the error at two sample sizes",
        fig={"k": "bars", "args": {
            "rows": [["n = 100", 1.0, "ink"], ["n = 400", 0.5, "ok"]],
            "vmax": 1.2, "unit": "",
            "note_text": "With s = 10 the error is 10 ÷ 10 = 1.0 at 100 rows and "
                         "10 ÷ 20 = 0.5 at 400."}},
    ),
    ex2=dict(
        title="The error, worked out at three sizes",
        intro=["The spread s stays at 10 and only n changes. The square root is the part "
               "that decides how fast the error falls."],
        rows=[["n", "√n", "10 ÷ √n"],
              ["100", "10", "1.00"],
              ["400", "20", "0.50"],
              ["1,600", "40", "0.25"]],
        cols=_cols(1.9, 1.9, 1.9),
        foot="Each row quadruples n and halves the error. To halve it again you need "
             "6,400 rows, not 3,200.",
        note="Illustrative: s = 10 is a fixed spread chosen to keep the arithmetic "
             "visible.",
        panel="the error at three sample sizes",
        fig={"k": "bars", "args": {
            "rows": [["n = 100", 1.0, "ink"], ["n = 400", 0.5, "ok"],
                     ["n = 1,600", 0.25, "ok"]],
            "vmax": 1.2, "unit": "",
            "note_text": "Each step quadruples the rows and halves the bar."}},
    ),
    q=dict(
        text="The spread is s = 10. Work out the standard error at n = 900, then say "
             "what happens to it when the sample grows to 3,600.",
        hint="Standard error = 10 ÷ √n. √900 = 30 and √3,600 = 60.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["√900", ""],
                   ["standard error at 900", ""], ["√3,600", ""],
                   ["standard error at 3,600", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="0.33",
        panel="the error at two samples",
        headline="is the standard error at 900 rows, and quadrupling the sample halves "
                 "it to 0.17.",
        body=["10 ÷ 30 = 0.33 and 10 ÷ 60 = 0.17, so the error halves when the sample "
              "quadruples. The 0.33 is the movement to expect between two samples of "
              "900 rows.",
              "Smaller is not the same as small. Whether 0.33 is small enough depends on "
              "the claim, and that judgement is not in the arithmetic."],
        fig={"k": "bars", "args": {
            "rows": [["n = 900", 0.33, "ink"], ["n = 3,600", 0.17, "ok"]],
            "vmax": 0.4, "unit": "",
            "note_text": "Quadruple the rows and the error halves: 0.33 to 0.17."}},
    ),
    summary=[
        ("The shape picks the summary.",
         "The mean follows a tail and the median stays with the rows, so report the "
         "median and the quartiles when the shape is skewed."),
        ("Both are arithmetic on the same rows.",
         "Six values give a mean of 18.33 and a median of 10.5, and the gap is the tail, "
         "not an error."),
        ("The standard error is 10 ÷ √n.",
         "Quadruple the sample and the error halves. Inference reports how surprising the "
         "data is, not that the claim is true."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["8, 9, 10, 11, 12, 60", "a six-value example of a skewed shape"],
              ["18.33 and 10.5", "the mean and the median of those six values"],
              ["10 ÷ √n", "the standard error of the mean"],
              ["1.00, 0.50, 0.25", "the error at 100, 400 and 1,600 rows with s = 10"],
              ["0.33 and 0.17", "the question's own sample sizes"]],
        note="Sources: OpenStax Introductory Statistics 2e, ch. 2 (Descriptive "
             "statistics); NIST/SEMATECH e-Handbook of Statistical Methods, §1.1.",
    ),
)


SPECS["ai-metrics"] = dict(
    objectives=[
        ("Read p95 as the slow tail",
         "Say what p95 means: 95% of requests were faster than 320 ms, and the "
         "slowest 5% were not."),
        ("Compare a number to its baseline",
         "Judge a metric against what you measured while the system was healthy, "
         "not against a number you liked."),
        ("Tell a symptom from a cause",
         "Use an alert as a symptom, and name the check that turns it into a cause."),
    ],
    s1=dict(
        body=["Three numbers describe the same request differently. A p95 latency of "
              "320 ms says how the slow end of traffic is served, an error rate of "
              "1.8% says how often a request fails, and CPU at 62% says how hard the "
              "machine is working.",
              "p95 means 95% of requests were faster than 320 ms, so it describes the "
              "slow tail better than an average does. Compare each number with a "
              "baseline you measured while the system was healthy."],
        chips=["p95 latency", "error rate", "cpu"],
        strip="a threshold without a baseline is a guess with a colour",
        note="One request appears in all three numbers, and each one answers a "
             "different question about it.",
        panel="three numbers, three questions",
        fig={"k": "signals", "args": {
            "rows": [("p95 latency", "320 ms",
                      "how slow is the slowest 5% of requests?", "ink"),
                     ("error rate", "1.8%",
                      "how often does a request fail?", "caution"),
                     ("cpu", "62%",
                      "how hard is the machine working?", "ok")],
            "note_text": "All three numbers are the lesson's own scene."}},
    ),
    ex1=dict(
        title="The same 1,000 requests, counted three ways",
        intro=["p95 at 320 ms means 5% of requests were slower than that, and an error "
               "rate of 1.8% means 18 in a thousand failed. Both counts come from the "
               "two numbers on the last slide."],
        rows=[["count", "working", "result"],
              ["requests", "the run", "1,000"],
              ["failed", "1.8% × 1,000", "18"],
              ["slower than p95", "5% × 1,000", "50"],
              ["inside p95", "1,000 − 18 − 50", "932"]],
        cols=_cols(1.5, 2.4, 1.4),
        foot="The slow tail is nearly three times the failure group: 50 requests "
             "against 18.",
        note="Illustrative: 1,000 requests is a round run chosen to make the two "
             "shares countable. The shares are the lesson's 1.8%, and the 5% that p95 "
             "implies.",
        panel="two groups inside one run",
        fig={"k": "bars", "args": {
            "rows": [["failed", 18, "caution"], ["slower than p95", 50, "ink"]],
            "vmax": 60, "unit": "", "caption": "requests out of 1,000",
            "note_text": "Both bars count requests in the same 1,000-request run."}},
    ),
    mistake=dict(
        title="Alerting on the model's accuracy alone",
        body=["Accuracy answers one question about one answer. It says nothing about "
              "how fast the page loads, how often a request fails, or whether the "
              "machine is near its limit.",
              "The number a team alerts on is the number it will fix. Alert only on "
              "the model's score and the slow tail keeps growing while the board stays "
              "green."],
        chips=[("model accuracy only", "caution"), ("user-facing signals", "ok")],
        side=["A green board,", "a slow page."],
        panel="threshold and baseline",
        fig={"k": "bars", "args": {
            "rows": [["baseline p95", 320, "ok"],
                     ["threshold picked", 400, "caution"]],
            "vmax": 450, "unit": "", "caption": "latency in ms",
            "note_text": "Illustrative: 400 ms is a threshold someone picked; 320 ms is "
                         "the p95 the lesson reports."}},
    ),
    s2=dict(
        body=["The three numbers are symptoms: a page that got slow, requests that "
              "started failing, a machine working harder. A symptom is what a user "
              "feels or a metric shows; a cause is the thing that would have to change "
              "for it to stop.",
              "An alert says a threshold was crossed. It does not say why, and treating "
              "an alert as a diagnosis is how the wrong thing gets fixed while the real "
              "cause stays in place."],
        chips=["symptom", "the check", "cause"],
        note="Monitor the promise the user was given, not only the model.",
        panel="symptom, check, cause",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["p95 320 ms", "errors 1.8%", "cpu 62%"],
            "cause": "Memory is leaking.",
            "check": "the check: does memory fall back after a restart?",
            "note_text": "The three numbers move together because one cause sits under "
                         "all of them."}},
    ),
    ex2=dict(
        title="From the symptom to the check that settles it",
        intro=["Each symptom rules a few causes in and leaves the rest out. The check "
               "is the smallest test that removes one of them."],
        rows=[["symptom", "rules in", "the check"],
              ["p95 320 ms", "slow dependency", "time one request"],
              ["errors 1.8%", "timeouts", "read error codes"],
              ["cpu 62%", "not the limit", "watch memory"]],
        cols=_cols(1.6, 2.0, 2.1),
        foot="CPU at 62% leaves headroom, so the slow tail is not the machine running "
             "out of work: memory grows until requests wait.",
        note="Illustrative: these are the first three checks, not a fixed list.",
        panel="what the checks leave standing",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["cpu has headroom", "errors are timeouts"],
            "cause": "Memory grows until requests wait.",
            "check": "restart, then watch p95: it falls, then climbs again",
            "note_text": "A cause that survives the checks is the one to fix."}},
    ),
    q=dict(
        text="A run serves 2,500 requests with an error rate of 1.8% and a p95 latency "
             "of 320 ms. How many requests failed, how many were slower than p95, and "
             "which group is bigger?",
        hint="1.8% of 2,500 = 45. 5% of 2,500 = 125.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["failed: 1.8% × 2,500", ""],
                   ["slower: 5% × 2,500", ""], ["the bigger group", ""],
                   ["125 ÷ 45", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="45",
        panel="the two failure groups",
        headline="failed, and 125 were slower than p95: the slow tail is nearly three "
                 "times the failure group.",
        body=["1.8% of 2,500 is 45 and 5% of 2,500 is 125, so 125 ÷ 45 is about 2.8. "
              "The group a user feels as slow is the bigger of the two.",
              "Neither number says why. An alert reports that a threshold was crossed, "
              "and the cause still needs its own check."],
        fig={"k": "bars", "args": {
            "rows": [["failed", 45, "caution"], ["slower than p95", 125, "ink"]],
            "vmax": 150, "unit": "", "caption": "requests out of 2,500",
            "note_text": "Both bars count the question's own 2,500 requests."}},
    ),
    summary=[
        ("p95 describes the tail, not the average.",
         "95% of requests were faster than 320 ms, so the slow end of traffic is what "
         "you size capacity and alerts around."),
        ("A number means something only next to its baseline.",
         "320 ms is good or bad only against what you measured while the system was "
         "healthy."),
        ("An alert is a symptom, and a symptom needs a check.",
         "1.8% errors and 62% CPU say a threshold was crossed. The check is what turns "
         "that into a cause."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["320 ms, 1.8%, 62%", "the lesson's own scene one"],
              ["18, 50 and 932", "1.8% and the 5% behind p95, out of 1,000 requests"],
              ["1,000 requests", "an illustrative run, chosen to make the shares countable"],
              ["400 ms", "an illustrative threshold, not a measurement"],
              ["2,500, 45 and 125", "the question's own run"]],
        note="Sources: Google SRE Book — Monitoring Distributed Systems, "
             "sre.google/sre-book/monitoring-distributed-systems/.",
    ),
)


SPECS["ai-monitor-tools"] = dict(
    objectives=[
        ("Say what each signal answers",
         "A metric says something is wrong, a trace says where the time went, and a "
         "log says what that step reported."),
        ("Read them in that order",
         "Notice with the metric, locate with the trace, explain with the log."),
        ("Read the plan before the index",
         "Use the query plan to find the expensive step, and index only the step the "
         "plan names."),
    ],
    s1=dict(
        body=["A metric is a measurement taken while the system runs, a trace is the "
              "path one request took through the application, and a log is what each "
              "step wrote down.",
              "They answer different questions. The metric notices that something is "
              "wrong, the trace locates the step that took the time, and the log says "
              "what that step was doing."],
        chips=["metric", "log", "trace"],
        strip="notice, then locate, then explain",
        note="An alert is evidence of a symptom, not of a cause.",
        panel="three signals, one request",
        fig={"k": "signals", "args": {
            "rows": [("metric", "slow", "is anything wrong?", "ink"),
                     ("trace", "820 ms", "which step took the time?", "ok"),
                     ("log", "timeout", "what did that step report?", "caution")],
            "note_text": "All three describe the same request, and each answers one "
                         "question."}},
    ),
    ex1=dict(
        title="One slow request, read in order",
        intro=["The metric says the response is slow. The trace names the step that "
               "took the 820 ms, and the log says the database timed out at that step."],
        rows=[["order", "signal", "the question", "this request"],
              ["1", "metric", "is it wrong?", "yes, slow"],
              ["2", "trace", "which step?", "checkout"],
              ["3", "log", "what it said?", "db timeout"]],
        cols=_cols(0.9, 1.1, 1.9, 1.8),
        foot="Three signals, one request: the alert named the symptom and the other "
             "two named the step and the reason.",
        note="Illustrative: the request, the step and the timeout are the lesson's own "
             "scene, read as one record.",
        panel="the step and the threshold",
        fig={"k": "bars", "args": {
            "rows": [["checkout step", 820, "ink"],
                     ["latency threshold", 300, "caution"]],
            "vmax": 900, "unit": "", "caption": "milliseconds",
            "note_text": "820 ms is the step the trace named; 300 ms is the database "
                         "threshold the scene reports."}},
    ),
    mistake=dict(
        title="Treating the alert as the diagnosis",
        body=["An alert says a threshold was crossed. It does not say which step was "
              "slow, and it does not say why, so acting on it alone changes a number "
              "nobody has explained.",
              "The metric is the start of the reading, not the end of it: the trace and "
              "the log are what turn a symptom into a cause."],
        chips=[("alert as diagnosis", "caution"), ("alert as a start", "ok")],
        side=["A number moved.", "Nothing was found."],
        panel="what the alert can and cannot say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["latency over 300 ms", "no step named", "no reason given"],
            "cause": "Not in the alert.",
            "check": "the trace names the step; the log names the reason",
            "note_text": "An alert is evidence of a symptom, not of a cause."}},
    ),
    s2=dict(
        body=["The database is the slow part often enough that latency crossing a "
              "threshold there shows up before the page slows for people.",
              "A query that scans a table gets slower as the table grows, so a latency "
              "that creeps up every week is a signal about data size. Read the plan "
              "before adding an index: the plan shows which step is expensive, and the "
              "index may not touch that step."],
        chips=["the table", "the plan", "the index"],
        note="Measure first, index second.",
        panel="the questions the plan answers",
        fig={"k": "signals", "args": {
            "rows": [("a scan", "all rows", "how many rows does the query touch?", "ink"),
                     ("a sort", "in memory", "which step holds the time?", "caution"),
                     ("the plan", "says so", "is the index going to help?", "ok")],
            "note_text": "The plan answers all three before you change anything."}},
    ),
    ex2=dict(
        title="From a plan to one index",
        intro=["Each line of the plan is a step with a cost. The expensive one is the "
               "only step an index can change."],
        rows=[["step", "what it does", "what you do next"],
              ["scan", "reads every row", "count the rows"],
              ["filter", "after the scan", "index its column"],
              ["sort", "sorts in memory", "check the sort"]],
        cols=_cols(1.3, 2.0, 2.2),
        foot="An index on the filter column turns the scan into a lookup; the sort key "
             "is a separate decision.",
        note="Illustrative: this plan is the common shape, not a plan taken from one "
             "database.",
        panel="what the checks leave standing",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["latency climbs", "table keeps growing"],
            "cause": "The query scans the whole table.",
            "check": "read the plan: if the scan is the expensive step, index its filter",
            "note_text": "Measure first, index second."}},
    ),
    q=dict(
        text="A checkout request takes 820 ms and the trace puts 600 ms of it in one "
             "database step. The threshold is 300 ms. How far over the threshold is the "
             "request, and what share of it is the database step?",
        hint="820 − 300 = 520 ms over. 600 ÷ 820 = 0.73.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["820 − 300", ""],
                   ["600 ÷ 820", ""], ["the step, in ms over threshold", ""]],
        work_cols=_cols(2.3, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="520",
        panel="the step and the rest",
        headline="ms over the threshold, and 73% of the request sits in the one step the "
                 "trace named.",
        body=["820 − 300 = 520, so the request is more than a threshold and a half over. "
              "600 ÷ 820 = 0.73, so the database step is where the time is.",
              "That is the point where the log becomes useful: the trace says which "
              "step, and the log says what that step was waiting for."],
        fig={"k": "bars", "args": {
            "rows": [["the database step", 600, "ink"],
                     ["the rest of the request", 220, "ok"]],
            "vmax": 700, "unit": "", "caption": "milliseconds of the 820",
            "note_text": "The two bars are the question's own 820 ms, split by the "
                         "trace."}},
    ),
    summary=[
        ("Each signal answers one question.",
         "A metric notices, a trace locates the step, and a log says what that step "
         "reported."),
        ("Read them in order, not one alone.",
         "The alert that latency crossed 300 ms is a symptom. The step and the reason "
         "come from the other two signals."),
        ("Measure first, index second.",
         "A plan that scans gets slower as the table grows. Index the step the plan "
         "names, not the table in general."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["820 ms and the timeout", "the lesson's own trace and log"],
              ["300 ms", "the latency threshold in the lesson's database scene"],
              ["600 and 220 ms", "the question's own split of the 820 ms"],
              ["520 ms and 73%", "820 − 300, and 600 ÷ 820"]],
        note="Sources: OpenTelemetry — Signals, opentelemetry.io/docs/concepts/signals/; "
             "PostgreSQL — Using EXPLAIN, postgresql.org/docs/current/using-explain.html.",
    ),
)


SPECS["ai-activity"] = dict(
    objectives=[
        ("Tell a lead from a cause",
         "2,400 requests at 21:00 and 480 ms of latency in the same hour is a "
         "correlation: it says where to look, not what caused what."),
        ("Group before you compare",
         "Count the requests per hour, then put that table next to the latency table "
         "for the same hours. A daily total hides the peak."),
        ("Log the id and the duration",
         "The request content and any password stay out of the table; an id and a "
         "duration are what you need to investigate one case."),
    ],
    s1=dict(
        body=["At 21:00 the system serves 2,400 requests in the hour; at midnight it "
              "serves 120. In the same peak hour latency is 480 ms, against 260 ms when "
              "it is quiet.",
              "Both numbers rising in the same hour is a correlation. It tells you "
              "where to look and says nothing about which one caused the other: the "
              "mechanism is the next thing to find."],
        chips=["the hour", "requests", "latency"],
        strip="rising together is a lead, not a verdict",
        note="The shape of usage is the first thing to draw, before any cause.",
        panel="the two hours, in requests",
        fig={"k": "bars", "args": {
            "rows": [["00:00", 120, "ok"], ["21:00", 2400, "ink"]],
            "vmax": 2600, "unit": "", "caption": "requests in one hour",
            "note_text": "The scene's two hourly counts. Latency in the same two hours "
                         "is 260 ms and 480 ms."}},
    ),
    ex1=dict(
        title="Two tables, the same two hours",
        intro=["The peak hour is twenty times busier than midnight, and it is less than "
               "twice as slow. Both rows come from the lesson's own two counts."],
        rows=[["hour", "requests", "latency ms", "busier by"],
              ["00:00", "120", "260", "1"],
              ["21:00", "2,400", "480", "20"]],
        cols=_cols(1.1, 1.6, 1.7, 1.5),
        foot="Requests rose 20 times and latency rose 1.85 times: 2,400 ÷ 120 = 20, "
             "480 ÷ 260 = 1.85.",
        note="Illustrative: the hours and their numbers are the lesson's scene; the "
             "last column is 2,400 ÷ 120.",
        panel="latency in the same hours",
        fig={"k": "bars", "args": {
            "rows": [["00:00", 260, "ok"], ["21:00", 480, "caution"]],
            "vmax": 520, "unit": "", "caption": "latency in ms",
            "note_text": "The same two hours as the table, on one scale."}},
    ),
    mistake=dict(
        title="Reading the two lines as one cause",
        body=["The tables show that requests and latency rise in the same hour. They do "
              "not show that the requests made the latency rise, and they do not name "
              "the thing in between.",
              "A mechanism is what turns the correlation into a cause: connections, "
              "queue length or CPU measured in that same hour. Until one of them is "
              "measured, the pair is a lead."],
        chips=[("rising together = cause", "caution"), ("a mechanism to measure", "ok")],
        side=["Two lines went up.", "Neither one caused it."],
        panel="what the two tables can say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["2,400 requests at 21:00", "480 ms that hour"],
            "cause": "Not in the two tables.",
            "check": "the check: connections, queue length or cpu at 21:00",
            "note_text": "Measure the mechanism in the same hour, not the next day."}},
    ),
    s2=dict(
        body=["Group the requests by hour first, then compare that table with the "
              "latency table for the same hours. The clauses run on the sample tables in "
              "the browser, so the counts you see are the counts those rows produce.",
              "Never log the content of a request or a password. Log an id and a "
              "duration, and keep the private data out of the table: the aggregate shows "
              "the shape, the id finds one case."],
        chips=["an id", "a duration", "no content"],
        note="Aggregate to see the shape, keep ids to investigate the case.",
        panel="what goes in the log",
        fig={"k": "signals", "args": {
            "rows": [("an id", "req_8821", "which request was it?", "ink"),
                     ("a duration", "480 ms", "how long did it take?", "ok"),
                     ("the content", "left out", "what did the user send?", "caution")],
            "note_text": "An id and a duration answer the question; the content never "
                         "enters the table."}},
    ),
    ex2=dict(
        title="From the hour to the mechanism",
        intro=["Each step narrows the question. The third one is what turns a "
               "correlation into something you can test."],
        rows=[["step", "what you get", "what it rules in"],
              ["group by hour", "2,400 at 21:00", "a peak exists"],
              ["count rows", "120 at 00:00", "a quiet baseline"],
              ["compare latency", "480 against 260", "a shared hour"],
              ["name the mechanism", "queue length", "a cause to test"]],
        cols=_cols(1.9, 2.0, 2.0),
        foot="The comparison is fair only because both numbers come from the same hour: "
             "21:00 against 00:00, not the day against the day.",
        note="Illustrative: the last row names the checks to run, not a cause that was "
             "found.",
        panel="the four steps",
        fig={"k": "steps", "args": {
            "steps": [("group by hour", "count the requests in each hour"),
                      ("compare the same hours", "requests beside latency"),
                      ("measure a mechanism", "connections, queue length, cpu"),
                      ("test the cause", "remove it and read the hour again")],
            "gate": 2,
            "note_text": "The third step is the one that carries the cause."}},
    ),
    q=dict(
        text="At 21:00 the system serves 2,400 requests in the hour with 480 ms of "
             "latency; at midnight it serves 120 with 260 ms. How many times busier is "
             "the peak, and by what factor did latency rise?",
        hint="2,400 ÷ 120 = 20. 480 ÷ 260 = 1.85.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["2,400 ÷ 120", ""],
                   ["480 ÷ 260", ""], ["which factor is larger", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="20",
        panel="requests against latency",
        headline="times the requests, against 1.85 times the latency: the peak is twenty "
                 "times busier and not twenty times slower.",
        body=["2,400 ÷ 120 = 20 and 480 ÷ 260 = 1.85, so the load grew far more than "
              "the latency did.",
              "That gap is why the pair is a lead and not a cause: something in that "
              "hour absorbed most of the extra load, and naming it is the next step."],
        fig={"k": "bars", "args": {
            "rows": [["latency grew", 1.85, "caution"], ["requests grew", 20, "ink"]],
            "vmax": 22, "unit": "x", "caption": "times the midnight hour",
            "note_text": "Both bars are ratios against the same hour, so they share one "
                         "scale."}},
    ),
    summary=[
        ("Correlation points, a mechanism explains.",
         "2,400 requests and 480 ms in the same hour says where to look. Connections, "
         "queue length or CPU in that hour is what names the cause."),
        ("Group first, compare the same hours.",
         "A total over the whole day hides the peak. The two tables only mean something "
         "hour against hour."),
        ("Log the id and the duration.",
         "The content of a request and a password never enter the table; an id and a "
         "duration answer the question."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["2,400 and 120 requests", "the lesson's own hourly counts"],
              ["480 and 260 ms", "the latency the same scene reports for those hours"],
              ["20 times", "2,400 ÷ 120"],
              ["1.85 times", "480 ÷ 260"]],
        note="Sources: PostgreSQL — Monitoring Database Activity, "
             "postgresql.org/docs/current/monitoring.html.",
    ),
)


SPECS["ai-backup"] = dict(
    objectives=[
        ("Prove a backup with a restore",
         "48,120 rows in the backup and 48,120 after the restore is the only evidence "
         "that the backup works."),
        ("Quote the time it actually took",
         "A restore that took 18 minutes in a separate environment is the recovery "
         "window you can promise, not the one you hoped for."),
        ("Change one thing per measurement",
         "Measure the query, change one thing, measure again: two changes leave you not "
         "knowing which one helped."),
    ],
    s1=dict(
        body=["A backup you never restored is a file with an unknown content, and the "
              "day you need it is the worst day to find out.",
              "Restore somewhere separate, count what came back, and write down the "
              "time it took. The scene's restore returned 48,120 rows against 48,120 in "
              "the backup, and took 18 minutes: that time is your real recovery window."],
        chips=["the backup", "the restore", "the count"],
        strip="a backup is a promise, and the restore is the test",
        note="18 minutes is the number you can quote in a recovery plan.",
        panel="rows in and rows out",
        fig={"k": "bars", "args": {
            "rows": [["in the backup", 48120, "ink"], ["after restore", 48120, "ok"]],
            "vmax": 60000, "unit": "", "caption": "rows",
            "note_text": "The scene's own count, before and after: equal is the proof."}},
    ),
    ex1=dict(
        title="The restore test, written down",
        intro=["A file that opens is not a restore. The count is the whole test, and the "
               "time it took is what you tell people when they ask how long a recovery "
               "needs."],
        rows=[["what you record", "this restore", "passes when"],
              ["rows in the backup", "48,120", "it is a number"],
              ["rows after restore", "48,120", "it matches"],
              ["difference", "0", "it is zero"],
              ["time taken", "18 minutes", "it is recorded"]],
        cols=_cols(2.0, 1.5, 2.2),
        foot="18 minutes in a separate environment is the recovery window to quote, not "
             "the length of the backup job.",
        note="Illustrative: the counts and the 18 minutes are the lesson's own restore; "
             "the rows are the order to run the test in.",
        panel="the four steps",
        fig={"k": "steps", "args": {
            "steps": [("create", "the backup runs on its schedule"),
                      ("restore", "into a separate environment"),
                      ("count", "48,120 rows against 48,120"),
                      ("compare", "any difference fails the test")],
            "gate": 2,
            "note_text": "The count is the test; the 18 minutes is the window."}},
    ),
    mistake=dict(
        title="Trusting a backup nobody restored",
        body=["The job reported success every night for months. Success there means the "
              "copy was written, not that the copy can be read back into a working "
              "database.",
              "A backup that stopped running three weeks ago looks exactly like one that "
              "worked, which is why the restore test belongs on a schedule of its own."],
        chips=[("a file exists", "caution"), ("a restore was counted", "ok")],
        side=["The job ran nightly.", "Nobody ever opened it."],
        panel="what the job can and cannot say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["backup job: green", "last restore: never"],
            "cause": "Unknown until a restore runs.",
            "check": "the check: restore it, then count the rows",
            "note_text": "A green job is evidence of a copy, not of a recovery."}},
    ),
    s2=dict(
        body=["Measure the query, change one thing, measure again. The second number is "
              "the only evidence the change helped, and it is only comparable if the "
              "data, the query and the machine stayed the same.",
              "Change one thing per run: two changes and a faster query still leave you "
              "not knowing which one did it. The restore test belongs on a schedule for "
              "the same reason."],
        chips=["measure", "change", "measure"],
        note="Before and after, measured the same way.",
        panel="what a schedule buys you",
        fig={"k": "signals", "args": {
            "rows": [("a run", "nightly", "the backup keeps happening", "ok"),
                     ("a restore", "weekly", "the backup still works", "ink"),
                     ("a quiet job", "3 weeks", "looks like a working one", "caution")],
            "note_text": "The scene's own warning: three weeks of silence looks like "
                         "success."}},
    ),
    ex2=dict(
        title="One change, one measurement",
        intro=["Each run answers one question. Everything except the thing you are "
               "testing has to stay the same, or the second number means nothing."],
        rows=[["run", "what changes", "kept fixed"],
              ["first", "nothing", "everything else"],
              ["second", "one index", "everything else"],
              ["third", "one setting", "everything else"]],
        cols=_cols(1.1, 2.0, 2.2),
        foot="Two changes in one run and a faster query leave the cause unknown: the run "
             "measured the pair, not either one.",
        note="Illustrative: the runs are the method, not a measured result.",
        panel="the loop",
        fig={"k": "steps", "args": {
            "steps": [("measure", "write the number down"),
                      ("change one thing", "an index, or one setting"),
                      ("measure again", "same query, same data"),
                      ("keep both numbers", "the pair is the evidence")],
            "gate": 1,
            "note_text": "One change per run, or the second number explains nothing."}},
    ),
    q=dict(
        text="A backup holds 48,120 rows and the restore returns 47,900. How many rows are "
             "missing, and what share of the backup is that?",
        hint="48,120 − 47,900 = 220. 220 ÷ 48,120 = 0.0046.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["48,120 − 47,900", ""],
                   ["220 ÷ 48,120", ""], ["does this restore pass?", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="220",
        panel="the rows in and out",
        headline="rows short, which is 0.46% of the backup: the count is the only thing "
                 "that finds them.",
        body=["48,120 − 47,900 = 220 and 220 ÷ 48,120 = 0.0046, so a fifth of a percent "
              "of the data is gone.",
              "The two bars below look identical, and that is the point: a restore that "
              "returns a different count fails the test even when nothing looks wrong."],
        fig={"k": "bars", "args": {
            "rows": [["in the backup", 48120, "ink"], ["after restore", 47900, "ok"]],
            "vmax": 48120, "unit": "", "caption": "rows",
            "note_text": "Drawn from the question's own two counts; the 220-row gap is "
                         "0.46% of the bar."}},
    ),
    summary=[
        ("A backup is proved by a restore.",
         "48,120 rows in and 48,120 rows out is the evidence. A job that reports success "
         "only says the copy was written."),
        ("Quote the time it actually took.",
         "18 minutes in a separate environment is the recovery window. The length of the "
         "backup job is not."),
        ("One change, one measurement.",
         "Measure, change one thing, measure again. Two changes in one run leave the "
         "cause unknown."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["48,120 rows", "the lesson's own backup and restore count"],
              ["18 minutes", "the restore time the scene reports"],
              ["47,900 rows", "the question's own premise, not a measured restore"],
              ["220 and 0.46%", "48,120 − 47,900, and 220 ÷ 48,120"]],
        note="Sources: PostgreSQL — Backup and Restore, "
             "postgresql.org/docs/current/backup.html.",
    ),
)


SPECS["ai-updates"] = dict(
    objectives=[
        ("Run the old tests before the new release",
         "42 of 42 regression tests pass in staging: a regression test catches the old "
         "behaviour breaking, not the new feature working."),
        ("Send a small share to the new version",
         "A canary gives 10% of real traffic to v2.4 while v2.3 serves the rest, so a "
         "fault costs a tenth of the users."),
        ("Keep a rollback you have actually run",
         "v2.3 one command away is a way back only if that command has been run once "
         "and the database can still be read by the old version."),
    ],
    s1=dict(
        body=["A regression test is a test that already passed: it is there to catch the "
              "old behaviour breaking, not the new feature working. All 42 of them pass "
              "in staging before the release leaves the building.",
              "Then a canary sends 10% of real traffic to v2.4 while v2.3 serves the "
              "other 90%, and v2.3 stays one command away. If the metrics stay flat on "
              "that tenth, the change gets the rest."],
        chips=["staging", "canary", "rollback"],
        strip="a rollback you never ran is a plan, not a way back",
        note="Ten percent of real traffic is the smallest honest test of a release.",
        panel="four steps, in order",
        fig={"k": "steps", "args": {
            "steps": [("tests", "42 of 42 in staging"),
                      ("canary", "10% of real traffic"),
                      ("watch", "the metrics stay flat"),
                      ("full or back", "v2.3 in one command")],
            "gate": 1,
            "note_text": "The canary is the step that tests the release, not the code."}},
    ),
    ex1=dict(
        title="Four steps before the whole site moves",
        intro=["Each step answers a different question, and each one is cheap to undo. "
               "The tests count, the canary measures, the rollback waits."],
        rows=[["step", "what it proves", "this release"],
              ["42 tests", "old still works", "42 of 42 pass"],
              ["staging", "the code runs", "before traffic"],
              ["canary", "real traffic ok", "10% on v2.4"],
              ["rollback", "a way back exists", "one command"]],
        cols=_cols(1.4, 2.3, 1.9),
        foot="42 of 42 is a count you can quote. The 10% is a share of live traffic, and "
             "that is the part the tests cannot tell you.",
        note="Illustrative: the 42 tests and the 10% canary are the lesson's own release; "
             "the order of the steps is the method.",
        panel="where this release's traffic goes",
        fig={"k": "split", "args": {
            "parts": [("v2.4 canary", 10, "ink"), ("v2.3", 90, "ok")],
            "total": 100, "unit": "%", "label": "share of traffic",
            "note_text": "The scene's own 10% canary against the 90% still on v2.3."}},
    ),
    mistake=dict(
        title="A rollback nobody has run",
        body=["A rollback is a second release, and an untested one. The command may have "
              "changed, the old version may not read a schema the new one wrote, and "
              "nobody finds that out until the night it is needed.",
              "Run the rollback once on purpose, in staging, before you need it in "
              "anger: the database side is the part that turns a rollback into a second "
              "outage."],
        chips=[("a documented rollback", "caution"), ("a rollback that ran", "ok")],
        side=["The plan is written.", "Nobody ran it."],
        panel="what the plan can and cannot say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["v2.3 one command away", "never run"],
            "cause": "Unknown until it runs.",
            "check": "the check: run the rollback in staging, then read the data",
            "note_text": "A way back you have not walked is a direction, not a road."}},
    ),
    s2=dict(
        body=["The update runs on a copy of the data first, and the row counts in and out "
              "tell you whether it lost anything. Test against data that looks like "
              "production: a staging database with ten rows passes tests that fail on a "
              "million.",
              "Check the database side of a rollback too. A schema change the old "
              "version cannot read turns the rollback into a second outage, which is why "
              "the change is made in two steps that both versions can live with."],
        chips=["a copy", "the counts", "the old version"],
        note="Staging with fake data tests the code, not the change.",
        panel="what the copy gives you",
        fig={"k": "signals", "args": {
            "rows": [("a copy", "safety", "what the update will touch", "ink"),
                     ("rows in", "counted", "how much it read", "ok"),
                     ("rows out", "compared", "did it lose anything", "caution")],
            "note_text": "The counts are the evidence; a copy that ran is not."}},
    ),
    ex2=dict(
        title="The update on a copy, step by step",
        intro=["The update is a change to data, so it gets the same treatment as a "
               "release: run it somewhere safe, count what came out, then decide."],
        rows=[["step", "what you run it on", "what you count"],
              ["copy", "a copy of the data", "rows before"],
              ["update", "the copy only", "rows after"],
              ["compare", "the two counts", "difference"],
              ["roll back", "the schema", "still reads"]],
        cols=_cols(1.5, 2.3, 1.9),
        foot="A difference of zero is the pass. The old version reading the new schema is "
             "the second pass.",
        note="Illustrative: the steps are the method, not a measured result.",
        panel="the data loop",
        fig={"k": "steps", "args": {
            "steps": [("copy the data", "never run it on production first"),
                      ("run the update", "on the copy only"),
                      ("count in and out", "the difference is the answer"),
                      ("roll the schema back", "the old version still reads it")],
            "gate": 2,
            "note_text": "A count that matches is the only evidence the update kept the "
                         "data."}},
    ),
    q=dict(
        text="All 42 regression tests pass and the canary takes 10% of traffic. If the "
             "site serves 12,000 requests an hour, how many requests reach v2.4, and how "
             "many tests failed?",
        hint="12,000 × 10% = 1,200. 42 − 42 = 0.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["12,000 × 0.10", ""],
                   ["42 − 42", ""], ["who sees v2.3", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="10%",
        panel="the canary and the rest",
        headline="of the traffic reaches v2.4: 1,200 requests an hour, and 0 of the 42 "
                 "tests failed.",
        body=["12,000 × 0.10 = 1,200 requests reach the new version, so 10,800 stay on "
              "v2.3: a fault now costs a tenth of the traffic, not all of it.",
              "42 of 42 passing means nothing failed in staging, and staging is the part "
              "that cannot tell you how real traffic behaves."],
        fig={"k": "bars", "args": {
            "rows": [["on v2.4", 1200, "ink"], ["on v2.3", 10800, "ok"]],
            "vmax": 12000, "unit": "", "caption": "requests in the hour",
            "note_text": "The question's own 12,000 requests, split by the scene's 10% "
                         "canary."}},
    ),
    summary=[
        ("A rollback you never ran is a plan.",
         "v2.3 one command away is a way back only if that command has been run once, "
         "including the database side."),
        ("42 of 42 is a count, 10% is a share.",
         "The tests prove the old behaviour still holds. The canary proves the release "
         "survives real traffic."),
        ("Run the update on a copy first.",
         "The row counts in and out are the evidence that nothing was lost. Fake data "
         "tests the code, not the change."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["42 of 42 tests", "the lesson's own staging run"],
              ["10% canary", "the share of traffic the scene sends to v2.4"],
              ["12,000 requests", "the question's own premise, not a measured hour"],
              ["1,200 and 10,800", "12,000 × 0.10, and 12,000 − 1,200"]],
        note="Sources: Google SRE Workbook — Canarying Releases, "
             "sre.google/workbook/canarying-releases/; Martin Fowler — Parallel Change, "
             "martinfowler.com/bliki/ParallelChange.html.",
    ),
)


SPECS["ai-feedback"] = dict(
    objectives=[
        ("Rank by impact, not by count",
         "96 crashes outrank 84 design notes because a crash blocks the task, not "
         "because there are more of them."),
        ("Collect without collecting secrets",
         "An id and what happened is enough to act on; the message content usually is "
         "not, and it is the part that turns feedback into a data problem."),
        ("Close the loop with the reporter",
         "A number that improved while the complaint repeats is a measurement of the "
         "wrong thing."),
    ],
    s1=dict(
        body=["Classify each note by severity, impact, frequency and risk, then rank on "
              "impact times frequency. A crash that blocks the task outranks a colour "
              "that annoys a thousand people.",
              "Collect without collecting secrets: an id and what happened is enough. The "
              "message content usually is not, and holding it turns a feedback list into "
              "a data-protection problem."],
        chips=["impact", "frequency", "risk"],
        strip="frequency alone does not set priority",
        note="A thousand annoyances do not outrank one blocked task.",
        panel="240 notes, by kind",
        fig={"k": "split", "args": {
            "parts": [("crashes", 96, "ink"), ("design", 84, "ok"), ("slow", 60, "caution")],
            "total": 240, "unit": " notes", "label": "the same 240 notes",
            "note_text": "The scene's own 96, 84 and 60, drawn at their own share of 240."}},
    ),
    ex1=dict(
        title="How the list gets its order",
        intro=["The count says how many people hit it. The impact says what it cost them. "
               "The order comes from both, and the count alone gives the wrong list."],
        rows=[["kind", "count", "what it costs the user", "rank"],
              ["crash", "96", "the task stops", "1"],
              ["slow page", "60", "the task drags", "2"],
              ["design note", "84", "the task looks off", "3"]],
        cols=_cols(1.5, 1.1, 2.3, 0.9),
        foot="84 notes rank below 60: the count is the smallest part of the order. Only "
             "the counts come from the lesson; the order comes from the rubric.",
        note="Illustrative: the ranking is the method, not a measured priority list.",
        panel="the order, not the count",
        fig={"k": "steps", "args": {
            "steps": [("classify", "by kind and severity"),
                      ("score impact", "stops, drags, looks off"),
                      ("weight by count", "how many hit it"),
                      ("rank", "the top of the list is next")],
            "gate": 2,
            "note_text": "Impact decides the order; frequency moves it, it does not set "
                         "it."}},
    ),
    mistake=dict(
        title="The list sorted by its loudest number",
        body=["A list sorted by count is a list of the most common complaint, not the most "
              "costly one. The 96 crashes and the 84 design notes land next to each other, "
              "and the crash that stops a checkout looks like a cosmetic ticket.",
              "Sort by what the note cost the user first, then by how many people hit it. "
              "The count breaks ties; it does not set the order."],
        chips=[("sorted by count", "caution"), ("sorted by impact", "ok")],
        side=["The list is long.", "The order is wrong."],
        panel="what the count can and cannot say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["240 notes, one list", "sorted by count"],
            "cause": "The order is a count.",
            "check": "the check: score impact, then weight by count",
            "note_text": "A common complaint and a costly one are not the same note."}},
    ),
    s2=dict(
        body=["Measure the rating before and after the change over the same sample, so the "
              "comparison is between two readings of the same people rather than two "
              "different groups.",
              "A fix that moves the average by less than the spread of the ratings has not "
              "shown anything yet. Ask the people who reported it: a number that improved "
              "while the complaint repeats is measuring the wrong thing."],
        chips=["same sample", "two readings", "ask again"],
        note="A move smaller than the spread is noise with a direction.",
        panel="the loop that closes",
        fig={"k": "steps", "args": {
            "steps": [("measure", "the rating before the fix"),
                      ("fix one thing", "the same sample, again"),
                      ("measure again", "same people, same scale"),
                      ("ask the reporter", "did the complaint stop")],
            "gate": 3,
            "note_text": "The reporter's answer is the last measurement, not the rating."}},
    ),
    ex2=dict(
        title="Two readings of the same sample",
        intro=["Before and after are two readings of one group, and the spread is what "
               "decides whether the move is real."],
        rows=[["step", "what stays fixed", "what you compare"],
              ["sample", "the same people", "before and after"],
              ["scale", "the same scale", "two means"],
              ["spread", "the same spread", "the move"],
              ["reporter", "the reporter", "did it stop"]],
        cols=_cols(1.5, 2.2, 2.0),
        foot="A move smaller than the spread is noise. The reporter's answer is the "
             "measurement the rating cannot give you.",
        note="Illustrative: the steps are the method, not a measured result.",
        panel="what the two readings say",
        fig={"k": "signals", "args": {
            "rows": [("before", "mean", "one reading", "ink"),
                     ("after", "mean", "the same sample", "ok"),
                     ("spread", "wider", "than the move", "caution")],
            "note_text": "If the spread is wider than the move, nothing has been shown."}},
    ),
    q=dict(
        text="240 notes arrived: 96 crashes, 84 design notes and 60 slow pages. What share "
             "of the notes are crashes, and if 25% of the crashes are duplicates, how many "
             "distinct crashes are there?",
        hint="96 ÷ 240 = 0.40. 96 × 0.75 = 72.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["96 ÷ 240", ""],
                   ["96 × 0.75", ""], ["96 + 84 + 60", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="40%",
        panel="the three note kinds",
        headline="of the 240 notes are crashes: 96 of them, and 72 once the duplicates "
                 "are removed.",
        body=["96 ÷ 240 = 0.40, so four notes in ten are crashes, and 96 + 84 + 60 = 240 "
              "confirms the three kinds account for the whole list.",
              "96 × 0.75 = 72 distinct crashes. The 24 duplicates are the same fault "
              "reported twice, and counting them twice moves the list without adding a "
              "single user."],
        fig={"k": "bars", "args": {
            "rows": [["crashes", 96, "ink"], ["design notes", 84, "ok"],
                     ["slow pages", 60, "caution"]],
            "vmax": 100, "unit": "", "caption": "notes in the list",
            "note_text": "The scene's own 96, 84 and 60, on one scale."}},
    ),
    summary=[
        ("Count is not priority.",
         "96 crashes outrank 84 design notes because a crash blocks the task, not "
         "because there are more of them."),
        ("Measure the same sample twice.",
         "A move smaller than the spread of the ratings has not shown anything yet."),
        ("Ask the person who reported it.",
         "A number that improved while the complaint repeats is measuring the wrong "
         "thing."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["240 notes", "the lesson's own split: 96 + 84 + 60"],
              ["96, 84, 60", "the crashes, design notes and slow pages the scene reports"],
              ["25% duplicates", "the question's own premise, not a measured share"],
              ["72 and 40%", "96 × 0.75, and 96 ÷ 240"]],
        note="Sources: Nielsen Norman Group — Severity Ratings for Usability Problems, "
             "nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/.",
    ),
)



SPECS["ai-transform"] = dict(
    objectives=[
        ("Resize scales all four numbers",
         "A box is x, y, width and height, and a resize multiplies every one of them "
         "by the same ratio."),
        ("Check the box against the frame",
         "A box that sat inside the frame can leave it after a crop, and a box outside "
         "the frame is a label nobody can use."),
        ("Give each operation its own rule",
         "A rotation moves corners around the centre, so an axis-aligned box has to "
         "grow. The resize rule applied to a rotation looks right and is wrong."),
    ],
    s1=dict(
        body=["Resize multiplies both coordinates and the size by the same ratio, so the "
              "box keeps its place on the object: 640 \u00d7 480 becomes 320 \u00d7 240, "
              "and a box at 120,80 with size 160,120 becomes 60,40 with size 80,60.",
              "Then check the edges. A box that was inside the frame can leave it after a "
              "crop, and a box outside the frame is a label nobody can use."],
        chips=["same ratio", "all four numbers", "check the edges"],
        strip="the box keeps its place on the object",
        note="Half the image, half every number: 120/640 = 60/320 and 80/480 = 40/240.",
        panel="the box, halved",
        fig={"k": "resize_box", "args": {}},
    ),
    ex1=dict(
        title="One ratio, four numbers",
        intro=["The rule is one multiplication applied to all four numbers. Apply it to "
               "three of them and the box moves off the object without looking wrong."],
        rows=[["number", "640\u00d7480", "\u00d7 0.5", "320\u00d7240"],
              ["x", "120", "60", "60"],
              ["y", "80", "40", "40"],
              ["width", "160", "80", "80"],
              ["height", "120", "60", "60"]],
        cols=_cols(1.6, 1.9, 1.0, 1.9),
        foot="All four come from the scene's own box. Halve any three of them and the "
             "fourth number puts the box somewhere else.",
        note="Illustrative: the method is the rule, the four numbers are the scene's.",
        panel="the rule, applied in order",
        fig={"k": "steps", "args": {
            "steps": [("read the ratio", "320 / 640 = 0.5"),
                      ("multiply x and y", "120, 80 \u2192 60, 40"),
                      ("multiply w and h", "160, 120 \u2192 80, 60"),
                      ("check the edges", "still inside the frame")],
            "gate": 3,
            "note_text": "The last step is the one that catches a box hanging off the "
                         "frame."}},
    ),
    mistake=dict(
        title="The resize rule on a rotation",
        body=["Turn the image 30\u00b0 and multiply the box by a ratio: the box looks "
              "reasonable, sits near the object, and is wrong. A rotation moves each "
              "corner around the centre, so both coordinates change together and the "
              "axis-aligned box has to grow.",
              "Each operation has its own rule. Resize scales, crop shifts x and y and "
              "leaves the size alone, and a rotation grows the box that contains it."],
        chips=[("resize rule on a rotation", "caution"), ("its own rule", "ok")],
        side=["The box looks right.", "The label is wrong."],
        panel="what the wrong rule leaves behind",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a turned image", "the box near the object"],
            "cause": "The rule applied was a resize.",
            "check": "the check: corners move, the box grows",
            "note_text": "A plausible box that misses part of the object is a wrong "
                         "label."}},
    ),
    s2=dict(
        body=["A corner at (x, y) becomes (x cos \u03b8 \u2212 y sin \u03b8, x sin "
              "\u03b8 + y cos \u03b8) around the centre, so both coordinates change "
              "together and an axis-aligned box has to grow to still contain the object.",
              "Crop and rotation each need their own rule. Applying the resize rule to a "
              "rotation gives a box that looks plausible and is wrong."],
        chips=["corners move", "box grows", "one rule"],
        strip="same picture, different geometry, different rule",
        note="160 \u00d7 120 turned 30\u00b0 needs a box of 199 \u00d7 184, not 160 "
             "\u00d7 120.",
        panel="rotation is not a resize",
        fig={"k": "rotate_box", "args": {}},
    ),
    ex2=dict(
        title="Three operations, three rules",
        intro=["The image change and the label change have to be the same change. Read "
               "the operation first, then apply the rule that belongs to it."],
        rows=[["operation", "what changes", "the rule"],
              ["resize", "all four numbers", "multiply by ratio"],
              ["crop", "x and y", "subtract the crop"],
              ["rotate", "the corners", "the box grows"]],
        cols=_cols(1.5, 2.1, 2.2),
        foot="The size stays put in a crop and grows in a rotation. Only a resize touches "
             "all four numbers.",
        note="Illustrative: the rules are the method, not a measured result.",
        panel="which rule belongs to which change",
        fig={"k": "signals", "args": {
            "rows": [("resize", "ratio", "all four numbers", "ok"),
                     ("crop", "shift", "x and y only", "ink"),
                     ("rotate", "corners", "the box grows", "caution")],
            "note_text": "One rule per operation; the wrong one still looks plausible."}},
    ),
    q=dict(
        text="A 640 \u00d7 480 image is resized to 320 \u00d7 240. A box sits at 120,80 "
             "with size 160 \u00d7 120. What are its four numbers after the resize, and "
             "what is the box's area before and after?",
        hint="Every number is multiplied by 0.5. Area is width \u00d7 height.",
        work_title="work it out here",
        work_rows=[["number", "your answer"], ["x = 120", ""], ["y = 80", ""],
                   ["width = 160", ""], ["height = 120", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="\u00d7 0.5",
        panel="the four numbers, halved",
        headline="all four numbers halve: 120,80 with size 160\u00d7120 becomes 60,40 "
                 "with size 80\u00d760.",
        body=["320 / 640 = 0.5 and 240 / 480 = 0.5, one ratio for the frame and the box. "
              "The box keeps its place because 120/640 = 60/320 and 80/480 = 40/240.",
              "The area falls to a quarter: 160 \u00d7 120 = 19,200 px\u00b2 becomes "
              "80 \u00d7 60 = 4,800 px\u00b2, because both sides halve."],
        fig={"k": "bars", "args": {
            "rows": [["width", 80, "ink"], ["x", 60, "ok"], ["height", 60, "ink"],
                     ["y", 40, "caution"]],
            "vmax": 100, "unit": "", "caption": "the four numbers after \u00d7 0.5",
            "note_text": "80, 60, 60 and 40 are 160, 120, 120 and 80 halved."}},
    ),
    summary=[
        ("One ratio, four numbers.",
         "A resize multiplies x, y, width and height by the same 0.5, so the box keeps "
         "its place on the object."),
        ("Check the box against the frame.",
         "A box that sat inside can leave the frame, and a box outside the frame is a "
         "label nobody can use."),
        ("Each operation has its own rule.",
         "A crop shifts x and y, a rotation grows the axis-aligned box, and only a "
         "resize scales all four numbers."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["640 \u00d7 480, 320 \u00d7 240", "the scene's own resize"],
              ["120,80 and 160 \u00d7 120", "the box the scene places"],
              ["60,40 and 80 \u00d7 60", "the scene's own halved box"],
              ["19,200 and 4,800", "160 \u00d7 120 and 80 \u00d7 60, computed here"],
              ["199 \u00d7 184 at 30\u00b0",
               "computed from 160 \u00d7 120; the 30\u00b0 is the slide's own premise"]],
        note="Sources: PyTorch Vision \u2014 Transforming images and boxes, "
             "pytorch.org/vision/stable/transforms.html.",
    ),
)


SPECS["computer-systems"] = dict(
    objectives=[
        ("Name the four stages",
         "Input, processing, storage and output, and what each one costs. A blank "
         "screen does not prove the work did not happen."),
        ("Read a byte",
         "Eight switches hold 256 patterns, and the position of each 1 carries the "
         "value, not the number of ones."),
        ("Tell a name from its object",
         "x points at an object; x = x + 1 builds a new one and moves the name. "
         "y = x adds a second name, it does not copy."),
    ],
    s1=dict(
        body=["The CPU does the arithmetic and the decisions, using RAM as a fast "
              "workspace that empties when the power goes off.",
              "Anything that must survive a restart is written to storage, and the "
              "result reaches a person only through an output stage."],
        chips=["input", "processing", "storage", "output"],
        chip_size=10, chip_w=1.34,
        strip="four stages, and each one costs time",
        note="If the screen is blank, the fault may be the output stage alone.",
        panel="the same four stages, every task",
        fig={"k": "steps", "args": {
            "steps": [("input", "the task arrives"),
                      ("processing", "the CPU works in RAM"),
                      ("storage", "what must survive a restart"),
                      ("output", "the result reaches a person")],
            "note_text": "The work can finish while the output stage fails."}},
    ),
    ex1=dict(
        title="Where the work lives, and how long",
        intro=["Each stage has a different lifetime. RAM empties on a restart, storage "
               "does not, and the screen is only where the result is shown."],
        rows=[["stage", "what it holds", "after a restart"],
              ["input", "the task", "gone"],
              ["processing", "the working state", "gone"],
              ["storage", "what was saved", "still there"],
              ["output", "the result on screen", "gone"]],
        cols=_cols(1.6, 2.6, 1.5),
        foot="A blank screen and an empty save file are different faults: the first is "
             "the output stage, the second is storage.",
        note="Illustrative: the lifetimes are the model, not a measurement.",
        panel="three lifetimes on one slide",
        fig={"k": "signals", "args": {
            "rows": [("RAM", "fast", "gone on restart", "caution"),
                     ("storage", "kept", "survives a restart", "ok"),
                     ("screen", "output", "gone on restart", "ink")],
            "note_text": "Only one of the three is meant to outlive the session."}},
    ),
    mistake=dict(
        title="A blank screen read as a failed task",
        body=["A blank screen says the output stage produced nothing visible. It does "
              "not say the processing failed: the work may have finished, been written "
              "to storage, and never reached the screen.",
              "Check the stages in order. Is the process still running, did the file "
              "get written, and only then look at the screen."],
        chips=[("the screen is the task", "caution"), ("check the stages", "ok")],
        side=["The screen is blank.", "The file may be there."],
        panel="what a blank screen can and cannot say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a blank screen", "no result shown"],
            "cause": "The output stage failed.",
            "check": "the check: process, then file, then screen",
            "note_text": "The last stage failing hides the first three."}},
    ),
    s2=dict(
        body=["10110100 is 128 + 32 + 16 + 4 = 180. The position of each 1 is what "
              "carries the value, not the number of ones.",
              "Text is stored as numbers through a table: a capital A is 65 in ASCII. A "
              "colour, a pixel and a sound sample are all numbers in the same way."],
        chips=["8 switches", "256 patterns", "position wins"],
        chip_size=10, chip_w=1.36,
        strip="one byte, 256 values, 0 to 255",
        note="Eight bits give 2\u2078 = 256 patterns, and the range starts at 0.",
        panel="the bits that are on",
        fig={"k": "bars", "args": {
            "rows": [["128", 128, "ink"], ["32", 32, "ok"], ["16", 16, "ok"],
                     ["4", 4, "caution"]],
            "vmax": 128, "unit": "", "caption": "weights of the 1s in 10110100",
            "note_text": "128 + 32 + 16 + 4 = 180; every 0 bit adds nothing."}},
    ),
    ex2=dict(
        title="Reading one pattern",
        intro=["Write the weight of each position above the bit, then add the weights "
               "under the ones. The count of ones never enters the total."],
        rows=[["position", "7", "6", "5", "4", "3", "2", "1", "0"],
              ["weight", "128", "64", "32", "16", "8", "4", "2", "1"],
              ["10110100", "1", "0", "1", "1", "0", "1", "0", "0"]],
        cols=_cols(1.3, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62),
        foot="The four ones are at 128, 32, 16 and 4. Add those four numbers: 180.",
        note="Illustrative: the method is the table, the pattern is the scene's.",
        panel="how to read any pattern",
        fig={"k": "steps", "args": {
            "steps": [("write the weights", "128 down to 1"),
                      ("keep the ones", "add those weights"),
                      ("ignore the zeros", "they add nothing"),
                      ("check the range", "0 to 255 fits one byte")],
            "gate": 2,
            "note_text": "180 is the sum of four weights, not of four ones."}},
    ),
    s3=dict(
        body=["RAM holds the objects; the program holds names that refer to them, and "
              "two names can refer to the same object.",
              "This is why y = x does not copy: it adds a second name. Changing x "
              "afterwards leaves y on the old object."],
        chips=["a label", "objects in RAM", "y = x no copy"],
        chip_size=10, chip_w=1.36,
        strip="x = x + 1 builds a new object, then moves the name",
        note="Draw names and arrows, not boxes with values inside them.",
        panel="the name moves, the object stays",
        fig={"k": "steps", "args": {
            "steps": [("x = 5", "a name on an object"),
                      ("y = x", "a second name, same object"),
                      ("x = x + 1", "a new object for x"),
                      ("y still points", "at the first object")],
            "gate": 2,
            "note_text": "The old object is unchanged because nothing was copied."}},
    ),
    q=dict(
        text="In 10110100, which weights are on, and what is the total? Then: after "
             "y = x, does changing x change y?",
        hint="Weights run 128, 64, 32, 16, 8, 4, 2, 1. Add the ones under a 1.",
        work_title="work it out here",
        work_rows=[["weight", "your addition"], ["128", ""], ["32", ""],
                   ["16", ""], ["4", ""], ["total", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="180",
        panel="the byte in two parts",
        headline="10110100 is 128 + 32 + 16 + 4, and that is 180.",
        body=["The four ones sit at 128, 32, 16 and 4. The zeros add nothing, so the "
              "number of ones never enters the total.",
              "And y = x adds a second name: x = x + 1 builds a new object for x, so y "
              "still points at the first one. Nothing was copied."],
        fig={"k": "split", "args": {
            "parts": [("the 1s add to 180", 180, "ok"),
                      ("the 0s add to 76", 76, "ink")],
            "total": 256, "unit": "", "label": "one byte, 256 patterns",
            "note_text": "180 + 76 = 256, so the two parts are the whole byte."}},
    ),
    summary=[
        ("Four stages, and the last one can fail alone.",
         "A blank screen says the output stage produced nothing, not that the work did "
         "not happen."),
        ("Position carries the value.",
         "10110100 is 128 + 32 + 16 + 4 = 180, and eight bits hold 256 patterns."),
        ("A name points at an object.",
         "x = x + 1 builds a new object and moves the name; y = x adds a second name."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["2\u2078 = 256", "eight switches, the scene's own count"],
              ["10110100", "the pattern the scene reads"],
              ["128 + 32 + 16 + 4 = 180", "the weights of that pattern's ones"],
              ["65 for A", "ASCII, as the scene states"],
              ["76", "256 \u2212 180, computed here"]],
        note="Sources: Patterson & Hennessy, Computer Organization and Design, ch. 1; "
             "Bryant & O'Hallaron, Computer Systems: A Programmer's Perspective, ch. 2; "
             "Python 3 Reference \u2014 Data model.",
    ),
)


SPECS["data-blocks"] = dict(
    objectives=[
        ("Pick a structure by its promise",
         "Each structure makes one operation cheap and pays for it elsewhere. The "
         "question you need to answer decides which one you want."),
        ("Read the order rule",
         "A stack hands back the last thing added, a queue the first. That one rule "
         "is why undo and print jobs work the way they do."),
        ("Know when a copy is real",
         "b = a adds a second name. A shallow copy makes a new list over the same "
         "inner objects, and a deep copy is the only one that separates them."),
    ],
    s1=dict(
        body=["An array gives a value by index in one step: data[2] is the third "
              "element, whatever the size of the list.",
              "A stack returns the last thing added (undo, the back button) and a "
              "queue returns the first (print jobs, message queues). A balanced tree "
              "finds one item among a million in about 20 comparisons."],
        chips=["array: 1 step", "stack: last in", "queue: first in", "tree: 20"],
        chip_size=9, chip_w=1.33,
        strip="same data, four different promises",
        note="A million items in a plain list would cost a million checks; the tree "
             "costs 20.",
        panel="what one lookup costs",
        fig={"k": "bars", "args": {
            "rows": [["array, by index", 1, "ok"], ["stack, the top", 1, "ok"],
                     ["queue, the front", 1, "ok"],
                     ["balanced tree", 20, "caution"]],
            "vmax": 20, "unit": "",
            "caption": "operations to reach one item",
            "note_text": "One step against twenty: the tree pays, the array does "
                         "not."}},
    ),
    ex1=dict(
        title="Four structures, four cheap operations",
        intro=["Read the middle column as the promise. Everything else about the "
               "structure is a cost you accept to keep that promise."],
        rows=[["structure", "what is cheap", "where you meet it"],
              ["array", "a value by index", "data[2]"],
              ["stack", "last one added", "undo, back"],
              ["queue", "first one added", "print jobs"],
              ["tree", "search", "one in a million"]],
        cols=_cols(1.5, 2.2, 2.0),
        foot="A list in Python is an array under the name: index it and you get the "
             "value in one step.",
        panel="three rules, three everyday jobs",
        fig={"k": "signals", "args": {
            "rows": [("array", "index", "one step", "ok"),
                     ("stack", "last in", "undo", "ink"),
                     ("queue", "first in", "print jobs", "ink")],
            "note_text": "Only the tree has to look; the other three already know "
                         "where to go."}},
    ),
    mistake=dict(
        title="b = a read as a copy",
        body=["b = a does not copy a list. Both names point at the same object, so "
              "appending through b shows up in a.",
              "The bug then appears far from its cause: a function that only touched "
              "b has changed a list it never named."],
        chips=[("b = a is a copy", "caution"), ("a second name", "ok")],
        side=["One list.", "Two names."],
        panel="what one assignment can do",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["b = a", "a changed too"],
            "cause": "The two names point at one list.",
            "check": "the check: print a is b, then append through b",
            "note_text": "Nothing was copied, so nothing was kept apart."}},
    ),
    s2=dict(
        body=["A shallow copy makes a new list whose cells point at the same inner "
              "objects. A deep copy is needed when the inner objects are also "
              "changed.",
              "So ask what the copy has to protect you from before you choose which "
              "one to make."],
        chips=["one outer list", "two names", "copy or share"],
        chip_size=10, chip_w=1.36,
        strip="the copy is only as deep as you made it",
        note="list(a), a[:] and a.copy() are shallow; copy.deepcopy goes all the way "
             "down.",
        panel="how deep the copy goes",
        fig={"k": "steps", "args": {
            "steps": [("a = [[1], [2]]", "one outer list"),
                      ("b = list(a)", "a new outer list"),
                      ("b[0].append(9)", "the inner list is shared"),
                      ("deepcopy(a)", "inner lists copied too")],
            "gate": 2,
            "note_text": "The outer list is new; what its cells point at is not."}},
    ),
    ex2=dict(
        title="Choosing between the two copies",
        intro=["Both copies give you a new outer list. They differ in what happens "
               "to the objects inside it."],
        rows=[["", "shallow", "deep"],
              ["what is new", "the outer list", "every level"],
              ["what is shared", "the inner objects", "nothing"],
              ["breaks when", "an inner edit", "never by sharing"]],
        cols=_cols(1.5, 2.1, 2.1),
        foot="Shallow is enough when only the outer list changes; deep is needed as "
             "soon as an inner object is edited.",
        note="Illustrative: the copy behaviour is the Python data model, not a "
             "measurement.",
        panel="which copy protects you",
        fig={"k": "signals", "args": {
            "rows": [("shallow", "cells", "same inner", "caution"),
                     ("deep", "all levels", "nothing shared", "ok")],
            "note_text": "The extra cost of a deep copy buys separation at every "
                         "level."}},
    ),
    q=dict(
        text="A balanced tree finds one item among a million in about 20 "
             "comparisons. Where does 20 come from? Then: after b = a, does "
             "appending to b change a?",
        hint="Each comparison throws away half of what is left.",
        work_title="work it out here",
        work_rows=[["halvings", "items left"], ["0", "1,000,000"], ["10", ""],
                   ["20", ""], ["comparisons", ""]],
        work_cols=_cols(1.45, 2.05),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="20",
        panel="twenty halvings",
        headline="Twenty halvings take a million down to one.",
        body=["Ten halvings leave 977 and twenty leave 0.95, so 20 comparisons "
              "reach the last item. The count is the number of halvings, not the "
              "number of items.",
              "And b = a adds a second name: appending through b appends to the same "
              "list, so a changes too. Nothing was copied."],
        fig={"k": "steps", "args": {
            "steps": [("1,000,000", "the whole list"),
                      ("after 10", "977 left"),
                      ("after 20", "0.95 left"),
                      ("20 comparisons", "one item found")],
            "gate": 2,
            "note_text": "977 is 1,000,000 \u00f7 2\u00b9\u2070, and 0.95 is "
                         "1,000,000 \u00f7 2\u00b2\u2070."}},
    ),
    summary=[
        ("The structure is a promise.",
         "An array gives a value by index in one step; a stack and a queue differ "
         "only in which end they serve."),
        ("A balanced tree is worth its cost.",
         "One item among a million takes about 20 comparisons, because each one "
         "halves what is left."),
        ("A copy must be real.",
         "b = a adds a second name, a shallow copy makes a new list over the same "
         "inner objects."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["data[2]", "the third element, as the scene states"],
              ["1,000,000 items", "the scene's own count"],
              ["about 20 comparisons", "the scene's figure for a balanced tree"],
              ["977", "1,000,000 \u00f7 2\u00b9\u2070, computed here"],
              ["0.95", "1,000,000 \u00f7 2\u00b2\u2070, computed here"]],
        note="Sources: Python 3 Tutorial \u2014 Data structures "
             "(docs.python.org/3/tutorial/datastructures.html); Python 3 Library "
             "Reference \u2014 copy.",
    ),
)


SPECS["oop-basics"] = dict(
    objectives=[
        ("Tell the description from the thing",
         "The class is written once and holds no student data. Each object made from "
         "it carries its own values."),
        ("Change one object safely",
         "Changing mona.grade leaves ali.grade untouched, because the value lives on "
         "the object and not on the class."),
        ("Put objects in a collection",
         "A list of students gives order and lookup by position, while each object "
         "still keeps its own state."),
    ],
    s1=dict(
        body=["The class holds the attributes and the methods; it holds no student "
              "data of its own.",
              "Changing mona.grade leaves ali.grade untouched, because each object "
              "owns its attribute values."],
        chips=["one description", "many objects", "own values"],
        chip_size=10, chip_w=1.36,
        strip="Student() describes; mona and ali are two things",
        note="If a value belongs to one student, it belongs on the object, not on the "
             "class.",
        panel="from one class to two objects",
        fig={"k": "steps", "args": {
            "steps": [("class Student", "written once"),
                      ("mona = Student()", "one object"),
                      ("ali = Student()", "a second object"),
                      ("mona.grade", "ali.grade unchanged")],
            "gate": 3,
            "note_text": "The class never changes; only the objects carry values."}},
    ),
    ex1=dict(
        title="The class and the object, side by side",
        intro=["Read the two columns as two different jobs. The class says what a "
               "student is; an object is one particular student."],
        rows=[["", "the class", "an object"],
              ["what it is", "a description", "one instance"],
              ["how many", "one", "many"],
              ["what it holds", "fields, methods", "its own values"],
              ["when it exists", "when written", "when you call it"]],
        cols=_cols(1.4, 1.9, 2.4),
        foot="The class is the same code for every student; the values are what "
             "differ.",
        panel="two jobs, one line of code",
        fig={"k": "signals", "args": {
            "rows": [("the class", "one", "no student data", "ink"),
                     ("an object", "many", "own values", "ok")],
            "note_text": "Every object reads the class's methods and keeps its own "
                         "fields."}},
    ),
    mistake=dict(
        title="A value put on the class by mistake",
        body=["An attribute set on the class belongs to the class: every object reads "
              "that one value until an object sets its own.",
              "So a change meant for one student shows up in all of them, and the "
              "line that looks guilty is the one that set the value, not the one that "
              "read it."],
        chips=[("set on the class", "caution"), ("set on the object", "ok")],
        side=["Shared by all.", "Owned by one."],
        panel="why one change hit every object",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["one object changed", "the others changed too"],
            "cause": "The value was set on the class.",
            "check": "the check: print the attribute on two objects",
            "note_text": "A value on the class is one value shared by every object."}},
    ),
    s2=dict(
        body=["The list gives order and lookup by position; the object gives meaning "
              "to each field.",
              "Sorting the list moves references, not the objects themselves, so every "
              "object keeps the values it had."],
        strip="a list of students is a list of references",
        note="A collection separates where something is in the list from what it is.",
        panel="what the list holds",
        fig={"k": "steps", "args": {
            "steps": [("students = [mona, ali]", "a list of references"),
                      ("students[0]", "the first object"),
                      ("sorted(students)", "the references move"),
                      ("mona", "the object is untouched")],
            "gate": 3,
            "note_text": "Sorting changes the order of the list, never the objects."}},
    ),
    ex2=dict(
        title="Which question goes to which one",
        intro=["Ask the list where something is; ask the object what it is. Mixing the "
               "two up is where the confusion starts."],
        rows=[["operation", "the list", "the object"],
              ["lookup", "by position", "by field name"],
              ["sorting", "moves references", "nothing moves"],
              ["what it adds", "order", "meaning"]],
        cols=_cols(1.5, 2.1, 2.1),
        foot="Sorting a list of objects reorders the references; every object keeps "
             "its own values.",
        note="Illustrative: no object is copied when the list is sorted.",
        panel="order here, meaning there",
        fig={"k": "signals", "args": {
            "rows": [("the list", "order", "by position", "ink"),
                     ("the object", "state", "own values", "ok")],
            "note_text": "Two jobs, so a change to one does not disturb the other."}},
    ),
    q=dict(
        text="Write the three lines that make two students from one class and give "
             "only one of them a different grade. Then: after you sort the list, what "
             "moves?",
        hint="The class is called once per object, and a field is set on the object.",
        work_title="work it out here",
        work_rows=[["line", "what it does"], ["1", ""], ["2", ""], ["3", ""],
                   ["after sort", ""]],
        work_cols=_cols(1.15, 2.35),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="own",
        panel="one class, two objects",
        headline="Each object owns its values; the class owns none.",
        body=["mona = Student() and ali = Student() make two objects. Setting "
              "mona.grade changes that object alone, because the value lives on the "
              "object and the class still holds no student data.",
              "Sorting the list moves the references. The objects stay where they are, "
              "so every field keeps the value it had."],
        fig={"k": "steps", "args": {
            "steps": [("mona = Student()", "object one"),
                      ("ali = Student()", "object two"),
                      ("mona.grade = ...", "one object only"),
                      ("sorted(students)", "references move")],
            "gate": 3,
            "note_text": "One class, two objects, two independent sets of values."}},
    ),
    summary=[
        ("A class is a description.",
         "It is written once and holds no student data of its own."),
        ("An object is a thing.",
         "Each one carries its own values, so changing mona.grade leaves ali.grade "
         "alone."),
        ("A list gives order, the object gives meaning.",
         "Sorting moves references, not the objects."),
    ],
    source=dict(
        title="Where this comes from",
        rows=[["Term", "Where it comes from"],
              ["Student()", "the class the scene names, called to make an object"],
              ["mona, ali", "the two objects the scene names"],
              ["attribute", "the class's fields and methods, as the scene states"],
              ["sorting", "the scene's own statement: references move, objects do "
                          "not"]],
        note="Sources: Python 3 Tutorial \u2014 Classes "
             "(docs.python.org/3/tutorial/classes.html); Python 3 Tutorial \u2014 Data "
             "structures (docs.python.org/3/tutorial/datastructures.html).",
    ),
)


SPECS["oop-principles"] = dict(
    objectives=[
        ("Inherit only for an is-a relation",
         "A GraduateStudent is a Student and adds a thesis field. If the relation is "
         "has-a, use a field and leave inheritance alone."),
        ("Replace one behaviour",
         "A subclass keeps the parent's attributes and can override a method with its "
         "own version."),
        ("Read the dispatch",
         "student.promote() runs exactly one version, chosen by the object's class. The "
         "caller never names a class."),
    ],
    s1=dict(
        body=["Inheritance is for an \u201cis a\u201d relation: a GraduateStudent is a "
              "Student and adds a thesis field.",
              "If the relation is \u201chas a\u201d, use a field holding another object "
              "instead. Inheritance that only saves typing couples the two classes "
              "forever."],
        chips=["is-a: subclass", "has-a: a field", "override one method"],
        chip_size=9, chip_w=1.6,
        strip="reuse the shape, replace the behaviour",
        note="Inherit only when the child really is a kind of the parent.",
        panel="what a subclass keeps and adds",
        fig={"k": "steps", "args": {
            "steps": [("class Student", "name, grade, promote()"),
                      ("GraduateStudent(Student)", "is a Student"),
                      ("+ a thesis field", "what the child adds"),
                      ("override promote()", "what the child replaces")],
            "gate": 3,
            "note_text": "The child keeps every attribute and replaces only what it "
                         "names."}},
    ),
    ex1=dict(
        title="Is a, or has a",
        intro=["One sentence decides which of the two you need. Say it out loud before "
               "you write the class line."],
        rows=[["", "is a", "has a"],
              ["the relation", "a kind of", "a part of"],
              ["the code", "a subclass", "a field"],
              ["the example", "GraduateStudent", "a thesis field"],
              ["if you get it wrong", "coupled forever", "still free"]],
        cols=_cols(1.6, 1.9, 2.2),
        foot="Inheritance that only saves typing couples the two classes forever.",
        panel="two relations, two lines of code",
        fig={"k": "signals", "args": {
            "rows": [("is a", "subclass", "reuse, override", "ok"),
                     ("has a", "a field", "no coupling", "ink")],
            "note_text": "Only one of the two relations ties the classes together."}},
    ),
    mistake=dict(
        title="Inheriting to save typing",
        body=["A subclass written only to reuse code ties the child to the parent: "
              "every change the parent takes lands on the child as well.",
              "If the relation is has-a, a field holding another object does the job and "
              "leaves the two free to change apart."],
        chips=[("inherits to reuse", "caution"), ("inherits for is-a", "ok")],
        side=["Tied forever.", "Free to change."],
        panel="why the two classes moved together",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["subclass for reuse", "parent changes hit", "the child"],
            "cause": "The relation was has-a, not is-a.",
            "check": "the check: say \u201ca child is a parent\u201d out loud",
            "note_text": "A relation that cannot be said that way is a field."}},
    ),
    s2=dict(
        body=["The same call text does different work depending on the object. That is "
              "polymorphism: the caller does not name the class.",
              "One path runs, as in any branch. A subclass that forgets to override "
              "simply inherits the parent's version, which is sometimes the bug."],
        strip="one call, one version, chosen by the object",
        note="When the wrong method runs, print the object's class first.",
        panel="where the choice is made",
        fig={"k": "steps", "args": {
            "steps": [("student.promote()", "the same call text"),
                      ("the object's class", "decides the version"),
                      ("one method runs", "never both"),
                      ("no override", "the parent's version")],
            "gate": 2,
            "note_text": "The call site never names a class; the object does."}},
    ),
    ex2=dict(
        title="Which version runs",
        intro=["Two questions settle any dispatch: what class is this object, and does "
               "that class override the method."],
        rows=[["question", "the answer"],
              ["which method runs?", "the object's own class decides"],
              ["how many run?", "exactly one"],
              ["no override in the child?", "the parent's version runs"],
              ["what does the caller name?", "no class at all"]],
        cols=_cols(2.5, 3.2),
        foot="A subclass that forgets to override inherits the parent's version, which "
             "is sometimes the bug.",
        panel="one text, one decision",
        fig={"k": "signals", "args": {
            "rows": [("the call", "one text", "no class named", "ink"),
                     ("the object", "one class", "one method runs", "ok")],
            "note_text": "Nothing at the call site changes; only the object does."}},
    ),
    q=dict(
        text="A class Student has promote(), and GraduateStudent overrides it. Write "
             "the check that shows which version a given object runs. Then: a third "
             "subclass overrides nothing — which version does it run?",
        hint="Ask the object for its class, then compare with the class that defines "
             "the method.",
        work_title="work it out here",
        work_rows=[["object", "its class", "version"],
                   ["Student", "", ""],
                   ["GraduateStudent", "", ""],
                   ["a subclass", "", ""]],
        work_cols=_cols(1.5, 1.05, 0.95),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="one",
        panel="the call and the class",
        headline="One call, one version: the object's class decides.",
        body=["Print the object's class and you have the answer: a Student runs the "
              "parent's promote, a GraduateStudent runs its own, and a subclass with no "
              "override runs the parent's version.",
              "The call text never changes and the caller never names a class. That is "
              "the whole of polymorphism."],
        fig={"k": "steps", "args": {
            "steps": [("print the class", "the object decides"),
                      ("Student", "the parent's version"),
                      ("GraduateStudent", "its own version"),
                      ("no override", "the parent's version")],
            "gate": 1,
            "note_text": "Exactly one of these runs for any one call."}},
    ),
    summary=[
        ("Inherit for is-a, use a field for has-a.",
         "A GraduateStudent is a Student; a thesis is a field on that student."),
        ("A subclass keeps and replaces.",
         "It inherits every attribute and overrides only the behaviour it names."),
        ("One call, one version.",
         "The object's class decides, and a subclass with no override runs the "
         "parent's."),
    ],
    source=dict(
        title="Where this comes from",
        rows=[["Term", "Where it comes from"],
              ["Student", "the parent class the scene names"],
              ["GraduateStudent", "the subclass the scene names, with a thesis field"],
              ["promote()", "the method the scene uses for the override"],
              ["one version", "the scene's own statement: the call runs one method, "
                              "never both"]],
        note="Sources: Python 3 Tutorial \u2014 Inheritance "
             "(docs.python.org/3/tutorial/classes.html).",
    ),
)


def fig_grid(sl, px, py, pw, ph, n=6, target=7):
    """Two dice: every outcome as one cell of an n x n grid, at equal cell size."""
    cell = Inches(0.42)
    x0 = px + Inches(0.95)
    y0 = py + Inches(1.05)
    total = n * n
    hits = sum(1 for a in range(1, n + 1) for b in range(1, n + 1)
               if a + b == target)
    mono_label(sl, px + Inches(0.5), py + Inches(0.72), pw - Inches(1.0),
               "first die down, second die across", size=9)
    for j in range(n):
        text(sl, x0 + cell * (j + 1), y0, cell, cell, [str(j + 1)], size=10,
             color=INK_3, bold=True, font=MONO, align=PP_ALIGN.CENTER,
             anchor=MSO_ANCHOR.MIDDLE)
        text(sl, x0, y0 + cell * (j + 1), cell, cell, [str(j + 1)], size=10,
             color=INK_3, bold=True, font=MONO, align=PP_ALIGN.CENTER,
             anchor=MSO_ANCHOR.MIDDLE)
    for a in range(1, n + 1):
        for b in range(1, n + 1):
            hit = (a + b == target)
            sh = rect(sl, x0 + cell * b, y0 + cell * a, cell, cell,
                      fill=(TEAL if hit else SURFACE), line=LINE)
            tf = sh.text_frame
            tf.word_wrap = False
            tf.margin_left = tf.margin_right = 0
            tf.margin_top = tf.margin_bottom = 0
            tf.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER
            r = p.add_run()
            r.text = str(a + b)
            r.font.size = Pt(10)
            r.font.bold = hit
            r.font.name = MONO
            r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF) if hit else INK_2
    gy = y0 + cell * (n + 1)
    mono_label(sl, px + Inches(0.5), gy + Inches(0.16), pw - Inches(1.0),
               "whole set: %d outcomes" % total, size=10, color=INK)
    mono_label(sl, px + Inches(0.5), gy + Inches(0.44), pw - Inches(1.0),
               "filled: the %d that sum to %d" % (hits, target), size=10,
               color=TEAL)


FIGURES["grid"] = fig_grid
SCALED.add("grid")


def fig_truth(sl, px, py, pw, ph):
    """Every case of P and Q, with the single row where P implies Q is false."""
    cols = ["P", "Q", "P AND Q", "P OR Q", "P \u21d2 Q"]
    rows = [(True, True), (True, False), (False, True), (False, False)]
    cw, ch = Inches(0.92), Inches(0.44)
    x0, y0 = px + Inches(0.48), py + Inches(1.05)
    mono_label(sl, x0, py + Inches(0.7), pw - Inches(1.0),
               "one row per case of P and Q", size=9)
    for j, name in enumerate(cols):
        text(sl, x0 + cw * j, y0, cw, ch, [name], size=8, color=INK_3,
             bold=True, font=MONO, align=PP_ALIGN.CENTER,
             anchor=MSO_ANCHOR.MIDDLE)
    for i, (pv, qv) in enumerate(rows):
        vals = [pv, qv, pv and qv, pv or qv, (not pv) or qv]
        for j, v in enumerate(vals):
            false_impl = (j == 4 and pv and not qv)
            sh = rect(sl, x0 + cw * j, y0 + ch * (i + 1), cw, ch,
                      fill=(CAUTION_100 if false_impl else SURFACE), line=LINE)
            tf = sh.text_frame
            tf.word_wrap = False
            tf.margin_left = tf.margin_right = 0
            tf.margin_top = tf.margin_bottom = 0
            tf.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER
            r = p.add_run()
            r.text = "T" if v else "F"
            r.font.size = Pt(11)
            r.font.bold = false_impl
            r.font.name = MONO
            r.font.color.rgb = CAUTION if false_impl else INK_2
    gy = y0 + ch * (len(rows) + 1)
    mono_label(sl, x0, gy + Inches(0.18), pw - Inches(1.0),
               "false in exactly one row: P true, Q false", size=10,
               color=CAUTION)


FIGURES["truth"] = fig_truth


SPECS["logic-sets"] = dict(
    objectives=[
        ("Test a condition",
         "score >= 50 is true or false, and the boundary value decides which side a "
         "score lands on."),
        ("Read the connectives",
         "AND is true only when both sides are, OR when at least one is, NOT reverses "
         "one answer, and P implies Q is false in one case only."),
        ("Count a set and its subset",
         "Two dice give 36 outcomes; the ones that sum to 7 are a subset, and "
         "probability is the size of the part over the size of the whole."),
    ],
    s1=dict(
        body=["score >= 50 is a test, not a number: it answers true or false for any "
              "score you give it.",
              "A boundary value like 50 decides which side a score lands on, so that "
              "is the value worth testing first."],
        chips=["AND: both true", "OR: at least one", "NOT: reverses one"],
        chip_size=9, chip_w=1.62,
        note="Test the boundary, then test the two sides of it.",
        panel="every case of P and Q",
        fig={"k": "truth", "args": {}},
    ),
    ex1=dict(
        title="The one false case",
        intro=["Write every case of P and Q once, and the table answers all four "
               "connectives at the same time."],
        rows=[["case", "P", "Q", "P \u21d2 Q"],
              ["1", "T", "T", "T"],
              ["2", "T", "F", "F"],
              ["3", "F", "T", "T"],
              ["4", "F", "F", "T"]],
        cols=_cols(1.1, 1.4, 1.4, 1.8),
        foot="Row 2 is the only false case: P true and Q false. That single case is "
             "what a counterexample is.",
        panel="two answers, four cases",
        fig={"k": "signals", "args": {
            "rows": [("P \u21d2 Q", "one case", "P true, Q false", "caution"),
                     ("score >= 50", "50", "one value decides", "ink")],
            "note_text": "Everything else about an implication is true by default."}},
    ),
    mistake=dict(
        title="Testing the middle, not the boundary",
        body=["A test that only tries values far from the line passes while the "
              "boundary is wrong: 90 passes score >= 50 and tells you nothing about "
              "50 itself.",
              "The pair that decides is the boundary and one step below it. 50 passes, "
              "and one less does not."],
        chips=[("only far values", "caution"), ("50 and one less", "ok")],
        side=["Passes anyway.", "Shows the flip."],
        panel="where the answer flips",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["only far values", "boundary untested"],
            "cause": "The answer flips at the boundary.",
            "check": "the check: 50 passes, one less fails",
            "note_text": "A boundary you never try is the bug you never see."}},
    ),
    s2=dict(
        body=["The 36 outcomes of two dice are a set. The outcomes that sum to 7 are a "
              "subset of it, and the grid beside you shows both.",
              "\u201cA or B\u201d is the union, \u201cA and B\u201d is the "
              "intersection, and the two sets are disjoint when the intersection is "
              "empty."],
        strip="count the whole set before you count the part",
        note="Probability is the part over the whole, and only when every outcome is "
             "equally likely.",
        panel="the whole set of two dice",
        fig={"k": "grid", "args": {"n": 6, "target": 7}},
    ),
    ex2=dict(
        title="A part of the whole set",
        intro=["Count the whole set first, then count the cells that pass the test. "
               "The grid counts them for you: six cells sum to 7."],
        rows=[["set", "what it holds", "size"],
              ["all outcomes", "the whole grid", "36"],
              ["sum to 7", "the filled cells", "6"],
              ["probability", "6 \u00f7 36", "1/6"]],
        cols=_cols(1.5, 2.6, 1.0),
        foot="That division is only allowed because every outcome is equally likely: "
             "the size of the part over the size of the whole.",
        panel="the part over the whole",
        fig={"k": "split", "args": {
            "parts": [("sum to 7", 6, "ok"), ("everything else", 30, "ink")],
            "total": 36,
            "label": "the whole set: 36 outcomes",
            "note_text": "6 of 36 outcomes: 6 \u00f7 36 = 1/6."}},
    ),
    q=dict(
        text="Roll two dice. Write the set of all outcomes, then the subset that sums "
             "to 7. How many are in each, and what is the probability?",
        hint="List the pairs that sum to 7 before you count anything.",
        work_title="work it out here",
        work_rows=[["what to write", "your answer"],
                   ["pairs summing to 7", ""],
                   ["how many pairs", ""],
                   ["the whole set", ""],
                   ["probability", ""]],
        work_cols=_cols(1.55, 2.0),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="1/6",
        panel="six cells of the grid",
        headline="6 of 36 outcomes: the probability is 6 \u00f7 36.",
        body=["The pairs are (1,6), (2,5), (3,4), (4,3), (5,2) and (6,1): six cells of "
              "the grid.",
              "Six parts of a whole set of 36, and only because every cell is equally "
              "likely. Load the dice and the count stays, the division stops working."],
        fig={"k": "split", "args": {
            "parts": [("sum to 7", 6, "ok"), ("everything else", 30, "ink")],
            "total": 36,
            "label": "the whole set: 36 outcomes",
            "note_text": "The same 6 of 36, drawn as the share it is."}},
    ),
    summary=[
        ("A condition is a test with two answers.",
         "score >= 50 returns true or false, and the boundary value is the case to "
         "try first."),
        ("P implies Q is false once.",
         "Only P true and Q false breaks it, and that case is what a counterexample "
         "is."),
        ("A set is the whole, a subset is the part.",
         "Two dice give 36 outcomes, six of them sum to 7, and the probability is 6 "
         "over 36."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["36 outcomes", "the caption of the lesson's second scene"],
              ["sum to 7", "the same caption: the subset that sums to 7"],
              ["6 and 1/6", "counted from the 36-cell grid; 6 \u00f7 36 = 1/6"],
              ["score >= 50", "the caption of the lesson's first scene"],
              ["four cases of P and Q", "the lesson's own statement about implication"]],
        note="Sources: Lehman, Leighton & Meyer, Mathematics for Computer Science, "
             "ch. 3; OpenStax Introductory Statistics 2e, ch. 3.",
    ),
)


def _strip_theme_style(prs):
    """Drop the inherited theme style (its effectRef carries a soft shadow that
    LibreOffice paints even when spPr holds an empty effectLst)."""
    for sl in prs.slides:
        for sh in sl.shapes:
            el = sh._element
            for st in el.findall(qn("p:style")):
                el.remove(st)
            spPr = el.find(qn("p:spPr"))
            if spPr is None:
                continue
            if spPr.find(qn("a:effectLst")) is None:
                spPr.append(spPr.makeelement(qn("a:effectLst"), {}))


def _seg(sl, x1, y1, x2, y2, color=TEAL, w=2.25, head=False):
    ln = sl.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, int(x1), int(y1),
                                 int(x2), int(y2))
    ln.line.color.rgb = color
    ln.line.width = Pt(w)
    ln.shadow.inherit = False
    if head:
        lnPr = ln.line._get_or_add_ln()
        lnPr.append(lnPr.makeelement(qn("a:tailEnd"), {"type": "triangle",
                                                       "w": "med", "len": "med"}))
    return ln


def _plane(sl, ox, oy, unit, xmin, xmax, ymin, ymax):
    """A grid of whole steps, closed on all four sides: every line, vertical or
    horizontal, starts and ends on the same whole-step rectangle, so the mesh
    can never overhang the rows and columns it belongs to."""
    ix0, ix1 = int(math.ceil(xmin)), int(math.floor(xmax))
    iy0, iy1 = int(math.ceil(ymin)), int(math.floor(ymax))
    for x in range(ix0, ix1 + 1):
        _seg(sl, ox + x * unit, oy - iy0 * unit, ox + x * unit,
             oy - iy1 * unit, color=LINE, w=0.75)
    for y in range(iy0, iy1 + 1):
        _seg(sl, ox + ix0 * unit, oy - y * unit, ox + ix1 * unit,
             oy - y * unit, color=LINE, w=0.75)
    if ix0 <= 0 <= ix1:
        _seg(sl, ox, oy - iy0 * unit, ox, oy - iy1 * unit, color=INK_3, w=1.0)
    if iy0 <= 0 <= iy1:
        _seg(sl, ox + ix0 * unit, oy, ox + ix1 * unit, oy, color=INK_3, w=1.0)


def _fit(px, py, pw, ph, xmin, xmax, ymin, ymax):
    unit = min((pw - Inches(1.0)) / float(xmax - xmin),
               (ph - Inches(2.45)) / float(ymax - ymin))
    ox = px + Inches(0.5) - xmin * unit
    oy = py + Inches(0.95) + ymax * unit
    return unit, ox, oy


def fig_vectors(sl, px, py, pw, ph, va=(2, 1), vb=(-1, 2)):
    """Two vectors on a grid at the numbers' own scale, with the right angle
    between them drawn: a . b is computed here, never typed in."""
    va = tuple(va)
    vb = tuple(vb)
    xs = [0, va[0], vb[0]]
    ys = [0, va[1], vb[1]]
    xmin, xmax = min(xs) - 1.0, max(xs) + 1.0
    ymin, ymax = min(ys) - 1.0, max(ys) + 1.0
    unit, ox, oy = _fit(px, py, pw, ph, xmin, xmax, ymin, ymax)
    _plane(sl, ox, oy, unit, xmin, xmax, ymin, ymax)
    dot = va[0] * vb[0] + va[1] * vb[1]
    na = math.hypot(*va)
    nb = math.hypot(*vb)
    ua = (va[0] / na, va[1] / na)
    ub = (vb[0] / nb, vb[1] / nb)
    k = unit * 0.34
    p1 = (ox + ua[0] * k, oy - ua[1] * k)
    p2 = (ox + (ua[0] + ub[0]) * k, oy - (ua[1] + ub[1]) * k)
    p3 = (ox + ub[0] * k, oy - ub[1] * k)
    _seg(sl, p1[0], p1[1], p2[0], p2[1], color=INK_3, w=1.0)
    _seg(sl, p2[0], p2[1], p3[0], p3[1], color=INK_3, w=1.0)
    _seg(sl, ox, oy, ox + va[0] * unit, oy - va[1] * unit, color=TEAL, w=2.5,
         head=True)
    _seg(sl, ox, oy, ox + vb[0] * unit, oy - vb[1] * unit, color=CAUTION, w=2.5,
         head=True)
    lw = Inches(1.45)
    lax = ox + va[0] * unit + Inches(0.08)
    if lax + lw > px + pw - Inches(0.2):
        lax = ox + va[0] * unit - lw - Inches(0.08)
    lay = oy - va[1] * unit - Inches(0.30)
    lbx = ox + vb[0] * unit - lw - Inches(0.06)
    if lbx < px + Inches(0.45):
        lbx = ox + vb[0] * unit + Inches(0.08)
    lby = oy - vb[1] * unit - Inches(0.30)
    for (lx, ly, txt, col) in ((lax, lay, "a = (%d, %d)" % va, TEAL),
                               (lbx, lby, "b = (%d, %d)" % vb, CAUTION)):
        lx = max(px + Inches(0.45), min(lx, px + pw - lw - Inches(0.2)))
        ly = max(py + Inches(0.55), ly)
        mono_label(sl, lx, ly, lw, txt, size=10, color=col)
    gy = py + ph - Inches(0.95)
    mono_label(sl, px + Inches(0.5), gy, pw - Inches(1.0),
               "a \u00b7 b = %d\u00b7%d + %d\u00b7%d = %d"
               % (va[0], vb[0], va[1], vb[1], dot), size=10, color=INK)
    mono_label(sl, px + Inches(0.5), gy + Inches(0.28), pw - Inches(1.0),
               "one grid step = 1, so the arrows are the vectors themselves",
               size=9, color=INK_3, bold=False)


FIGURES["vectors"] = fig_vectors
SCALED.add("vectors")


def fig_area(sl, px, py, pw, ph, m=(2, 1, 0, 3)):
    """The unit square and the parallelogram a matrix makes of it, on one grid:
    the area printed is the shoelace area of the drawn corners, and the
    determinant printed beside it is computed from the same four entries."""
    a, b, c, d = m
    base = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    img = [(a * x + b * y, c * x + d * y) for x, y in base]

    def shoelace(pts):
        s = 0.0
        for i in range(len(pts)):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % len(pts)]
            s += x1 * y2 - x2 * y1
        return abs(s) / 2.0

    area = shoelace(img)
    det = a * d - b * c
    allp = img + base
    xmin = math.ceil(min(p[0] for p in allp) - 0.6)
    xmax = math.floor(max(p[0] for p in allp) + 0.6)
    ymin = math.ceil(min(p[1] for p in allp) - 0.6)
    ymax = math.floor(max(p[1] for p in allp) + 0.6)
    gx, gy0 = px + Inches(0.45), py + Inches(0.95)
    gw, gh = pw - Inches(2.9), ph - Inches(2.05)
    unit = min(gw / float(xmax - xmin), gh / float(ymax - ymin))
    ox = gx - xmin * unit
    oy = gy0 + (gh - (ymax - ymin) * unit) / 2.0 + ymax * unit
    _plane(sl, ox, oy, unit, xmin, xmax, ymin, ymax)
    pts = [(int(ox + x * unit), int(oy - y * unit)) for x, y in img]
    builder = sl.shapes.build_freeform(pts[0][0], pts[0][1], scale=1.0)
    builder.add_line_segments(pts[1:], close=True)
    par = builder.convert_to_shape()
    par.fill.solid()
    par.fill.fore_color.rgb = TURQ_100
    par.line.color.rgb = TEAL
    par.line.width = Pt(2.0)
    par.shadow.inherit = False
    sq = [(int(ox + x * unit), int(oy - y * unit)) for x, y in base]
    builder = sl.shapes.build_freeform(sq[0][0], sq[0][1], scale=1.0)
    builder.add_line_segments(sq[1:], close=True)
    unit_sq = builder.convert_to_shape()
    unit_sq.fill.solid()
    unit_sq.fill.fore_color.rgb = CAUTION_100
    unit_sq.line.color.rgb = CAUTION
    unit_sq.line.width = Pt(1.5)
    unit_sq.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    unit_sq.shadow.inherit = False
    lx = gx + (xmax - xmin) * unit + Inches(0.3)
    lw = px + pw - Inches(0.4) - lx
    ly = gy0 + (gh - Inches(0.86)) / 2.0
    for (col, txt) in ((CAUTION, "unit square: 1"),
                       (TEAL, "image: %s" % format(area, "g"))):
        rect(sl, lx, ly + Inches(0.05), Inches(0.16), Inches(0.16), fill=col,
             line=None)
        mono_label(sl, lx + Inches(0.26), ly, lw - Inches(0.26), txt, size=9,
                   color=col, bold=False)
        ly += Inches(0.28)
    gy = py + ph - Inches(0.95)
    mono_label(sl, px + Inches(0.45), gy, pw - Inches(0.9),
               "det = %d\u00b7%d \u2212 %d\u00b7%d = %s"
               % (a, d, b, c, format(det, "g")), size=10, color=INK)
    mono_label(sl, px + Inches(0.45), gy + Inches(0.28), pw - Inches(0.9),
               "the drawn parallelogram has area %s: the same number"
               % format(area, "g"), size=9, color=INK_3, bold=False)


FIGURES["area"] = fig_area
SCALED.add("area")


def fig_tangent(sl, px, py, pw, ph, x0=3.0):
    """The curve f(x) = x^2/4, its tangent at x0, and the rise-over-run
    triangle: the slope printed on the panel is computed here from x0, and the
    curve and the tangent are drawn from the same function and the same point."""
    def f(x):
        return x * x / 4.0

    m = x0 / 2.0
    y0 = f(x0)
    xmin, xmax, ymin, ymax = 0, 5, 0, 5
    gx, gy0 = px + Inches(0.45), py + Inches(0.95)
    gw, gh = pw - Inches(2.9), ph - Inches(2.05)
    unit = min(gw / float(xmax - xmin), gh / float(ymax - ymin))
    ox = gx - xmin * unit
    oy = gy0 + (gh - (ymax - ymin) * unit) / 2.0 + ymax * unit
    _plane(sl, ox, oy, unit, xmin, xmax, ymin, ymax)
    pts = []
    n = 48
    for i in range(n + 1):
        x = xmin + (xmax - xmin) * i / float(n)
        y = f(x)
        if y > ymax:
            break
        pts.append((int(ox + x * unit), int(oy - y * unit)))
    builder = sl.shapes.build_freeform(pts[0][0], pts[0][1], scale=1.0)
    builder.add_line_segments(pts[1:], close=False)
    curve = builder.convert_to_shape()
    curve.fill.background()
    curve.line.color.rgb = TEAL
    curve.line.width = Pt(2.5)
    curve.shadow.inherit = False
    xt1 = x0 - y0 / m
    xt2 = x0 + 1.0
    _seg(sl, ox + xt1 * unit, oy - (m * (xt1 - x0) + y0) * unit,
         ox + xt2 * unit, oy - (m * (xt2 - x0) + y0) * unit, color=CAUTION, w=2.0)
    px0, py0 = ox + x0 * unit, oy - y0 * unit
    pxa, pya = ox + xt2 * unit, oy - y0 * unit
    pxb, pyb = pxa, oy - (y0 + m) * unit
    _seg(sl, px0, py0, pxa, pya, color=INK_3, w=1.0)
    _seg(sl, pxa, pya, pxb, pyb, color=INK_3, w=1.0)
    mono_label(sl, (px0 + pxa) / 2.0 - Inches(0.35), pya + Inches(0.22),
               Inches(0.9), "run 1", size=9, color=INK_3, bold=False)
    mono_label(sl, pxa + Inches(0.08), pyb + Inches(0.24), Inches(1.0),
               "rise %s" % format(m, "g"), size=9, color=INK_3, bold=False)
    dot = rect(sl, int(px0 - Inches(0.05)), int(py0 - Inches(0.05)),
               Inches(0.1), Inches(0.1), fill=INK, line=None,
               shape=MSO_SHAPE.OVAL)
    dot.shadow.inherit = False
    mono_label(sl, px0 - Inches(1.12), py0 - Inches(0.86), Inches(1.05),
               "(%s, %s)" % (format(x0, "g"), format(y0, "g")), size=9,
               color=INK, bold=False)
    lx = gx + (xmax - xmin) * unit + Inches(0.3)
    lw = px + pw - Inches(0.4) - lx
    ly = gy0 + (gh - Inches(0.86)) / 2.0
    for (col, txt) in ((TEAL, "curve f(x) = x\u00b2/4"),
                       (CAUTION, "tangent: slope %s" % format(m, "g"))):
        rect(sl, lx, ly + Inches(0.05), Inches(0.16), Inches(0.16), fill=col,
             line=None)
        mono_label(sl, lx + Inches(0.26), ly, lw - Inches(0.26), txt, size=9,
                   color=col, bold=False)
        ly += Inches(0.28)
    mono_label(sl, px + Inches(0.45), py + ph - Inches(0.95), pw - Inches(0.9),
               "f'(x) = x/2, so at x = %s the slope is %s"
               % (format(x0, "g"), format(m, "g")), size=10, color=INK)
    mono_label(sl, px + Inches(0.45), py + ph - Inches(0.67), pw - Inches(0.9),
               "rise \u00f7 run = %s \u00f7 1 = %s" % (format(m, "g"),
                                                        format(m, "g")),
               size=9, color=INK_3, bold=False)


FIGURES["tangent"] = fig_tangent
SCALED.add("tangent")


def fig_grad(sl, px, py, pw, ph, w=(3, 1), eta=0.4):
    """One partial derivative per weight: the gradient at w and the training
    step against it, both computed here from w and eta, on one grid whose
    range is set by the arrows themselves so nothing leaves the card."""
    g = (w[0] / 2.0, w[1] / 2.0)
    step = (-eta * g[0], -eta * g[1])
    xs = [0, w[0], w[0] + g[0], w[0] + step[0]]
    ys = [0, w[1], w[1] + g[1], w[1] + step[1]]
    xmin = max(0, int(math.floor(min(xs) - 0.3)))
    xmax = int(math.ceil(max(xs) + 0.4))
    ymin = max(0, int(math.floor(min(ys) - 0.3)))
    ymax = int(math.ceil(max(ys) + 0.4))
    gx, gy0 = px + Inches(0.45), py + Inches(0.95)
    gw, gh = pw - Inches(0.9), ph - Inches(2.3)
    unit = min(gw / float(xmax - xmin), gh / float(ymax - ymin))
    ox = gx - xmin * unit
    oy = gy0 + (gh - (ymax - ymin) * unit) / 2.0 + ymax * unit
    _plane(sl, ox, oy, unit, xmin, xmax, ymin, ymax)
    wx, wy = ox + w[0] * unit, oy - w[1] * unit
    _seg(sl, wx, wy, ox + (w[0] + g[0]) * unit, oy - (w[1] + g[1]) * unit,
         color=CAUTION, w=2.5, head=True)
    _seg(sl, wx, wy, ox + (w[0] + step[0]) * unit, oy - (w[1] + step[1]) * unit,
         color=TEAL, w=2.5, head=True)
    dot = rect(sl, int(wx - Inches(0.05)), int(wy - Inches(0.05)), Inches(0.1),
               Inches(0.1), fill=INK, line=None, shape=MSO_SHAPE.OVAL)
    dot.shadow.inherit = False
    bx0, bx1 = ox + xmin * unit, ox + xmax * unit
    by0, by1 = oy - ymax * unit, oy - ymin * unit

    def place(x, y, wid, dy):
        x = max(bx0 + Inches(0.04), min(x, bx1 - wid - Inches(0.04)))
        y = max(by0 + Inches(0.02), min(y + dy, by1 - Inches(0.26)))
        return x, y

    lw1 = Inches(1.5)
    gxp, gyp = place(ox + (w[0] + g[0]) * unit + Inches(0.06),
                     oy - (w[1] + g[1]) * unit, lw1, -Inches(0.28))
    mono_label(sl, gxp, gyp, lw1,
               "gradient (%s, %s)" % (format(g[0], "g"), format(g[1], "g")),
               size=9, color=CAUTION, bold=False)
    lw2 = Inches(1.4)
    sxp, syp = place(ox + (w[0] + step[0]) * unit + Inches(0.06),
                     oy - (w[1] + step[1]) * unit, lw2, Inches(0.1))
    mono_label(sl, sxp, syp, lw2,
               "step (%s, %s)" % (format(step[0], "g"), format(step[1], "g")),
               size=9, color=TEAL, bold=False)
    wxp, wyp = place(wx - Inches(0.15), wy, Inches(1.0), Inches(0.13))
    mono_label(sl, wxp, wyp, Inches(1.0),
               "w = (%s, %s)" % (format(w[0], "g"), format(w[1], "g")), size=9,
               color=INK, bold=False)
    ly = py + ph - Inches(1.12)
    for (col, txt) in ((CAUTION, "gradient = w \u00f7 2"),
                       (TEAL, "step = \u2212%s \u00d7 gradient" % format(eta, "g"))):
        rect(sl, px + Inches(0.45), ly + Inches(0.05), Inches(0.16),
             Inches(0.16), fill=col, line=None)
        mono_label(sl, px + Inches(0.71), ly, pw - Inches(1.2), txt, size=9,
                   color=col, bold=False)
        ly += Inches(0.28)
    mono_label(sl, px + Inches(0.45), py + ph - Inches(0.52), pw - Inches(0.9),
               "w = (%s, %s) is illustrative; slopes follow f'(x) = x/2"
               % (format(w[0], "g"), format(w[1], "g")), size=9, color=INK_3,
               bold=False)


FIGURES["grad"] = fig_grad
SCALED.add("grad")


SPECS["functions-debug"] = dict(
    objectives=[
        ("A call is a binding, not a copy",
         "The parameters a and b are names bound inside the call, and the "
         "caller's variables come back unchanged."),
        ("Return the value, then assert on it",
         "A function that returns a value can be tested in one line; a function "
         "that prints can only be watched."),
        ("Change one thing per run",
         "A wrong result at the end means the fault is in an earlier step, and "
         "two changes at once destroy the evidence."),
    ],
    s1=dict(
        body=["Calling add(3, 4) binds a to 3 and b to 4 inside the call, runs "
              "the body, and hands the value back to the caller. The same inputs "
              "give the same output every time.",
              "The parameters are local names: the caller's variables are not "
              "changed by the function, which is what makes the call safe to "
              "test."],
        chips=["bind", "run", "return"],
        chip_size=10, chip_w=1.35,
        note="Return the value, then assert on the value.",
        panel="inside one call",
        fig={"k": "steps", "args": {
            "steps": [("bind the arguments", "a = 3, b = 4, inside the call"),
                      ("run the body", "return a + b"),
                      ("the caller gets 7", "its own names unchanged")],
            "gate": 2,
            "note_text": "Nothing outside the call was touched."}},
    ),
    ex1=dict(
        title="Three calls, three assertions",
        intro=["Each call below is one line you can assert on. The expected "
               "value is the arithmetic itself, so there is nothing to trust."],
        rows=[["call", "returns", "the assertion"],
              ["add(3, 4)", str(3 + 4), "assert == %d" % (3 + 4)],
              ["add(-1, 1)", str(-1 + 1), "assert == %d" % (-1 + 1)],
              ["add(0, 0)", str(0 + 0), "assert == %d" % (0 + 0)]],
        cols=_cols(1.7, 1.3, 2.2),
        foot="A failing assertion names the call and the value, which is more "
             "than a printed line ever tells you.",
        panel="what you can test",
        fig={"k": "signals", "args": {
            "rows": [("returns a value", "testable", "assert on it", "ok"),
                     ("prints", "watched", "nothing to assert", "caution"),
                     ("changes caller", "no", "the names stay local", "ink")],
            "note_text": "Return the value and the test writes itself."}},
    ),
    mistake=dict(
        title="Two changes in one run",
        body=["The test fails, you fix two things, and it passes. You learned "
              "nothing: either change could have done it, and one of them may "
              "now be wrong in a way the test does not cover.",
              "One change, one run, one observation. That is what makes the next "
              "failure readable."],
        chips=[("two changes", "caution"), ("one change", "ok")],
        side=["No evidence.", "One answer."],
        panel="what each one leaves",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["it passes now", "and you do not know why"],
            "cause": "Two changes moved together.",
            "check": "the check: revert one and run again",
            "note_text": "One change, one run, one observation."}},
    ),
    s2=dict(
        body=["A wrong result at the end means the fault is in one of the steps "
              "before it, not at the end. Assert the value between steps and the "
              "first step where it is wrong is the step that broke.",
              "Then change that one step and run again. The value you print or "
              "assert is the observation; the run is the experiment."],
        strip="find the first wrong step",
        note="Print or assert the value between steps, not only at the end.",
        panel="find the first wrong step",
        fig={"k": "steps", "args": {
            "steps": [("read the inputs", "checked"),
                      ("compute", "checked here"),
                      ("format the answer", "checked here"),
                      ("the answer is wrong", "it broke upstream")],
            "gate": 1,
            "note_text": "The first wrong value names the step that broke."}},
    ),
    ex2=dict(
        title="One change, one run",
        intro=["Debugging is an experiment, so it needs one variable at a time. "
               "Three ways to run the same failing test."],
        rows=[["what you change", "what you learn"],
              ["one line", "that line was the fault"],
              ["two lines", "both moved together"],
              ["nothing, rerun", "the failure is flaky"]],
        cols=_cols(1.6, 3.6),
        foot="If the failure moves when nothing changed, look elsewhere.",
        panel="one change per run",
        fig={"k": "signals", "args": {
            "rows": [("one line", "one run", "one answer", "ok"),
                     ("two lines", "one run", "no answer", "caution"),
                     ("rerun, no change", "flaky", "look elsewhere", "ink")],
            "note_text": "The run is the experiment; the value is the reading."}},
    ),
    q=dict(
        text="Write the one-line assertion that checks add(3, 4) returns 7. Then "
             "say what you would change first if the call returned 6 instead, and "
             "what you would not touch.",
        hint="Assert on the value the call returns, not on anything it prints. "
             "Then change one thing and run again.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the call", ""],
                   ["the value you assert", ""],
                   ["the line that fails", ""],
                   ["what you change first", ""],
                   ["what you leave alone", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="3, 4 and 7 come from the lesson's own call; the expected value is "
             "the arithmetic itself.",
    ),
    ans=dict(
        bignum="7",
        panel="what you assert",
        headline="assert add(3, 4) == 7: one call, one value, one line.",
        body=["The function returns 7, so the assertion passes. If it returned 6 "
              "the assertion fails on that line and names the call, not the whole "
              "program.",
              "Then change one thing: the line the traceback names. Change two "
              "and you cannot say which one mattered."],
        fig={"k": "signals", "args": {
            "rows": [("returns", "7", "asserted on the value", "ok"),
                     ("prints", "watched", "nothing to assert", "caution")],
            "note_text": "A value can be asserted; a print can only be read."}},
    ),
    summary=[
        ("A call binds names and returns a value.",
         "add(3, 4) binds a and b inside the call, returns 7, and leaves the "
         "caller's variables alone."),
        ("Test the value, not the print.",
         "A function that returns a value can be asserted on in one line; a "
         "function that prints can only be watched."),
        ("One change, one run, one observation.",
         "A wrong answer at the end means an earlier step broke, so assert "
         "between steps and change one line at a time."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["add(3, 4) returns 7", "the caption of the lesson's first scene"],
              ["add(-1, 1) and add(0, 0)", "the arithmetic itself, computed at build time"],
              ["assert add(3, 4) == 7", "the same call the caption names"]],
        note="Sources: Python 3 Tutorial, Defining functions "
             "(docs.python.org/3/tutorial/controlflow.html); Errors and exceptions "
             "(docs.python.org/3/tutorial/errors.html).",
    ),
)


SPECS["modules"] = dict(
    objectives=[
        ("A module is a file of names",
         "import math binds one name, and the names inside it are reached "
         "through it."),
        ("Keep the source visible",
         "math.sqrt(9) says where the function came from; from math import sqrt "
         "hides it."),
        ("Pin what you borrow",
         "An unpinned library updates under you, and the failure then appears in "
         "your code, not theirs."),
    ],
    s1=dict(
        body=["math.sqrt(9) is a function someone else wrote, tested and "
              "documented. Using it means trusting its contract, not reading its "
              "source.",
              "import math binds one module name. Every call through that name "
              "says where the function came from, which is what you need a month "
              "later."],
        chips=["import", "call", "check"],
        chip_size=10, chip_w=1.35,
        note="Know which name came from which module when you read the code again.",
        panel="what import brings in",
        fig={"k": "steps", "args": {
            "steps": [("import math", "binds one name: math"),
                      ("math.sqrt(9)", "returns 3.0"),
                      ("the name is in the call", "the source stays visible")],
            "gate": 2,
            "note_text": "The module name is the receipt."}},
    ),
    ex1=dict(
        title="Three calls, three receipts",
        intro=["The same function can arrive by three different names. Only the "
               "first two say where it came from when you read them again."],
        rows=[["call", "returns", "where the name came from"],
              ["math.sqrt(9)", "%.1f" % math.sqrt(9), "the math module"],
              ["math.sqrt(16)", "%.1f" % math.sqrt(16), "the math module"],
              ["sqrt(9), imported", "%.1f" % math.sqrt(9), "your own file"]],
        cols=_cols(1.9, 1.1, 2.4),
        foot="The value is the module's answer; the call tells you whose answer it "
             "was.",
        panel="which name came from where",
        fig={"k": "signals", "args": {
            "rows": [("import math", "one name", "math.sqrt(9)", "ok"),
                     ("from math import sqrt", "one name", "sqrt(9)", "caution"),
                     ("import *", "every name", "no source at all", "caution")],
            "note_text": "The second form hides where the function came from."}},
    ),
    mistake=dict(
        title="An unpinned library",
        body=["It works today. Then the library updates under you and the failure "
              "appears in your code, on a line you never touched.",
              "Pin the version and log the version you actually ran with. Then a "
              "failure names the change instead of costing you a day."],
        chips=[("unpinned", "caution"), ("pinned", "ok")],
        side=["Moves under you.", "Holds still."],
        panel="what each one gives you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["it works today", "and breaks next month"],
            "cause": "The version was never pinned.",
            "check": "the check: log the version you ran",
            "note_text": "Log the version you actually ran with."}},
    ),
    s2=dict(
        body=["A pipeline of stages fails at one of them, and the counts tell you "
              "which. The last count that moved names the stage that broke.",
              "A module you cannot replace has become part of your program's "
              "contract, so treat its version like your own code."],
        strip="the counts name the stage",
        note="Log a count per stage, and log the version of every module in it.",
        panel="which stage stopped",
        fig={"k": "steps", "args": {
            "steps": [("load", "reports a count"),
                      ("clean", "reports a count"),
                      ("score", "the count stops moving")],
            "gate": 1,
            "note_text": "The last count that moved is the last stage that worked."}},
    ),
    ex2=dict(
        title="Read the chain by its counts",
        intro=["One failing stage stops the chain. What the counts do tells you "
               "which stage it was before you read any code."],
        rows=[["what you see", "what it means"],
              ["counts fall at clean", "clean dropped rows"],
              ["counts stop at score", "score raised"],
              ["no count at all", "load never ran"]],
        cols=_cols(2.2, 3.0),
        foot="A stage that raises leaves no count, which is also a reading.",
        panel="what the counts say",
        fig={"k": "signals", "args": {
            "rows": [("counts fall", "dropped", "expected or not", "ink"),
                     ("counts stop", "raised", "read that log", "caution"),
                     ("no count", "skipped", "check the import", "caution")],
            "note_text": "One stage failing stops the chain."}},
    ),
    q=dict(
        text="math.sqrt(9) returns 3.0. Write the import that keeps the source "
             "visible, and say what you would log if the call failed.",
        hint="Keep the module name in the call. Then think about what you would "
             "need to know a month later.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the import line", ""],
                   ["the call", ""],
                   ["the value it returns", ""],
                   ["what you log", ""],
                   ["why the import matters later", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="9 and 3.0 come from the lesson's own call.",
    ),
    ans=dict(
        bignum="3.0",
        panel="what the call keeps",
        headline="import math, then math.sqrt(9) returns 3.0.",
        body=["The module name stays in the call, so a month later you can still "
              "see where the function came from and read that module's contract.",
              "Log the version you ran. An unpinned library updates under you, and "
              "the failure then looks like your bug."],
        fig={"k": "signals", "args": {
            "rows": [("import math", "visible", "math.sqrt(9)", "ok"),
                     ("from math import sqrt", "hidden", "sqrt(9)", "caution")],
            "note_text": "The second form works; you just cannot see whose it is."}},
    ),
    summary=[
        ("A module is a file of names.",
         "import math binds one name, and the functions inside it are reached "
         "through that name."),
        ("Keep the source visible.",
         "math.sqrt(9) returns 3.0 and says where it came from; from math import "
         "sqrt returns the same 3.0 and hides it."),
        ("Pin and log the version.",
         "An unpinned library updates under you; the version in the log is what "
         "turns a mystery into a change."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["math.sqrt(9) returns 3.0", "the caption of the lesson's first scene"],
              ["math.sqrt(16) returns 4.0", "computed by the math module at build time"],
              ["sqrt(9) returns 3.0", "the same module, imported by name"]],
        note="Source: Python 3 Tutorial, Modules "
             "(docs.python.org/3/tutorial/modules.html).",
    ),
)


SPECS["data-risk"] = dict(
    objectives=[
        ("Two numbers, both decisions",
         "RPO is how much data you may lose and RTO is how long you may be down. "
         "Neither is a feature of the software."),
        ("The schedule sets the RPO",
         "A nightly backup means up to 24 hours of work can vanish, so a smaller "
         "RPO means a different schedule."),
        ("A restore proves the RTO",
         "A backup nobody restored is a hope. Restore on a schedule and time the "
         "restore, or RTO is a guess."),
    ],
    s1=dict(
        body=["A full backup plus the daily changes since it gives one restore "
              "point. The gap between that point and the incident is the data you "
              "lose: with nightly backups, up to 24 hours of work.",
              "RPO is chosen by the backup schedule. RTO is the other number, and "
              "only a timed restore proves it."],
        chips=["RPO", "RTO", "restore"],
        chip_size=10, chip_w=1.35,
        note="RPO is chosen by the schedule; RTO is proven by a timed restore.",
        panel="where the restore point is",
        fig={"k": "steps", "args": {
            "steps": [("the full backup", "the restore point"),
                      ("daily changes", "kept since then"),
                      ("the incident", "the gap is what you lose")],
            "gate": 2,
            "note_text": "The gap is the RPO you chose."}},
    ),
    ex1=dict(
        title="The two numbers side by side",
        intro=["Both are decisions, and each one has a different owner and a "
               "different proof. Mixing them up is how a plan passes review and "
               "fails in a real incident."],
        rows=[["", "RPO", "RTO"],
              ["question", "how much you may lose", "how long you are down"],
              ["set by", "the backup schedule", "the recovery plan"],
              ["proof", "check the restore point", "time a real restore"]],
        cols=_cols(1.2, 2.25, 2.25),
        body_font=BODY,
        foot="If a smaller RPO is needed, the schedule changes. If a smaller RTO "
             "is needed, the recovery changes.",
        panel="what each number decides",
        fig={"k": "signals", "args": {
            "rows": [("recovery point", "RPO", "data you may lose", "ink"),
                     ("recovery time", "RTO", "time you are down", "ok")],
            "note_text": "One number per question."}},
    ),
    mistake=dict(
        title="A backup nobody restored",
        body=["The log says the backup ran, so the plan is marked green. Nobody "
              "has restored it, so nobody knows whether the restore works or how "
              "long it takes.",
              "RTO is then a guess. Restore on a schedule and time the restore, "
              "and the guess becomes a number."],
        chips=[("never restored", "caution"), ("timed restore", "ok")],
        side=["RTO is a guess.", "RTO is a number."],
        panel="what each one gives you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the backup ran", "and nobody restored it"],
            "cause": "A backup is a hope until a restore is timed.",
            "check": "the check: restore, then time it",
            "note_text": "Silence is not success; a timed restore is."}},
    ),
    s2=dict(
        body=["Rows in, rows out, rows rejected: three counts are the whole health "
              "check. When they stop adding up the pipeline is losing data even "
              "while it reports success.",
              "Keep the rejected rows with their reason. They are the cheapest way "
              "to find the source that went bad."],
        strip="in = out + rejected",
        note="Silence is not success. A count is.",
        panel="the three counts",
        fig={"k": "steps", "args": {
            "steps": [("rows in", "what arrived"),
                      ("rows out", "what was written"),
                      ("rows rejected", "what was dropped, with a reason")],
            "gate": 2,
            "note_text": "The three counts must add up."}},
    ),
    ex2=dict(
        title="Read the counts, not the green tick",
        intro=["An example run, with illustrative counts: 1,000 in, 990 written, "
               "10 rejected. The three numbers add up, which is the point."],
        rows=[["count", "what it tells you"],
              ["rows in", "1,000 arrived (illustrative)"],
              ["rows out", "990 written (illustrative)"],
              ["rows rejected", "10 dropped (illustrative)"]],
        cols=_cols(1.7, 3.5),
        foot="1,000 = 990 + 10 by construction. The counts are illustrative; the "
             "check itself is not.",
        panel="does it add up",
        fig={"k": "signals", "args": {
            "rows": [("the three sums", "adds up", "the run is whole", "ok"),
                     ("counts drift", "losing", "yet says success", "caution"),
                     ("no counts", "silence", "not a success", "caution")],
            "note_text": "Silence is not success. A count is."}},
    ),
    q=dict(
        text="You take a nightly backup, and the incident happens 24 hours after "
             "the last one. How much data may you lose, what is that number "
             "called, and what would you change to make it smaller?",
        hint="Start from the gap between the restore point and the incident, then "
             "name the number and the thing that sets it.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["hours since the backup", ""],
                   ["the data you may lose", ""],
                   ["its name", ""],
                   ["what you change", ""],
                   ["what you must then prove", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="24 hours comes from the lesson's own caption.",
    ),
    ans=dict(
        bignum="24 h",
        panel="what the number is called",
        headline="RPO = 24 hours: the most you may lose, set by the schedule.",
        body=["With a nightly backup the restore point is up to 24 hours old, so up "
              "to 24 hours of work can vanish. A smaller RPO means a more frequent "
              "schedule, not a better apology.",
              "The other number is RTO: how long you may be down, proven by a "
              "timed restore rather than by a green log."],
        fig={"k": "signals", "args": {
            "rows": [("backup ran", "green", "not a restore", "caution"),
                     ("restore timed", "proven", "that is RTO", "ok")],
            "note_text": "RTO is proven, not assumed."}},
    ),
    summary=[
        ("RPO and RTO are decisions.",
         "RPO is how much data you may lose; RTO is how long you may be down. "
         "Neither is a feature you buy."),
        ("The schedule sets the RPO.",
         "Nightly backups mean up to 24 hours can vanish, so a smaller RPO means a "
         "more frequent schedule."),
        ("Counts, not silence.",
         "Rows in, rows out and rows rejected must add up, and a backup only counts "
         "once a timed restore has proven it."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["24 hours", "the caption of the lesson's first scene"],
              ["RPO / RTO", "the lesson's subtitle and first keyline"],
              ["1,000 / 990 / 10", "illustrative counts, labelled on the slide"]],
        note="Sources: NIST SP 800-34 Rev. 1, Contingency planning guide; "
             "Kleppmann, Designing Data-Intensive Applications, ch. 10.",
    ),
)


SPECS["projects"] = dict(
    objectives=[
        ("A project is a chain of stages",
         "Collect, clean, transform, store, analyse: each stage hands its output "
         "to the next, and a failure in one travels to the end."),
        ("Done is a check, not a feeling",
         "Every stage needs one command that says it is done before the next stage "
         "starts."),
        ("Name the single point of failure",
         "Every layer has at least one: the balancer, a server, the database, the "
         "backup."),
    ],
    s1=dict(
        body=["Collect, clean, transform, store, analyse. A project is a chain of "
              "small stages, and a failure in one stage travels to the end of the "
              "chain.",
              "So do not start the next stage until the previous one has a check "
              "you can run in one command. That check is what done means."],
        chips=["collect", "clean", "analyse"],
        chip_size=10, chip_w=1.35,
        note="Define done as a check, not as a feeling.",
        panel="one stage at a time",
        fig={"k": "steps", "args": {
            "steps": [("collect", "one command checks it"),
                      ("clean", "one command checks it"),
                      ("analyse", "an upstream failure lands here")],
            "gate": 2,
            "note_text": "The last stage shows the first stage's failure."}},
    ),
    ex1=dict(
        title="Five stages, five checks",
        intro=["Each stage below is done when its check passes, and the next stage "
               "does not start before that. Nothing here is a matter of opinion."],
        rows=[["stage", "the check that says it is done"],
              ["collect", "the row count matches the source"],
              ["clean", "every rejected row has a reason"],
              ["transform", "in = out + rejected"],
              ["store", "a read returns the written row"],
              ["analyse", "the path runs end to end"]],
        cols=_cols(1.6, 4.1),
        body_font=BODY,
        foot="A demo is a stage too: it proves the path works, not that the numbers "
             "are right.",
        panel="what a demo proves",
        fig={"k": "signals", "args": {
            "rows": [("a demo", "runs", "the path works", "ink"),
                     ("the numbers", "unproven", "not checked", "caution")],
            "note_text": "A demo is a stage, not a proof."}},
    ),
    mistake=dict(
        title="It only runs on your laptop",
        body=["The project runs on the machine you built it on, with the account you "
              "happened to be signed in as and the database you made in a hurry.",
              "That is not deployed. Name the machine, the account and the database "
              "it uses, and the deployment becomes a thing you can check."],
        chips=[("my laptop", "caution"), ("named parts", "ok")],
        side=["Not deployed.", "Checkable."],
        panel="what each one gives you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["it works here", "on my laptop"],
            "cause": "Nobody named the machine, the account or the database.",
            "check": "the check: write all three down",
            "note_text": "A project that runs on one laptop is not deployed."}},
    ),
    s2=dict(
        body=["Every layer has at least one single point of failure: the balancer, a "
              "server, the database, the backup. One server with no backup means the "
              "failure is not a question of if.",
              "Write the single point down before someone finds it for you, and give "
              "each one an owner."],
        strip="name the single point before someone finds it",
        note="Write down the single point of failure before someone finds it for you.",
        panel="one of each",
        fig={"k": "steps", "args": {
            "steps": [("the balancer", "one entry point"),
                      ("the server", "one machine"),
                      ("the database", "one copy"),
                      ("the backup", "one untimed restore")],
            "gate": 3,
            "note_text": "Every layer has at least one."}},
    ),
    ex2=dict(
        title="Find the single point of failure",
        intro=["One question per layer. If the answer is one, that layer is a single "
               "point of failure and it needs a plan."],
        rows=[["layer", "the single point", "how you find it"],
              ["balancer", "one entry point", "take it down"],
              ["server", "one machine", "list the machines"],
              ["database", "one copy", "ask for a replica"],
              ["backup", "one restore", "time one"]],
        cols=_cols(1.6, 2.0, 2.1),
        body_font=BODY,
        foot="A single point with a plan is a risk you accepted; without a plan it is "
             "a surprise waiting.",
        panel="how many of each",
        fig={"k": "signals", "args": {
            "rows": [("one of each", "normal", "not a plan", "caution"),
                     ("written down", "named", "someone owns it", "ok")],
            "note_text": "Name it before someone finds it for you."}},
    ),
    q=dict(
        text="Your project runs on your laptop. Name the three things you must write "
             "down before you call it deployed, and one check that tells you the "
             "collect stage is done.",
        hint="The three things are what the project depends on and never names. The "
             "check is one command, not a look at the output.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the machine", ""],
                   ["the account", ""],
                   ["the database", ""],
                   ["the collect check", ""],
                   ["what a demo proves", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="The three things come from the lesson's second scene.",
    ),
    ans=dict(
        bignum="3",
        panel="what you write down",
        headline="Name the machine, the account and the database.",
        body=["Those three are what the project actually depends on, and the reason "
              "it works on your laptop and nowhere else.",
              "Then give the collect stage one check: the row count matches the "
              "source. A demo proves the path runs, not that the numbers are right."],
        fig={"k": "signals", "args": {
            "rows": [("a demo", "runs", "the path works", "ink"),
                     ("the numbers", "unproven", "not checked", "caution")],
            "note_text": "A demo is a stage, not a proof."}},
    ),
    summary=[
        ("Stages with checks.",
         "Collect, clean, transform, store, analyse, and no stage starts until the "
         "one before it has a check you can run."),
        ("Done is a check.",
         "A check you can run in one command, not a feeling that it looks right."),
        ("Name the single points.",
         "The machine, the account, the database, the backup: written down, with an "
         "owner, before someone finds them for you."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["five stages", "the caption of the lesson's first scene"],
              ["machine, account, database: 3", "the first body line of the second scene"],
              ["no other numbers", "the lesson carries none"]],
        note="Sources: Kleppmann, Designing Data-Intensive Applications, ch. 1; "
             "NIST SP 800-34 Rev. 1, Contingency planning guide.",
    ),
)


_PAIRS = [a + b for a in range(1, 7) for b in range(1, 7)]
_WAYS = {t: _PAIRS.count(t) for t in range(2, 13)}
_SKEW = [1, 1, 1, 2, 2, 3, 9]
_SKEW_MEAN = "%.2f" % (sum(_SKEW) / len(_SKEW))
_SKEW_MED = sorted(_SKEW)[len(_SKEW) // 2]

SPECS["probability-intro"] = dict(
    objectives=[
        ("Probability is a ratio of counts",
         "Two dice give 36 equally likely outcomes, and six of them make seven, "
         "so P(sum = 7) = 6/36 = 0.167."),
        ("The complement is the fastest check",
         "P(event) + P(not event) = 1. A probability above 1 or below 0 means the "
         "set was counted wrong."),
        ("The shape picks the summary",
         "Mean and standard deviation for a symmetric curve, median and quartiles "
         "for a skewed one."),
    ],
    s1=dict(
        body=["Two dice have 36 equally likely outcomes. Six of those pairs make a "
              "seven, so the probability is a ratio of counts: 6/36, which is 1/6, "
              "about 0.167.",
              "The counting argument only works while the outcomes stay equally "
              "likely. Loaded dice break the ratio, not the arithmetic."],
        chips=["36 outcomes", "6 make seven", "6/36 = 0.167"],
        chip_size=9, chip_w=1.62,
        note="If a probability is above 1 or below 0, the set was counted wrong.",
        panel="six of thirty-six outcomes",
        fig={"k": "split", "args": {
            "parts": [("sum = 7", 6, "ok"), ("not 7", 30, "ink")],
            "total": 36,
            "note_text": "Six of the 36 pairs make a seven."}},
    ),
    ex1=dict(
        title="Four counts, four probabilities",
        intro=["Every count below is out of the same 36 pairs, which is what makes "
               "the ratios comparable."],
        rows=[["sum", "ways to make it", "probability"],
              ["7", str(_WAYS[7]), "%d/36 = %.3f" % (_WAYS[7], _WAYS[7] / 36)],
              ["6", str(_WAYS[6]), "%d/36 = %.3f" % (_WAYS[6], _WAYS[6] / 36)],
              ["2", str(_WAYS[2]), "%d/36 = %.3f" % (_WAYS[2], _WAYS[2] / 36)],
              ["not 7", str(36 - _WAYS[7]), "%d/36 = %.3f" % (36 - _WAYS[7], (36 - _WAYS[7]) / 36)]],
        cols=_cols(1.3, 2.0, 2.4),
        body_font=BODY,
        foot="Each of the 36 pairs is equally likely, which is why the count is the "
             "probability.",
        panel="counts out of 36",
        fig={"k": "bars", "args": {
            "rows": [("sum = 7", _WAYS[7], "ok"),
                     ("sum = 6", _WAYS[6], "ink"),
                     ("sum = 2", _WAYS[2], "ink"),
                     ("not 7", 36 - _WAYS[7], "caution")],
            "vmax": 30, "unit": "",
            "note_text": "Seven is the likeliest sum; the rest is its complement."}},
    ),
    mistake=dict(
        title="A probability of 1.4",
        body=["It looked reasonable until it was written down. A probability of 1.4 "
              "means the set was counted twice, or the outcomes were never equally "
              "likely.",
              "Add the event and its complement: if they do not come to 1, the "
              "counting is wrong, not the arithmetic."],
        chips=[("P = 1.4", "caution"), ("P + P' = 1", "ok")],
        side=["A counting bug.", "A check that runs."],
        panel="what each one tells you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["P = 1.4", "and it looked fine"],
            "cause": "The set was counted twice, or the outcomes were not equally "
                     "likely.",
            "check": "the check: P + its complement = 1",
            "note_text": "Above 1 or below 0, the set was counted wrong."}},
    ),
    s2=dict(
        body=["A probability distribution assigns a probability to every possible "
              "value; a histogram estimates it from data. Two data sets can share a "
              "mean and differ completely in spread and shape.",
              "With the illustrative set 1, 1, 1, 2, 2, 3, 9 the mean is "
              + _SKEW_MEAN + " and the median is " + str(_SKEW_MED) + ", and the "
              "single 9 is what pulls the mean away."],
        strip="the shape decides which summary is honest",
        note="Report the shape with the number, or the number lies by omission.",
        panel="illustrative data: one long tail",
        fig={"k": "markers", "args": {
            "values": _SKEW,
            "mean": round(sum(_SKEW) / len(_SKEW), 2),
            "median": _SKEW_MED, "vmax": 9,
            "note_text": "Illustrative: mean " + _SKEW_MEAN + ", median "
                         + str(_SKEW_MED) + "."}},
    ),
    ex2=dict(
        title="Which summary is honest",
        intro=["The shape of the data decides which two numbers you report. "
               "Reporting the wrong pair is how a true number misleads."],
        rows=[["the shape", "the honest summary"],
              ["symmetric", "mean and standard deviation"],
              ["skewed", "median and quartiles"],
              ["two shapes, one mean", "different spread, different story"]],
        cols=_cols(2.2, 3.0),
        body_font=BODY,
        foot="Two data sets can share a mean and differ completely in spread and "
             "shape, so the mean alone cannot tell them apart.",
        panel="one summary per shape",
        fig={"k": "signals", "args": {
            "rows": [("symmetric", "mean", "and SD", "ok"),
                     ("skewed", "median", "and quartiles", "caution")],
            "note_text": "The shape picks the pair, not your habit."}},
    ),
    q=dict(
        text="Two dice, 36 equally likely outcomes. What is P(sum = 7), what is "
             "P(the sum is not 7), and what check tells you the two answers are "
             "right?",
        hint="Count the pairs that make seven, then take the rest. The check is one "
             "addition.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["outcomes in total", ""],
                   ["ways to make 7", ""],
                   ["P(sum = 7)", ""],
                   ["P(not 7)", ""],
                   ["the check", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="36 comes from two dice; nothing here is illustrative.",
    ),
    ans=dict(
        bignum="6/36",
        panel="the count is the probability",
        headline="P(sum = 7) = 6/36 = 0.167, and the complement is 30/36.",
        body=["Six of the 36 pairs make seven, and the other 30 do not. Adding the "
              "two gives 36/36 = 1, which is the check.",
              "If the two do not add to 1, the set was counted wrong. That check "
              "catches more wrong answers than any formula."],
        fig={"k": "split", "args": {
            "parts": [("sum = 7", 6, "ok"), ("not 7", 30, "ink")],
            "total": 36,
            "note_text": "Six of 36, and thirty of 36: the two make 1."}},
    ),
    summary=[
        ("Probability is a ratio of counts.",
         "Six of the 36 equally likely pairs make seven, so P(sum = 7) = 6/36 = "
         "0.167."),
        ("Add the complement.",
         "P(event) + P(not event) = 1, and anything outside 0 to 1 means the "
         "counting is wrong."),
        ("The shape picks the summary.",
         "Mean and standard deviation for a symmetric curve, median and quartiles "
         "for a skewed one."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["6/36 = 0.167", "the caption of the lesson's first scene"],
              ["36 outcomes, ways per sum", "two dice, counted at build time"],
              ["1, 1, 1, 2, 2, 3, 9", "illustrative data, labelled on the slide"],
              ["mean " + _SKEW_MEAN + ", median " + str(_SKEW_MED),
               "computed from that set at build time"]],
        note="Sources: OpenStax Introductory Statistics 2e, ch. 3 (Probability "
             "topics) and ch. 2 and ch. 5.",
    ),
)


def _f(a):
    return 2 * a + 1

SPECS["spreadsheets"] = dict(
    objectives=[
        ("A cell holds a relation",
         "=2*A1+1 is a relation, not the number 7: the cell shows the result and "
         "recomputes when A1 changes."),
        ("A typed number freezes the sheet",
         "Type 7 over the formula and the next change to A1 leaves a wrong number "
         "sitting there silently."),
        ("Three visible steps",
         "Raw column, then a calculated column, then a summary, with one row per "
         "record and one meaning per column."),
    ],
    s1=dict(
        body=["A1 holds 3 and the cell holds =2*A1+1. The cell is a relation, not "
              "the number 7: what you see is the result of the relation, and it "
              "recomputes when the input changes.",
              "That is the whole point of a spreadsheet. A typed number where a "
              "formula belongs turns the sheet into a picture of old data."],
        chips=["A1 = 3", "=2*A1+1", "shows 7"],
        chip_size=10, chip_w=1.45,
        note="If you typed a number where a formula belongs, the sheet is a picture.",
        panel="the relation and its result",
        fig={"k": "steps", "args": {
            "steps": [("A1 = 3", "the input"),
                      ("=2*A1+1", "the relation"),
                      ("the cell shows 7", "change A1 and it recomputes")],
            "gate": 1,
            "note_text": "The formula is the cell, not the number in it."}},
    ),
    ex1=dict(
        title="One formula, three inputs",
        intro=["The formula never changes. Only the input does, and the cell follows "
               "it every time."],
        rows=[["A1", "the formula", "the cell shows"],
              ["3", "=2*A1+1", str(_f(3))],
              ["5", "=2*A1+1", str(_f(5))],
              ["10", "=2*A1+1", str(_f(10))]],
        cols=_cols(1.4, 2.2, 2.1),
        foot="The relation is what the sheet stores. The number is only what it shows "
             "this time.",
        panel="formula kept, number typed",
        fig={"k": "signals", "args": {
            "rows": [("the formula", "kept", "recomputes", "ok"),
                     ("a typed 7", "frozen", "stays wrong", "caution")],
            "note_text": "Only one of them follows the input."}},
    ),
    mistake=dict(
        title="Someone typed over the formula",
        body=["The number looked right that day, so it was typed in and the formula "
              "was gone. The next time A1 changed, the cell kept the old answer and "
              "nothing warned anyone.",
              "The fix is not a better number. It is the relation back in the cell, "
              "with the reference pointing at the input."],
        chips=[("typed 7", "caution"), ("kept formula", "ok")],
        side=["A picture.", "A sheet."],
        panel="what each one leaves",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["someone typed 7", "over the formula"],
            "cause": "The relation is gone, so the cell cannot follow the input.",
            "check": "the check: change A1 and watch",
            "note_text": "A typed number makes the sheet a picture."}},
    ),
    s2=dict(
        body=["Raw column, then a calculated column, then a summary. Each step stays "
              "visible instead of hiding inside one giant cell, and the sheet can be "
              "read by someone else.",
              "Keep one row per record and one meaning per column. Otherwise every "
              "later calculation has to guess what a column means."],
        strip="raw, then calculated, then a summary",
        note="Tidy data first; every chart after that gets easier.",
        panel="three visible steps",
        fig={"k": "steps", "args": {
            "steps": [("raw column", "the data as it arrived"),
                      ("calculated column", "one formula, copied down"),
                      ("summary", "one number per question")],
            "gate": 2,
            "note_text": "Each step visible, none hidden in a giant cell."}},
    ),
    ex2=dict(
        title="What the references and the layout do",
        intro=["Two things in a sheet decide whether it survives being copied and "
               "sorted: the reference, and the layout."],
        rows=[["what it decides", "the effect"],
              ["$A$1 vs A1", "whether it moves on copy"],
              ["a merged cell", "sorting and filtering stop working"],
              ["two meanings in one column", "every later calculation guesses"]],
        cols=_cols(2.4, 3.0),
        body_font=BODY,
        foot="A merged cell holds the value in one place but looks like it covers "
             "several, which is why sorting breaks.",
        panel="absolute and relative",
        fig={"k": "signals", "args": {
            "rows": [("$A$1", "absolute", "does not move", "ok"),
                     ("A1", "relative", "moves when copied", "ink")],
            "note_text": "The $ decides what moves."}},
    ),
    q=dict(
        text="A1 holds 3 and B1 holds =2*A1+1. What does B1 show, what does it show "
             "after A1 becomes 5, and what would you write so the formula still "
             "points at A1 when copied down a column?",
        hint="Work the relation twice, then decide which part of the reference has to "
             "stay fixed.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["B1 with A1 = 3", ""],
                   ["B1 with A1 = 5", ""],
                   ["why the cell changed", ""],
                   ["the reference to copy down", ""],
                   ["what breaks if you type 7", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="3, 5 and 7 come from the lesson's own scene.",
    ),
    ans=dict(
        bignum="7",
        panel="the formula recomputes",
        headline="=2*A1+1 shows 7, and 11 once A1 becomes 5.",
        body=["The cell holds the relation, so changing the input changes the answer "
              "with no other edit. Typing 7 would freeze it, and the next change to "
              "A1 would leave a wrong number behind.",
              "To copy the formula down a column and still point at A1, write $A$1. "
              "The $ is what decides whether a reference moves."],
        fig={"k": "signals", "args": {
            "rows": [("the formula", "kept", "recomputes", "ok"),
                     ("a typed 7", "frozen", "stays wrong", "caution")],
            "note_text": "Only one of them follows the input."}},
    ),
    summary=[
        ("A cell holds a relation.",
         "=2*A1+1 shows 7 today and 11 when A1 becomes 5, because the relation is "
         "what the cell stores."),
        ("Never type over the formula.",
         "A typed number freezes the cell, and the next change to the input leaves a "
         "wrong answer with no warning."),
        ("Three visible steps.",
         "Raw column, calculated column, summary: one row per record, one meaning "
         "per column, no merged cells."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["=2*A1+1 shows 7", "the caption of the lesson's first scene"],
              ["A1 = 5 shows 11, A1 = 10 shows 21", "the same relation, computed at build time"],
              ["$A$1", "Excel's absolute reference syntax, from the same scene"]],
        note="Source: Microsoft Support, Overview of formulas in Excel.",
    ),
)


def _q(v):
    return ("%.4f" % v).rstrip("0").rstrip(".")

def _gd(x0, lr, n):
    """The update rule itself, run at build time: w <- w - lr * f'(w), f = x^2/4."""
    out, x = [], x0
    for _ in range(n):
        g = x / 2.0
        out.append((x, g, x - lr * g))
        x = x - lr * g
    return out

_GD = _gd(3.0, 0.5, 3)

SPECS["gradient-descent"] = dict(
    objectives=[
        ("The slope gives the direction",
         "At x = 3 the curve f(x) = x\u00b2/4 has slope 1.5, so the way down is the "
         "negative direction."),
        ("The learning rate gives the step",
         "w \u2190 w \u2212 lr \u00b7 f'(w). Too big and it bounces, too small and "
         "it crawls."),
        ("One gradient, one step",
         "With two weights the slope becomes a vector: one partial derivative per "
         "weight, applied together."),
    ],
    s1=dict(
        body=["At x = 3 the curve f(x) = x\u00b2/4 has slope 1.5. The way down is the "
              "negative direction, so the update moves the weight against the slope.",
              "The sign is the whole algorithm: w \u2190 w \u2212 lr \u00b7 f'(w). "
              "It follows the slope instead of jumping to the answer."],
        chips=["slope 1.5", "move against it", "w \u2190 w \u2212 lr\u00b7f'(w)"],
        chip_size=9, chip_w=1.62,
        note="Gradient descent follows the slope; it does not jump to the answer.",
        panel="one step down the curve",
        fig={"k": "steps", "args": {
            "steps": [("x = 3", "the slope there is 1.5"),
                      ("move against the slope", "w \u2190 w \u2212 lr \u00b7 1.5"),
                      ("a new x, a new slope", "smaller, so the next step is smaller")],
            "gate": 1,
            "note_text": "The sign is the whole algorithm."}},
    ),
    ex1=dict(
        title="Three steps, computed",
        intro=["The update rule run three times from x = 3 with a step size of 0.5. "
               "Every number below comes out of the rule, not from a sketch."],
        rows=[["step", "x before", "slope x/2", "x after"],
              ["1", _q(_GD[0][0]), _q(_GD[0][1]), _q(_GD[0][2])],
              ["2", _q(_GD[1][0]), _q(_GD[1][1]), _q(_GD[1][2])],
              ["3", _q(_GD[2][0]), _q(_GD[2][1]), _q(_GD[2][2])]],
        cols=_cols(1.1, 1.6, 1.5, 1.5),
        body_font=BODY,
        foot="Step size 0.5 is illustrative and labelled so; the slopes are x/2, "
             "computed at build time.",
        panel="the steps shrink",
        fig={"k": "bars", "args": {
            "rows": [("start", round(_GD[0][0], 4), "caution"),
                     ("after 1", round(_GD[0][2], 4), "ok"),
                     ("after 2", round(_GD[1][2], 4), "ok"),
                     ("after 3", round(_GD[2][2], 4), "ok")],
            "vmax": 3.0, "unit": "",
            "note_text": "Each step is smaller than the one before it."}},
    ),
    mistake=dict(
        title="A learning rate that bounces",
        body=["With a step size too large the update overshoots the minimum, lands on "
              "the other side and climbs. The loss goes up, then down, then up.",
              "With a step size too small the loss does fall, so slowly that the run "
              "looks broken. Print x every step and both become obvious."],
        chips=[("lr too big", "caution"), ("lr too small", "caution")],
        side=["It bounces.", "It crawls."],
        panel="what each step size does",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the loss goes up", "then down, then up"],
            "cause": "The step overshoots the minimum.",
            "check": "the check: print x every step",
            "note_text": "Too big and it bounces; too small and it crawls."}},
    ),
    s2=dict(
        body=["With two or more weights the slope becomes a vector: one partial "
              "derivative per weight. The step is applied to all of them at once, "
              "using the gradient measured before the step.",
              "Updating one weight and re-measuring inside the same step is a "
              "different algorithm, and the numbers will not match."],
        strip="one gradient, one step, then measure again",
        note="One gradient, one step, then measure again.",
        panel="the gradient as a vector",
        fig={"k": "steps", "args": {
            "steps": [("measure the gradient", "one partial per weight"),
                      ("step every weight", "using the gradient you measured"),
                      ("measure again", "a new gradient, a new step")],
            "gate": 1,
            "note_text": "All weights move on the same gradient."}},
    ),
    ex2=dict(
        title="What changes the algorithm",
        intro=["These three look like small implementation choices. Two of them "
               "change the algorithm, not just the code."],
        rows=[["what you do", "what it becomes"],
              ["step, then re-measure", "gradient descent"],
              ["update mid-step", "a different algorithm"],
              ["two gradients, dot 0", "independent, not a stop"]],
        cols=_cols(2.9, 2.5),
        body_font=BODY,
        foot="A zero dot product between two gradients means the directions are "
             "independent, not that learning has stopped.",
        panel="one gradient, one step",
        fig={"k": "signals", "args": {
            "rows": [("the gradient", "measured", "before the step", "ok"),
                     ("the update", "together", "one step", "ink")],
            "note_text": "One gradient, one step, then measure again."}},
    ),
    q=dict(
        text="f(x) = x\u00b2/4, start at x = 3 with a step size of 0.5. Write the first "
             "two updates, and say why the second step is smaller than the first.",
        hint="Take the slope, move against it, then take the slope again at the new "
             "x.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["slope at x = 3", ""],
                   ["the first update", ""],
                   ["x after one step", ""],
                   ["slope there", ""],
                   ["why the step shrank", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="x = 3 and the slope 1.5 come from the lesson's own scene.",
    ),
    ans=dict(
        bignum="1.5",
        panel="the steps after each update",
        headline="The slope at x = 3 is 1.5, so the step goes against it.",
        body=["With a step size of 0.5 the first update moves 3 to 2.25. The slope "
              "there is 1.125, so the next step is smaller, and the one after smaller "
              "still.",
              "Near the minimum the slope shrinks and the steps shrink with it, so no "
              "separate stopping rule is needed."],
        fig={"k": "bars", "args": {
            "rows": [("start", round(_GD[0][0], 4), "caution"),
                     ("after 1", round(_GD[0][2], 4), "ok"),
                     ("after 2", round(_GD[1][2], 4), "ok"),
                     ("after 3", round(_GD[2][2], 4), "ok")],
            "vmax": 3.0, "unit": "",
            "note_text": "Each step is smaller than the one before it."}},
    ),
    summary=[
        ("Follow the slope.",
         "At x = 3 the slope is 1.5 and the update moves against it: w \u2190 w "
         "\u2212 lr \u00b7 f'(w)."),
        ("The step size decides the run.",
         "Too big and it bounces over the minimum; too small and it crawls. Print x "
         "every step and both are visible."),
        ("One gradient, one step.",
         "With two weights the slope is a vector of partials, applied to every "
         "weight together, then measured again."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["slope 1.5 at x = 3", "the caption of the lesson's first scene"],
              ["step size 0.5", "illustrative, labelled on the slide"],
              ["x = 2.25, 1.6875, 1.2656", "the update rule, run at build time"]],
        note="Source: Goodfellow, Bengio & Courville, Deep Learning, \u00a74.3.",
    ),
)


import math as _m

def _zrow(xb, mu=100.0, sigma=15.0, n=25):
    se = sigma / _m.sqrt(n)
    z = (xb - mu) / se
    p = _m.erfc(abs(z) / _m.sqrt(2))
    return se, z, p

def _mean(v):
    return sum(v) / len(v)

def _med(v):
    w = sorted(v)
    return w[len(w) // 2] if len(w) % 2 else (w[len(w) // 2 - 1] + w[len(w) // 2]) / 2

def _sd(v):
    m = _mean(v)
    return _m.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1))

_BASE = [2, 3, 3, 5, 7]
_UP = [2, 3, 3, 5, 10]
_UP2 = [2, 3, 3, 5, 20]




SPECS["databases"] = dict(
    objectives=[
        ("Keys make the link real",
         "STUDENTS.class_id points at CLASSES.class_id, and the database enforces "
         "that. A drawn line does not."),
        ("Read a query as a pipeline",
         "FROM and JOIN, then WHERE keeps rows, GROUP BY collapses them, ORDER BY "
         "sorts the result."),
        ("Normalisation is dependencies",
         "1NF atomic cells, 2NF no dependence on part of a key, 3NF no dependence "
         "between non-key columns."),
    ],
    s1=dict(
        body=["A primary key uniquely identifies a row. A foreign key stores another "
              "table's primary key value, and that is what makes the link between two "
              "boxes real.",
              "Drawing a line between the boxes is documentation. The foreign key is "
              "the constraint the database enforces, so a row cannot point at nothing."],
        chips=["primary key", "foreign key", "enforced"],
        chip_size=9, chip_w=1.62,
        note="If the key is missing, the diagram is a wish.",
        panel="what makes a link real",
        fig={"k": "steps", "args": {
            "steps": [("a primary key", "uniquely identifies a row"),
                      ("a foreign key", "stores another table's key"),
                      ("the key enforces it", "a drawn line does not")],
            "note_text": "The constraint, not the line, is the link."}},
    ),
    ex1=dict(
        title="Three keys in one small schema",
        intro=["Two tables and a junction. Every arrow below is a key you can name in "
               "the schema, not a line on a drawing."],
        rows=[["from", "to", "what it is"],
              ["STUDENTS.class_id", "CLASSES", "foreign key"],
              ["ENROLLMENTS", "STUDENTS", "foreign key"],
              ["ENROLLMENTS", "both tables", "composite key"]],
        cols=_cols(2.2, 2.0, 1.5),
        body_font=BODY,
        foot="ENROLLMENTS has a composite primary key of (student_id, class_id, term): "
             "no single column is unique on its own.",
        panel="documented or enforced",
        fig={"k": "steps", "args": {
            "steps": [("a drawn line", "documents the link"),
                      ("a foreign key", "enforces it")],
            "note_text": "Only one of them can refuse a row."}},
    ),
    mistake=dict(
        title="Splitting a table is not normalising",
        body=["One teacher name stored on every student row is a transitive "
              "dependency: the name depends on the teacher, not on the student.",
              "1NF is one atomic value per cell. 2NF is no non-key column depending on "
              "part of a composite key. 3NF is no non-key column depending on another "
              "non-key column. If you cannot name the dependency, it is not normalised."],
        chips=[("split in two", "caution"), ("dependency named", "ok")],
        side=["A shape.", "A reason."],
        panel="what each one proves",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a table split", "into two tables"],
            "cause": "The dependency was never named.",
            "check": "the check: name what each column depends on",
            "note_text": "Normalisation is about dependencies, not shapes."}},
    ),
    s2=dict(
        body=["ENROLLMENTS is not decoration: it is the only place the relationship "
              "can be stored. Its primary key is (student_id, class_id, term), and no "
              "single column is unique on its own.",
              "Both of its columns are also foreign keys, which is how one many-to-many "
              "relationship becomes two one-to-many relationships."],
        strip="(student_id, class_id, term)",
        note="The composite key is what stops the same student taking the same class twice in one term.",
        panel="how one becomes two",
        fig={"k": "steps", "args": {
            "steps": [("many-to-many", "students and classes"),
                      ("a junction table", "ENROLLMENTS"),
                      ("two foreign keys", "two one-to-many links")],
            "note_text": "The relationship is stored in the junction row, nowhere else."}},
    ),
    ex2=dict(
        title="One query, five readings",
        intro=["Read the query as a pipeline: each clause takes the rows the one before "
               "left. SQL's order is FROM/JOIN, WHERE, GROUP BY, ORDER BY."],
        rows=[["the clause", "what it does to the rows"],
              ["FROM / JOIN", "brings the rows and their columns"],
              ["WHERE", "keeps rows that match"],
              ["GROUP BY", "collapses to one row per group"],
              ["ORDER BY", "sorts the result"]],
        cols=_cols(1.8, 3.9),
        body_font=BODY,
        foot="The result table comes from running the clauses, so the row count you see "
             "is the real count, not a guess.",
        panel="one clause at a time",
        fig={"k": "signals", "args": {
            "rows": [("WHERE", "rows", "kept", "ink"),
                     ("JOIN", "columns", "added", "ok")],
            "note_text": "One changes the rows, the other the columns."}},
    ),
    q=dict(
        text="STUDENTS has class_id pointing at CLASSES.class_id. Write the foreign key, "
             "then say what the database refuses when you insert a student with "
             "class_id = 99 and no class 99 exists.",
        hint="Name both sides of the key first, then think about what the constraint "
             "checks on insert.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the primary key of CLASSES", ""],
                   ["the foreign key", ""],
                   ["what it enforces", ""],
                   ["what the insert fails with", ""],
                   ["what a drawn line enforces", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="STUDENTS.class_id and CLASSES.class_id come from the lesson's own scene.",
    ),
    ans=dict(
        bignum="FK",
        panel="a value with no matching row",
        headline="STUDENTS.class_id is a foreign key to CLASSES.class_id.",
        body=["The database checks every value of class_id against the primary key of "
              "CLASSES, so a student with class_id = 99 and no class 99 is rejected "
              "instead of stored.",
              "A line between two boxes documents the link. Only the key enforces it, "
              "which is why a diagram on its own is a wish."],
        fig={"k": "steps", "args": {
            "steps": [("the insert", "class_id = 99"), ("the check", "no class 99"),
                      ("the result", "rejected")],
            "note_text": "The database, not the drawing, refuses the row."}},
    ),
    summary=[
        ("Keys, not lines.",
         "A primary key identifies a row and a foreign key stores another table's key, "
         "so the database can enforce the link."),
        ("A query is a pipeline.",
         "FROM and JOIN, then WHERE keeps rows, GROUP BY collapses them, ORDER BY "
         "sorts: each clause takes a row set and returns one."),
        ("Normalisation is dependencies.",
         "1NF atomic cells, 2NF nothing depending on part of a key, 3NF nothing "
         "depending on another non-key column."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["no numeric results", "the lesson is about keys, clauses and dependencies"],
              ["(student_id, class_id, term)", "the composite key named in the second scene"],
              ["1NF / 2NF / 3NF", "the definitions in the fourth scene"]],
        note="The lesson cites the relational model, SQL clause order and the three "
             "normal forms.",
    ),
)


SPECS["databases"] = dict(
    objectives=[
        ("Make a relationship real",
         "A line between two boxes is documentation. A foreign key is the constraint the "
         "database enforces."),
        ("Read a junction table",
         "A composite primary key is what stores a many-to-many relationship, and both of "
         "its columns are foreign keys."),
        ("Follow the rows through a query",
         "FROM, WHERE, GROUP BY and ORDER BY each change the row set, and the count at "
         "each step is the real count."),
        ("Name the dependency",
         "Normalisation is about which column depends on which key, not about how many "
         "tables you drew."),
    ],
    s1=dict(
        body=["A primary key uniquely identifies a row. A foreign key stores another "
              "table's primary key value, and that stored value is what makes the link "
              "real.",
              "Drawing a line between two boxes is documentation. The foreign key is the "
              "constraint the database enforces: a value that is not in the other table is "
              "refused, not drawn."],
        strip="the foreign key is the constraint",
        note="If the key is missing, the diagram is a wish.",
        panel="three parts of one link",
        fig={"k": "steps", "args": {
            "steps": [["a primary key", "one row, one value"],
                      ["a foreign key", "stores that value"],
                      ["the constraint", "the database enforces it"]],
            "note_text": "The arrow documents the link; the key is the link."}},
    ),
    ex1=dict(
        title="Two tables, one enforced link",
        intro=["STUDENTS.class_id holds a value from CLASSES.class_id, so every student "
               "row points at a real class."],
        rows=[["the student row", "class_id", "the check"],
              ["S1 Rana", "C1", "C1 exists: kept"],
              ["S2 Omar", "C2", "C2 exists: kept"],
              ["S3 Hala", "C9", "no C9: refused"]],
        cols=_cols(1.9, 1.1, 2.2),
        foot="The third row never lands. C9 is not a value in CLASSES, so the foreign key "
             "refuses it while the INSERT runs, not on a diagram drawn later.",
        note="Illustrative rows for the lesson's STUDENTS and CLASSES tables.",
        panel="what the key accepts",
        fig={"k": "signals", "args": {
            "rows": [["kept", "2 rows", "class exists?", "ok"],
                     ["refused", "1 row", "class missing?", "caution"]],
            "note_text": "Two rows point at real classes; the third points at nothing."}},
    ),
    s2=dict(
        body=["ENROLLMENTS has a composite primary key: student_id, class_id and term "
              "together. No single column is unique on its own, because one student takes "
              "many classes and one class holds many students.",
              "Both of those columns are also foreign keys. That is how a many-to-many "
              "relationship becomes two one-to-many relationships, with the junction table "
              "as the only place the pair can be stored."],
        strip="a junction table is not decoration",
        note="Three columns in the key, and two of them are foreign keys.",
        panel="one key, three columns",
        fig={"k": "steps", "args": {
            "steps": [["student_id", "foreign key to STUDENTS"],
                      ["class_id", "foreign key to CLASSES"],
                      ["term", "the third key column"]],
            "note_text": "The three columns together are unique; each one alone is not."}},
    ),
    ex2=dict(
        title="No single column is unique",
        intro=["Three enrollment rows in one term."],
        rows=[["the column", "the values", "unique alone?"],
              ["student_id", "S1, S1, S2", "no, S1 twice"],
              ["class_id", "C1, C2, C1", "no, C1 twice"],
              ["all three together", "3 rows", "yes, unique"]],
        cols=_cols(2.1, 1.4, 1.6),
        foot="S1 appears twice and C1 appears twice, so neither column can be the key. The "
             "three columns together are unique in all three rows, which is why they are "
             "the key.",
        note="Illustrative rows for the lesson's ENROLLMENTS table.",
        panel="rows against the key",
        fig={"k": "bars", "args": {
            "rows": [["rows", 3, "ink"], ["distinct student_id", 2, "caution"],
                     ["distinct class_id", 2, "caution"]],
            "vmax": 3, "unit": "",
            "note_text": "Three rows, two students and two classes: only the full key is "
                         "unique."}},
    ),
    s3=dict(
        body=["WHERE keeps rows, JOIN adds columns from another table, GROUP BY collapses "
              "rows into one per group, and ORDER BY sorts what is left. Each clause hands "
              "a row set to the next one.",
              "The visual walks the clauses in reading order. SQL's logical order is "
              "different: FROM and JOIN first, then WHERE, then GROUP BY, then ORDER BY. "
              "The row count at each step is the real count, not an illustration."],
        strip="read a query as a pipeline of row sets",
        note="Every clause takes a row set and returns a smaller or wider one.",
        panel="the clauses, in order",
        fig={"k": "steps", "args": {
            "steps": [["FROM and JOIN", "the rows and their columns"],
                      ["WHERE", "keeps some rows"],
                      ["GROUP BY", "one row per group"],
                      ["ORDER BY", "sorts the result"]]}},
    ),
    ex3=dict(
        title="Count the rows at every step",
        intro=["Two classes, five enrolled students, and a pass mark of 50."],
        rows=[["the step", "rows", "what changed"],
              ["FROM and JOIN", "5", "five rows in"],
              ["WHERE score >= 50", "4", "one dropped"],
              ["GROUP BY class", "2", "one per class"],
              ["ORDER BY the average", "2", "sorted only"]],
        cols=_cols(2.2, 0.8, 2.3),
        foot="Five rows go in and four come out of WHERE, because one student scored "
             "below 50. GROUP BY collapses those four into two rows, and ORDER BY only "
             "sorts them: the count never changes after a sort.",
        note="Illustrative counts for the lesson's two-table query.",
        panel="the row count, step by step",
        fig={"k": "bars", "args": {
            "rows": [["after the join", 5, "ink"], ["after WHERE", 4, "ok"],
                     ["after GROUP BY", 2, "caution"], ["after ORDER BY", 2, "caution"]],
            "vmax": 5, "unit": "",
            "note_text": "5, 4, 2, 2: WHERE drops a row and GROUP BY collapses the rest."}},
    ),
    s4=dict(
        body=["1NF: every cell holds one atomic value. 2NF: no non-key column depends on "
              "only part of a composite key. 3NF: no non-key column depends on another "
              "non-key column.",
              "Splitting a table is not proof of normalisation. The test is which "
              "dependency each column depends on, and if you cannot name the dependency you "
              "have not normalised it."],
        strip="the test is the dependency, not the table count",
        note="Three normal forms, each one removing a different dependency.",
        panel="one dependency at a time",
        fig={"k": "steps", "args": {
            "steps": [["1NF", "one value per cell"],
                      ["2NF", "no partial dependency"],
                      ["3NF", "no transitive dependency"]],
            "note_text": "Each form removes a dependency you can name."}},
    ),
    ex4=dict(
        title="One teacher name, four copies",
        intro=["Four students in two classes, all taught by one teacher."],
        rows=[["the table", "rows", "copies of the name"],
              ["before the split", "4", "4"],
              ["TEACHERS", "1", "1"],
              ["CLASSES", "2", "1 reference each"]],
        cols=_cols(1.9, 0.9, 2.0),
        foot="The teacher's name sat in every student row, so it depended on the class and "
             "not on the student: a transitive dependency. Moving it to TEACHERS leaves one "
             "copy and two references, and the name cannot disagree with itself any more.",
        note="Illustrative counts for the lesson's teacher example.",
        panel="copies of one name",
        fig={"k": "bars", "args": {
            "rows": [["before the split", 4, "caution"], ["after the split", 1, "ok"]],
            "vmax": 4, "unit": "",
            "note_text": "Four copies become one, with two rows pointing at it."}},
    ),
    mistake=dict(
        title="The arrow without the key",
        body=["A schema diagram with arrows but no foreign keys looks finished and enforces "
              "nothing. Nothing stops a student row from pointing at a class that does not "
              "exist.",
              "The arrow is documentation for a reader. The constraint is what the database "
              "runs, and it is the only part that refuses a bad row."],
        chips=[("the arrow", "caution"), ("the foreign key", "ok")],
        side=["Read by a person.", "Enforced on every write."],
        panel="what the drawing cannot do",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["arrows only", "no constraint", "orphan rows land"],
            "cause": "The link was drawn and never declared, so the database has no rule to "
                     "check.",
            "check": "Ask: which constraint refuses this row?",
            "note_text": "A link nobody enforces is a comment."}},
    ),
    q=dict(
        text="ENROLLMENTS already holds (S1, C1, T1), (S1, C2, T1) and (S2, C1, T1). "
             "Someone inserts (S2, C1, T1) again. What does the composite key do, and how "
             "many rows does the table hold afterwards?",
        hint="Compare all three columns, not just the first one.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["is that key already there?", ""],
                   ["what the key does", ""],
                   ["rows afterwards", ""]],
        work_cols=_cols(2.2, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="3",
        panel="the rows after the duplicate",
        headline="still 3 rows: (S2, C1, T1) is a key that already exists, so the insert is refused.",
        body=["The three columns together match the third row exactly, and the primary key "
              "forbids a second row with the same key. The database refuses the insert "
              "instead of storing a duplicate.",
              "A row that differed in any one column, such as term T2, would be a new key "
              "and would land. That is the difference between a key and a column you happen "
              "to have."],
        fig={"k": "bars", "args": {
            "rows": [["rows before", 3, "ink"], ["rows after", 3, "ok"]],
            "vmax": 3, "unit": "",
            "note_text": "The count does not move: the duplicate key is refused."}},
    ),
    summary=[
        ("The key is the relationship.",
         "A foreign key stores another table's primary key, and the database enforces it."),
        ("A junction table holds the pair.",
         "Three columns together are unique; each one alone is not."),
        ("Each clause changes the row set.",
         "Five rows become four at WHERE and two at GROUP BY, and ORDER BY only sorts."),
        ("Name the dependency.",
         "The teacher's name depended on the class, so it moved to its own table."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["STUDENTS, CLASSES, class_id", "the lesson's own two tables"],
              ["the composite key of three", "the lesson's ENROLLMENTS key"],
              ["5, 4, 2 and 2 rows", "illustrative counts for the lesson's query"],
              ["4 copies, then 1", "illustrative counts for the teacher example"]],
        note="Sources: PostgreSQL - Constraints; PostgreSQL - SELECT; Database "
             "normalisation (1NF, 2NF, 3NF).",
    ),
)

SPECS["mathematics"] = dict(
    objectives=[
        ("A vector is a length and a direction",
         "a = (2, 1) and b = (−1, 2) are perpendicular because a·b = 0. The dot "
         "product is the test."),
        ("The dot product gives the angle",
         "a + b is the diagonal, (a·b)/|b| is the projection, and cos θ = "
         "(a·b)/(|a||b|)."),
        ("The learning rate decides the ending",
         "On f(w) = (w − 3)² the error shrinks, bounces or explodes depending on the "
         "rate you pick."),
    ],
    s1=dict(
        body=["A vector carries a length and a direction. The dot product measures how "
              "much two of them point the same way: positive, zero or negative.",
              "A matrix is a transformation of the plane, and its determinant says how "
              "much area it scales. Zero determinant flattens the plane onto a line."],
        chips=["length", "direction", "dot product"],
        chip_size=9, chip_w=1.62,
        note="Zero dot product is the algebra of 'perpendicular'.",
        panel="the sign of a·b",
        fig={"k": "steps", "args": {
            "steps": [("a·b > 0", "they point the same way"),
                      ("a·b = 0", "perpendicular"),
                      ("a·b < 0", "they point opposite")],
            "note_text": "One number, three cases."}},
    ),
    ex1=dict(
        title="Two vectors, five numbers",
        intro=["a = (2, 1) and b = (−1, 2). Every value below is computed from those "
               "four components, so you can redo any of them by hand."],
        rows=[["what", "value", "why"],
              ["a · b", "0", "perpendicular"],
              ["|a| and |b|", "√5", "about 2.236"],
              ["cos θ", "0", "θ = 90°"],
              ["a + b", "(1, 3)", "the diagonal"],
              ["projection", "0", "a·b / |b|"]],
        cols=_cols(1.5, 1.5, 2.0),
        body_font=BODY,
        foot="Both vectors have the same length √5, so the angle depends only on "
             "a·b = 0.",
        panel="which number answers what",
        fig={"k": "steps", "args": {
            "steps": [("a·b", "the sign gives the angle's side"),
                      ("|a| and |b|", "the scale"),
                      ("cos θ", "the angle itself")],
            "note_text": "The dot product alone already says 90°."}},
    ),
    mistake=dict(
        title="A rate that overshoots is arithmetic",
        body=["Each step multiplies the error by (1 − 2·lr). At lr = 1.0 that factor is "
              "−1, so w goes −2, 8, −2 forever. Above 1.0 the factor is larger than 1 "
              "in size and the steps grow.",
              "For this quadratic the exact rule is 0 < lr < 1. Overshoot is not a bug "
              "in the code; it is the arithmetic of a rate that is too large."],
        chips=[("bounces", "caution"), ("diverges", "caution")],
        side=["At lr = 1.0.", "Above 1.0."],
        panel="what each rate does",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["w bouncing", "−2, 8, −2"],
            "cause": "lr = 1.0, so the error flips sign every step.",
            "check": "the check: compute 1 − 2·lr",
            "note_text": "Overshoot is arithmetic, not a bug in the code."}},
    ),
    s2=dict(
        body=["a + b is the diagonal of the parallelogram built on a and b. The "
              "projection of a on b has length (a·b)/|b|, which is exactly what the dot "
              "product measures.",
              "The angle comes from cos θ = (a·b)/(|a||b|). When either vector is zero "
              "the angle is undefined, and the panel says so instead of printing 0°."],
        strip="cos θ = (a·b) / (|a||b|)",
        note="Keep the formula next to the drawing; the drawing alone can hide a sign error.",
        panel="three things one formula gives",
        fig={"k": "steps", "args": {
            "steps": [("a + b", "the diagonal"),
                      ("(a·b) / |b|", "the projection"),
                      ("cos θ", "the angle")],
            "note_text": "A zero vector leaves the angle undefined."}},
    ),
    ex2=dict(
        title="The same curve, five rates",
        intro=["Start at w = −2 on f(w) = (w − 3)² and take 24 steps. Each step "
               "multiplies the error by (1 − 2·lr)."],
        rows=[["rate", "error ×", "w after 24 steps"],
              ["0.1", "0.8", "2.976"],
              ["0.4", "0.2", "3.000"],
              ["0.5", "0", "3.000"],
              ["1.0", "−1", "−2.000"],
              ["1.2", "−1.4", "−1.6×10⁴"]],
        cols=_cols(1.3, 1.6, 2.2),
        body_font=BODY,
        foot="w = 3 + e. The rates are illustrative; w is computed from the scene's own "
             "rule, starting from w = −2.",
        panel="arrive, bounce, or blow up",
        fig={"k": "signals", "args": {
            "rows": [("rate 0.5", "arrives", "one step", "ok"),
                     ("rate 1.0", "bounces", "forever", "caution")],
            "note_text": "Two rates, two different endings."}},
    ),
    q=dict(
        text="c = 2a + b, with a = (2, 1) and b = (−1, 2). Write c, its length, and the "
             "angle between c and a.",
        hint="Build c first, then take the dot product c·a. The lengths come from the "
             "components.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["c = 2a + b", ""],
                   ["|c|", ""],
                   ["c · a", ""],
                   ["cos θ", ""],
                   ["θ", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="a and b are the lesson's own vectors; c is built from them, so every value "
             "is exact.",
    ),
    ans=dict(
        bignum="5",
        panel="the length and the angle",
        headline="c = (3, 4) has length 5.",
        body=["c·a = 10 and |a| = √5, so cos θ = 10 / (5·√5) ≈ 0.894 and θ ≈ 26.6°.",
              "The dot product does the whole job: it gives the projection, the "
              "projection gives the angle, and its sign says which side you are on."],
        fig={"k": "steps", "args": {
            "steps": [("c = 2a + b", "(3, 4)"),
                      ("|c|", "5"),
                      ("cos θ", "≈ 0.894"),
                      ("θ", "≈ 26.6°")],
            "note_text": "Every value follows from the scene's a and b."}},
    ),
    summary=[
        ("The dot product is the test.",
         "Positive means the same way, zero means perpendicular, negative means opposite. "
         "It also gives the projection and the angle."),
        ("A step moves against the slope.",
         "The size of the move is the learning rate times the slope, and each step "
         "multiplies the error by (1 − 2·lr) on this curve."),
        ("The rate decides the ending.",
         "0 < lr < 1 arrives here, lr = 1.0 bounces forever, and above 1.0 the steps "
         "grow."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["a = (2, 1), b = (−1, 2)", "the first scene's own vectors"],
              ["f(w) = (w − 3)², w = −2", "the third scene's curve and starting point"],
              ["rates 0.1, 0.4, 0.5, 1.2", "illustrative; w computed from the scene's rule"],
              ["0 < lr < 1", "the lesson's own statement for this quadratic"]],
        note="The lesson cites the dot product, the projection and the update rule "
             "w ← w − lr · gradient.",
    ),
)


SPECS["mathematics"] = dict(
    objectives=[
        ("Read a vector as direction and length",
         "Two numbers give a direction and a length, and the dot product says how much "
         "two of them point the same way."),
        ("Get the angle from the dot product",
         "cos of the angle is the dot product over the two lengths, so a zero dot product "
         "is a right angle."),
        ("Take a step against the slope",
         "On f(w) = (w - 3)² the gradient is 2(w - 3), and one step moves w by the "
         "rate times that slope."),
        ("Judge the rate on enough steps",
         "0.5 lands in one step, 1.0 bounces forever, and above 1.0 the steps grow until "
         "the method diverges."),
    ],
    s1=dict(
        body=["A vector holds a direction and a length at the same time, and the grid is "
              "where both can be read. The dot product measures how much two vectors point "
              "the same way: positive, zero for perpendicular, or negative.",
              "A matrix is a transformation of the plane, and its determinant says how much "
              "area it scales. Both are statements about the same picture."],
        strip="zero dot product is the algebra of perpendicular",
        note="Direction, length and agreement, all in one pair of numbers.",
        panel="three things in one arrow",
        fig={"k": "steps", "args": {
            "steps": [["a direction", "where it points"],
                      ["a length", "how far it reaches"],
                      ["the dot product", "how much they agree"]],
            "note_text": "Positive, zero or negative: the sign is the agreement."}},
    ),
    ex1=dict(
        title="Two vectors at a right angle",
        intro=["a = (2, 1) and b = (-1, 2), drawn on one grid where each step is 1."],
        rows=[["the quantity", "the value", "the arithmetic"],
              ["a · b", "0", "2(-1) + 1(2)"],
              ["the length of a", "2.24", "the root of 5"],
              ["the length of b", "2.24", "the root of 5"],
              ["the angle", "90.00°", "cos 0: perpendicular"]],
        cols=_cols(1.9, 1.2, 2.1),
        foot="The dot product is exactly zero, so the arrows meet at a right angle. The "
             "dashed sides show that angle; they are not a third vector.",
        note="a and b are the lesson's own two vectors.",
        panel="a and b on one grid",
        fig={"k": "vectors", "args": {"va": (2, 1), "vb": (-1, 2)}},
    ),
    s2=dict(
        body=["a + b is the diagonal of the parallelogram built on a and b, so adding two "
              "arrows is one more arrow.",
              "The projection of a on b has length (a·b)/|b|, which is exactly what "
              "the dot product measures. The angle comes from cos θ = "
              "(a·b)/(|a||b|), and when either vector is zero the angle is undefined "
              "rather than 0°."],
        strip="keep the formula next to the drawing",
        note="The drawing alone can hide a sign error; the formula cannot.",
        panel="three results, one pair",
        fig={"k": "steps", "args": {
            "steps": [["a + b", "the diagonal of the two"],
                      ["the projection", "(a · b) over |b|"],
                      ["the angle", "the dot over both lengths"]],
            "note_text": "Each result is computed from the same two vectors."}},
    ),
    ex2=dict(
        title="Add them, then measure the angle",
        intro=["a = (2, 1) again, with b = (1, 3)."],
        rows=[["the quantity", "the value", "the arithmetic"],
              ["a + b", "(3, 4)", "2 + 1, then 1 + 3"],
              ["a · b", "5", "2(1) + 1(3)"],
              ["the two lengths", "7.07", "2.24 times 3.16"],
              ["cos of the angle", "0.7071", "5 over 7.07"],
              ["the angle", "45.00°", "the arc of 0.7071"]],
        cols=_cols(1.9, 1.2, 2.1),
        foot="The dot is 5 against a maximum of 7.07, so cos is 0.7071 and the angle is 45 "
             "degrees. The projection of a on b is 5 / 3.16 = 1.58.",
        note="b is illustrative here; a is the lesson's own vector.",
        panel="the dot against the maximum",
        fig={"k": "bars", "args": {
            "rows": [["the dot product", 5.00, "ink"],
                     ["|a| times |b|", 7.07, "caution"],
                     ["the projection", 1.58, "ok"]],
            "vmax": 7.07, "unit": "", "decimals": 2,
            "note_text": "5 of a possible 7.07 is cos 0.7071, which is 45 degrees."}},
    ),
    s3=dict(
        body=["On f(w) = (w - 3)² the gradient is 2(w - 3), and the update is "
              "w ← w - lr · gradient. Each step moves against the slope, and the "
              "size of the move is the rate times that slope.",
              "For this quadratic the exact rule is 0 < lr < 1, because the update "
              "multiplies the error by (1 - 2·lr). At lr = 1 that multiplier is -1, so "
              "the error never shrinks, it only flips sign."],
        strip="the size of the move is the rate times the slope",
        note="Overshoot is the arithmetic of a rate that is too large, not a bug.",
        panel="the rule, stated",
        fig={"k": "steps", "args": {
            "steps": [["the gradient", "2(w - 3)"],
                      ["the step", "lr times the gradient"],
                      ["the new w", "w minus the step"],
                      ["the error", "multiplied by 1 - 2 lr"]]}},
    ),
    ex3=dict(
        title="Four steps at a rate of 0.10",
        intro=["Start at w = -2.00. The gradient there is 2(-5.00) = -10.00, so the first "
               "step is -2.00 - 0.10(-10.00) = -1.00."],
        rows=[["the step", "w", "the distance to 3"],
              ["start", "-2.00", "5.00"],
              ["after one", "-1.00", "4.00"],
              ["after two", "-0.20", "3.20"],
              ["after three", "0.44", "2.56"]],
        cols=_cols(1.9, 1.1, 2.0),
        foot="Each step repeats the same arithmetic, and the distance to 3 is multiplied "
             "by 0.8 every time: 5.00, then 4.00, 3.20 and 2.56. The rate is small, so it "
             "arrives slowly.",
        note="Computed here from the lesson's own update rule.",
        panel="the distance to 3, step by step",
        fig={"k": "bars", "args": {
            "rows": [["start", 5.00, "ink"], ["after one", 4.00, "ok"],
                     ["after two", 3.20, "ok"], ["after three", 2.56, "ok"]],
            "vmax": 5.0, "unit": "", "decimals": 2,
            "note_text": "5.00, 4.00, 3.20, 2.56: a factor of 0.8 on every step."}},
    ),
    s4=dict(
        body=["After 24 steps the five rates have separated completely, and the numbers "
              "are the real output of the same update rule rather than a hand-written "
              "table.",
              "A rate can look fine for a few steps and still end in divergence, because "
              "the error is multiplied by (1 - 2·lr) on every step: at 1.2 that "
              "multiplier is -1.4, so each step makes the error larger."],
        strip="judge after enough steps, not after two",
        note="The rate is tuned against the numbers, not against the first two steps.",
        panel="what each rate does",
        fig={"k": "steps", "args": {
            "steps": [["below 0.5", "arrives, slowly"],
                      ["0.5", "arrives in one step"],
                      ["1.0", "bounces forever"],
                      ["above 1.0", "the error grows"]]}},
    ),
    ex4=dict(
        title="Five rates, twenty-four steps",
        intro=["The same start, w = -2.00, and the same curve, with 24 steps for each "
               "rate."],
        rows=[["the rate", "w after 24", "what happened"],
              ["0.1", "2.98", "still arriving"],
              ["0.3", "3.00", "arrived"],
              ["0.5", "3.00", "arrived in one step"],
              ["1.0", "-2.00", "bouncing forever"],
              ["1.2", "-16068", "diverged"]],
        cols=_cols(1.3, 1.4, 2.4),
        foot="Below 1 the rates close in on 3. At 1.0 the error only flips sign, so w "
             "alternates between -2.00 and 8.00. At 1.2 it is multiplied by -1.4 each step.",
        note="Computed here from the update rule.",
        panel="three of the five, after 24",
        fig={"k": "signals", "args": {
            "rows": [["rate 0.1", "2.98", "arriving?", "ok"],
                     ["rate 0.5", "3.00", "arrived?", "ok"],
                     ["rate 1.2", "-16068", "diverged?", "caution"]],
            "note_text": "Two rates end at the answer; the third is 16068 away from it."}},
    ),
    mistake=dict(
        title="A rate that looks fine for two steps",
        body=["Watch only the first two steps and lr = 1.2 looks reasonable: w moves from "
              "-2.00 toward 3.00 and then past it. The damage shows up later, when each "
              "step makes the error 1.4 times larger.",
              "The rule for this curve is 0 < lr < 1, and it comes from the multiplier "
              "(1 - 2·lr), not from how the first two steps feel."],
        chips=[("two steps", "caution"), ("twenty-four steps", "ok")],
        side=["Looks fine.", "Shows the divergence."],
        panel="why two steps are not enough",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["two good steps", "then it grows", "w runs outward"],
            "cause": "Judged on the first two steps, not the run.",
            "check": "Run enough steps and check 0 < lr < 1.",
            "note_text": "A rate of 1.2 multiplies the error by -1.4 each step."}},
    ),
    q=dict(
        text="Start at w = -2.00 on f(w) = (w - 3)² with a rate of 0.5. What is w "
             "after one step, and after two?",
        hint="The gradient is 2(w - 3), and the step is the rate times it.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["the gradient at -2.00", ""],
                   ["the step", ""],
                   ["w after one step", ""],
                   ["the gradient there", ""],
                   ["w after two steps", ""]],
        work_cols=_cols(2.2, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="3.00",
        panel="after one step at 0.5",
        headline="one step lands on the minimum: a rate of 0.5 multiplies the error by zero.",
        body=["The gradient at -2.00 is -10.00, and the step is 0.5 times that, which is "
              "-5.00, so w becomes 3.00. The error is now zero.",
              "The second step has nothing to do: the gradient at 3.00 is 0, so w stays at "
              "3.00. That is the boundary case of the rule 0 < lr < 1, where the multiplier "
              "(1 - 2·lr) is exactly zero."],
        fig={"k": "signals", "args": {
            "rows": [["one step", "3.00", "the minimum?", "ok"],
                     ["two steps", "3.00", "still there?", "ok"]],
            "note_text": "The first step lands on 3.00 and the second has nothing to do."}},
    ),
    summary=[
        ("A vector is direction and length.",
         "The dot product says how much two of them agree, and zero means perpendicular."),
        ("The angle comes from the dot product.",
         "cos is 5 over 7.07, which is 0.7071, and that is 45 degrees."),
        ("A step moves against the slope.",
         "At a rate of 0.1 the distance to 3 goes 5.00, 4.00, 3.20, 2.56."),
        ("The rate decides the ending.",
         "0.5 lands in one step, 1.0 bounces forever, and 1.2 ends 16068 away."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["a = (2, 1), b = (-1, 2)", "the lesson's own two vectors"],
              ["b = (1, 3) and 45°", "a second vector on the lesson's a"],
              ["(w - 3)² and lr 0.1", "the lesson's own curve and rate"],
              ["2.98 to -16068, 24 steps", "computed from the update rule"]],
        note="Sources: Dot product and determinants; Gradient descent (update rule and the "
             "0 < lr < 1 condition for this quadratic).",
    ),
)

SPECS["industrial-ai"] = dict(
    objectives=[
        ("A reading is not a decision",
         "An alert needs a threshold, a time window and a rule for what happens next. "
         "One odd reading is noise."),
        ("The label sets the ceiling",
         "A model cannot be more accurate than its labels. A loose box teaches the "
         "background, not the shape."),
        ("Symptom, then cause",
         "Latency up 3× is a measurement. The cause is whichever metric explains it, "
         "and you have to prove it."),
    ],
    s1=dict(
        body=["A sensor reports a number. An alert needs three things on top of it: a "
              "threshold, a time window, and a rule for what happens next.",
              "One odd reading is noise until it repeats. Predictive maintenance works "
              "on the trend, not on a single sample."],
        chips=["threshold", "time window", "the rule"],
        chip_size=9, chip_w=1.62,
        note="Write the threshold down. An alert nobody can explain is worse than no alert.",
        panel="from a number to an alert",
        fig={"k": "steps", "args": {
            "steps": [("a sensor", "reports a number"),
                      ("a threshold", "turns it into a signal"),
                      ("a time window", "turns the signal into a trend")],
            "note_text": "One odd reading is noise until it repeats."}},
    ),
    ex1=dict(
        title="Four stages, three things to write down",
        intro=["The same reading can be noise or an incident. What separates them is "
               "what you wrote down before the reading arrived."],
        rows=[["stage", "what it is", "what it needs"],
              ["a reading", "one number from one sensor", "nothing yet"],
              ["an alert", "a reading past a threshold", "a threshold you wrote"],
              ["a trend", "several readings over time", "a time window"],
              ["a decision", "what happens next", "a rule, and a person"]],
        cols=_cols(1.5, 2.3, 1.9),
        body_font=BODY,
        foot="The lesson gives no thresholds of its own, so this deck prints none: a "
             "threshold is a number you choose and record.",
        panel="what each stage adds",
        fig={"k": "signals", "args": {
            "rows": [("one reading", "noise", "no alert", "caution"),
                     ("a repeat", "trend", "a decision", "ok")],
            "note_text": "The repeat, not the sample, is the signal."}},
    ),
    mistake=dict(
        title="The loudest metric is not the cause",
        body=["CPU, memory, latency and error rate are measured together. Latency alone "
              "cannot tell you why it rose: it is the symptom, and the other metrics are "
              "the evidence.",
              "Memory that grows while CPU stays moderate points at a leak. CPU pinned "
              "high points at load. The model here is a teaching model, and its formulas "
              "are printed in the panel."],
        chips=[("a leak", "caution"), ("load", "caution")],
        side=["Memory grows.", "CPU pinned."],
        panel="two shapes, two causes",
        fig={"k": "signals", "args": {
            "rows": [("memory grows", "leak", "CPU moderate", "caution"),
                     ("CPU pinned", "load", "memory flat", "ink")],
            "note_text": "Latency alone cannot tell you why it rose."}},
    ),
    s2=dict(
        body=["Model accuracy cannot exceed the quality of its labels. A systematically "
              "loose box makes the model learn the wrong region: it teaches the "
              "background, not the shape.",
              "Review by measuring agreement between annotators. If two people disagree "
              "on the same box, the instruction is unclear, not the people."],
        strip="accuracy \u2264 label quality",
        note="Fix the annotation guide before you collect more data.",
        panel="tight box, loose box",
        fig={"k": "steps", "args": {
            "steps": [("a tight box", "teaches the shape"),
                      ("a loose box", "teaches the background"),
                      ("agreement", "measures the label")],
            "note_text": "The label sets the ceiling, not the model."}},
    ),
    ex2=dict(
        title="Symptom, then the metric that explains it",
        intro=["Read the symptom first, then the metric that moved with it. The cause "
               "is the one that explains the symptom, not the loudest one."],
        rows=[["what you measured", "what it is", "what proves the cause"],
              ["latency up 3×", "the symptom", "whichever metric moved with it"],
              ["memory growing", "a leak", "CPU stays moderate"],
              ["CPU pinned high", "load", "memory stays flat"],
              ["input drift", "an AI metric", "the inputs changed shape"]],
        cols=_cols(1.7, 1.5, 2.5),
        body_font=BODY,
        foot="An AI system adds two metrics to the usual ones: input drift and prediction "
             "quality.",
        panel="what the metrics say",
        fig={"k": "steps", "args": {
            "steps": [("the symptom", "latency up 3×"),
                      ("the evidence", "memory and CPU together"),
                      ("the cause", "the one that explains it")],
            "note_text": "Alert on the cause where you can."}},
    ),
    q=dict(
        text="A dashboard shows latency up 3×. Name the two candidate causes from this "
             "lesson, and the metric you would read to tell them apart.",
        hint="The lesson gives two shapes: one where memory grows, one where CPU is "
             "pinned.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the symptom", ""],
                   ["cause 1", ""],
                   ["cause 2", ""],
                   ["the metric that separates them", ""],
                   ["what you would record", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="The 3× and the two shapes come from the lesson's own scenes.",
    ),
    ans=dict(
        bignum="3×",
        panel="a leak or a load",
        headline="Latency up 3× is the symptom, not the cause.",
        body=["Two shapes fit it: memory growing while CPU stays moderate, which points "
              "at a leak, and CPU pinned high with memory flat, which points at load.",
              "Read memory and CPU together to choose between them, then record what you "
              "changed. A cause is a claim you have to prove, not a number you read off "
              "one line."],
        fig={"k": "signals", "args": {
            "rows": [("memory grows", "leak", "CPU moderate", "caution"),
                     ("CPU pinned", "load", "memory flat", "ink")],
            "note_text": "Two shapes, one symptom."}},
    ),
    summary=[
        ("An alert is written down.",
         "A threshold, a time window and a rule for what happens next. One odd reading is "
         "noise until it repeats."),
        ("The label sets the ceiling.",
         "Accuracy cannot exceed label quality, and annotator agreement is how you measure "
         "the label before the model."),
        ("Symptom, then cause.",
         "Latency is a measurement. The cause is whichever metric explains it, and you "
         "prove it by reading the metrics together."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["latency up 3×", "the fourth scene's own example"],
              ["no thresholds", "the lesson gives none, so this deck prints none"],
              ["input drift, prediction quality", "the two extra metrics the lesson names"],
              ["the monitoring model", "a teaching model; its formulas are in the panel"]],
        note="The lesson cites condition monitoring, inter-annotator agreement and "
             "concept drift.",
    ),
)




SPECS["industrial-ai"] = dict(
    objectives=[
        ("Turn a reading into a decision",
         "A sensor reports a number. An alert needs a threshold, a window and a rule for "
         "what happens next."),
        ("See why the label sets the ceiling",
         "A model cannot be better than its labels, and agreement between annotators is "
         "how you measure them."),
        ("Separate the symptom from the cause",
         "Latency alone cannot say why it rose. CPU and memory together can."),
        ("Close the loop",
         "A metric with a threshold, an alert that reaches a person, and a review that "
         "records what changed."),
    ],
    s1=dict(
        body=["A sensor reports a number, and a number on its own decides nothing. An "
              "alert needs a threshold you wrote down, a time window, and a rule for what "
              "happens next.",
              "One odd reading is noise until it repeats. Predictive maintenance works on "
              "the trend, not on a single sample, which is why the window is part of the "
              "rule and not a detail added later."],
        strip="an alert nobody can explain is worse than no alert",
        note="A reading, a threshold and a window: the three parts of one alert.",
        panel="three parts of one alert",
        fig={"k": "steps", "args": {
            "steps": [["a reading", "one number from a sensor"],
                      ["a threshold", "the line you wrote down"],
                      ["a window", "how long it must hold"]],
            "note_text": "Write the threshold down before the alert fires."}},
    ),
    ex1=dict(
        title="Four readings against one line",
        intro=["Temperature on one line, with a threshold of 80 and a rule of two readings "
               "in the window."],
        rows=[["the reading", "value", "over 80?"],
              ["1", "74", "no"],
              ["2", "79", "no"],
              ["3", "83", "yes"],
              ["4", "81", "yes"]],
        cols=_cols(1.6, 1.1, 1.5),
        foot="Two of the four readings are above 80, so the rule fires. A single reading of "
             "83 on its own would be noise: the rule, not the number, is what made the "
             "decision.",
        note="Illustrative readings for the lesson's threshold.",
        panel="the readings against 80",
        fig={"k": "bars", "args": {
            "rows": [["reading 1", 74, "ok"], ["reading 2", 79, "ok"],
                     ["reading 3", 83, "caution"], ["reading 4", 81, "caution"]],
            "vmax": 90, "unit": "",
            "note_text": "Two bars cross 80, and the rule needs two."}},
    ),
    s2=dict(
        body=["A tight box teaches the shape of the object; a loose box teaches the "
              "background around it. Model accuracy cannot exceed the quality of its "
              "labels, and a systematically loose box teaches the wrong region.",
              "Review the labels by measuring agreement between annotators. If two people "
              "disagree on the same box, the instruction is unclear, and the fix is in the "
              "guide rather than in more data."],
        strip="fix the annotation guide before you collect more data",
        note="Agreement is the measurement; the guide is the thing you change.",
        panel="what a box teaches",
        fig={"k": "steps", "args": {
            "steps": [["a tight box", "teaches the shape"],
                      ["a loose box", "teaches the background"],
                      ["agreement", "tests the guide"]]}},
    ),
    ex2=dict(
        title="Twenty images, sixteen agree",
        intro=["Two annotators labelled the same twenty images."],
        rows=[["the count", "value", "what it means"],
              ["the images", "20", "the sample"],
              ["they agree", "16", "same box"],
              ["they disagree", "4", "other region"],
              ["agreement", "80%", "16 over 20"]],
        cols=_cols(1.8, 1.0, 2.0),
        foot="80% is under the 90% bar, and four disagreements on twenty images point at "
             "the guide, not at the annotators. More images would repeat the same four "
             "mistakes.",
        note="Illustrative sample for the lesson's agreement test.",
        panel="twenty images, split by agreement",
        fig={"k": "split", "args": {
            "parts": [["agree", 16, "ok"], ["disagree", 4, "caution"]],
            "total": 20, "label": "the twenty images",
            "note_text": "16 of 20 is 80% agreement."}},
    ),
    s3=dict(
        body=["CPU, memory, latency and the error rate are measured together. Latency alone "
              "cannot tell you why it rose, because every cause raises it.",
              "In this teaching model memory that grows while CPU stays moderate points at "
              "a leak, and CPU pinned high points at load. The formulas are printed under "
              "the panel: nothing hidden, and nothing presented as a real cluster."],
        strip="a symptom is a measurement, a cause is a claim",
        note="Two metrics together narrow the cause; one metric never does.",
        panel="what you change and what you read",
        fig={"k": "steps", "args": {
            "steps": [["the load", "what you changed"],
                      ["the metrics", "cpu, memory, latency"],
                      ["the cause", "the one that explains it"]]}},
    ),
    ex3=dict(
        title="Three runs, one formula each",
        intro=["The teaching model prints its own formulas: latency = 100 + cpu, and memory "
               "= 500 + 4 per minute while the leak runs."],
        rows=[["the run", "cpu", "memory", "latency"],
              ["quiet", "40%", "500 MB", "140 ms"],
              ["loaded", "90%", "505 MB", "190 ms"],
              ["leaking", "42%", "900 MB", "142 ms"]],
        cols=_cols(1.5, 0.9, 1.3, 1.3),
        foot="The leaking run has almost the same CPU as the quiet one and almost the same "
             "latency, but its memory grew by 400 MB. A leak shows in memory first; a load "
             "problem shows in CPU first.",
        note="Computed from the model's own formulas; the cluster is not real.",
        panel="latency in the three runs",
        fig={"k": "bars", "args": {
            "rows": [["quiet", 140, "ink"], ["loaded", 190, "caution"],
                     ["leaking", 142, "ok"]],
            "vmax": 190, "unit": " ms",
            "note_text": "190 ms against 140 and 142: latency alone cannot tell them "
                         "apart."}},
    ),
    s4=dict(
        body=["Latency up three times is the symptom. The cause is whichever metric "
              "explains it, and the review is where you write down what you changed.",
              "Monitoring needs three things to be useful: a metric with a threshold, an "
              "alert that reaches a person, and a review that closes the loop. An AI system "
              "adds two more: input drift and prediction quality."],
        strip="record what you changed",
        note="Alert on the cause where you can, and always close the loop.",
        panel="what useful monitoring needs",
        fig={"k": "steps", "args": {
            "steps": [["a metric", "with a threshold"],
                      ["an alert", "that reaches a person"],
                      ["a review", "that closes the loop"]]}},
    ),
    ex4=dict(
        title="Latency tripled: which metric explains it",
        intro=["The same service before and after the change."],
        rows=[["the metric", "before", "after", "the reading"],
              ["latency", "120 ms", "360 ms", "3 times"],
              ["cpu", "40%", "88%", "pinned"],
              ["memory", "500 MB", "520 MB", "flat"]],
        cols=_cols(1.4, 1.1, 1.1, 1.5),
        foot="Memory barely moved and CPU nearly doubled, so the cause is load and not a "
             "leak. A leak would have shown the opposite: memory climbing while CPU stayed "
             "moderate.",
        note="Illustrative numbers for the lesson's 3x symptom.",
        panel="the symptom, then the cause",
        fig={"k": "signals", "args": {
            "rows": [["latency", "3 times", "the symptom?", "caution"],
                     ["cpu", "88%", "the cause?", "ok"],
                     ["memory", "520 MB", "ruled out?", "ink"]],
            "note_text": "CPU moved and memory did not, so the cause is load."}},
    ),
    mistake=dict(
        title="A slow system is not a slow CPU",
        body=["Latency tripled and the first instinct is to blame the CPU. If the CPU is "
              "moderate while memory climbs, that instinct sends you to the wrong machine.",
              "A symptom is a measurement and a cause is a claim you have to prove, with the "
              "metric that moved and the change you made at the same time."],
        chips=[("the symptom", "caution"), ("the metric that moved", "ok")],
        side=["What you saw.", "What explains it."],
        panel="symptom and cause, kept apart",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["latency 3x", "cpu moderate", "memory climbing"],
            "cause": "The cause is the metric that moved and explains the symptom, not the "
                     "first one you suspected.",
            "check": "Which metric moved, and when did it start?",
            "note_text": "Memory climbing with CPU flat is a leak, not a load problem."}},
    ),
    q=dict(
        text="Four temperature readings in one window: 74, 79, 83 and 81, with a threshold "
             "of 80 and a rule of two readings above it. Does the alert fire, and how many "
             "readings are above the line?",
        hint="Compare each reading with 80, then compare the count with the rule.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["reading 1: 74", ""],
                   ["reading 2: 79", ""],
                   ["reading 3: 83", ""],
                   ["reading 4: 81", ""],
                   ["readings above 80", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="2",
        panel="readings above the line",
        headline="the alert fires: two of the four readings are above 80, which is the rule.",
        body=["83 and 81 are the two, and 74 and 79 are below. The rule needs two readings "
              "in the window, so the count and the rule agree.",
              "A rule of one reading would have fired on 83 alone, which is the single "
              "sample the lesson warns about: noise until it repeats."],
        fig={"k": "bars", "args": {
            "rows": [["readings above 80", 2, "caution"], ["the rule needs", 2, "ink"]],
            "vmax": 2, "unit": "",
            "note_text": "The count meets the rule exactly."}},
    ),
    summary=[
        ("A reading is not a decision.",
         "A threshold, a window and a rule turn a number into an alert."),
        ("The label sets the ceiling.",
         "16 of 20 boxes agree, which is 80%, and that points at the guide."),
        ("Symptom and cause are different.",
         "Latency 3 times is what you saw; CPU at 88% is why."),
        ("Close the loop.",
         "A metric, an alert that reaches a person, and a review that records the change."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["74, 79, 83, 81 and 80", "illustrative readings for the threshold"],
              ["20 images, 16 agree", "illustrative annotation sample"],
              ["100 + cpu, 500 + 4 a minute", "the teaching model in the lesson"],
              ["120 to 360 ms", "the lesson's own 3x latency symptom"]],
        note="Sources: Sensor-based condition monitoring; Inter-annotator agreement; AI "
             "system monitoring and concept drift.",
    ),
)

SPECS["excel-charts"] = dict(
    objectives=[
        ("Draw the relation you mean",
         "A line claims continuity between two numbers. Categories have no in-between "
         "values, so a line across them invents a trend."),
        ("The histogram shows the shape",
         "Bin width decides what you see: too wide hides the peak, too narrow shows noise "
         "as structure."),
        ("The axis is part of the claim",
         "Cutting the y-axis above zero makes small differences look enormous, so state "
         "the range when you do it."),
    ],
    s1=dict(
        body=["Choose the chart by the question, not by what looks impressive. A relation "
              "between two numbers is a curve or a line, because the order between the "
              "values is real.",
              "Categories have no in-between values, so a line drawn across unordered "
              "categories invents a trend the data does not contain."],
        chips=["a relation", "categories", "the question"],
        chip_size=9, chip_w=1.62,
        note="A line between unordered categories invents a trend the data does not contain.",
        panel="what the chart claims",
        fig={"k": "steps", "args": {
            "steps": [("two numbers", "a line or a curve"),
                      ("categories", "a bar"),
                      ("a range of values", "a histogram")],
            "note_text": "The chart type is a claim about the data."}},
    ),
    ex1=dict(
        title="Three questions, three charts",
        intro=["Read the question first. The chart type follows from what the question "
               "assumes about the values."],
        rows=[["the question", "the chart", "what it assumes"],
              ["how do two numbers relate", "a line or a curve", "the order is real"],
              ["which category is bigger", "a bar", "no in-between values"],
              ["what shape the values have", "a histogram", "a range cut into bins"]],
        cols=_cols(2.0, 1.7, 2.0),
        body_font=BODY,
        foot="A bar chart with gaps is not a histogram: the gaps say the categories are "
             "separate things.",
        panel="what each chart assumes",
        fig={"k": "signals", "args": {
            "rows": [("a line", "order", "no gaps", "ink"),
                     ("a bar", "categories", "separate", "ok")],
            "note_text": "The gaps are a claim, not a style."}},
    ),
    mistake=dict(
        title="A cut axis makes a small gap look huge",
        body=["Cutting the y-axis above zero makes small differences look enormous. It "
              "is not always wrong, but it is always a claim about the scale.",
              "When you do it, state the axis range on the chart. A reader who cannot see "
              "where the axis starts cannot judge the size of the difference."],
        chips=[("cut axis", "caution"), ("stated range", "ok")],
        side=["looks enormous.", "can be judged."],
        panel="what the reader sees",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["two bars", "far apart"],
            "cause": "The y-axis starts above zero.",
            "check": "the check: read the axis start",
            "note_text": "State the axis range when you cut it."}},
    ),
    s2=dict(
        body=["Bin width decides what you see. Too wide and the peak disappears into one "
              "broad hump; too narrow and noise looks like structure.",
              "A histogram of a symmetric curve is roughly bell-shaped, and a skewed one "
              "leans to its tail. Look at the distribution before you quote a mean."],
        strip="bin width = what you can see",
        note="Look at the distribution before you quote a mean.",
        panel="what the bin width hides",
        fig={"k": "signals", "args": {
            "rows": [("too wide", "a hump", "no peak", "caution"),
                     ("too narrow", "spikes", "no shape", "caution")],
            "note_text": "The bin width is a choice you have to defend."}},
    ),
    ex2=dict(
        title="The same values, three bin widths",
        intro=["Nothing about the values changes between these rows. Only the bin width "
               "changes, and the shape you can see changes with it."],
        rows=[["bin width", "what you see", "what you lose"],
              ["too wide", "one broad hump", "the peak"],
              ["about right", "the shape", "nothing you needed"],
              ["too narrow", "spikes", "the shape, read as noise"]],
        cols=_cols(1.5, 2.1, 2.1),
        body_font=BODY,
        foot="The lesson names the two failure modes and no numbers, so this slide prints "
             "no bin widths of its own.",
        panel="one choice, three pictures",
        fig={"k": "steps", "args": {
            "steps": [("the values", "unchanged"),
                      ("the bin width", "your choice"),
                      ("the shape", "what you can see")],
            "note_text": "Change the bins, not the data."}},
    ),
    q=dict(
        text="Two datasets have the same mean. You are asked which one is riskier. What "
             "chart do you draw, what does it show that the mean cannot, and what do you "
             "state on the chart?",
        hint="The mean is one summary. The lesson's answer is a chart of the shape, with "
             "the axis range stated.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the chart type", ""],
                   ["what it shows", ""],
                   ["what the mean hides", ""],
                   ["what you state on it", ""],
                   ["one question it answers", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="No numbers are needed to answer this one, and none are printed.",
    ),
    ans=dict(
        bignum="2",
        panel="one mean, two shapes",
        headline="Two datasets, one mean, two shapes.",
        body=["A histogram of the same values shows whether they sit together or spread "
              "into a tail, and two datasets with one mean can look completely different.",
              "Then state the axis range, so the reader can judge the size of any "
              "difference instead of trusting the bar height."],
        fig={"k": "signals", "args": {
            "rows": [("the mean", "one number", "hidden shape", "caution"),
                     ("the shape", "the spread", "checkable", "ok")],
            "note_text": "A summary you cannot audit is decoration."}},
    ),
    summary=[
        ("The chart type is a claim.",
         "A line says the order is real, a bar says the categories are separate, and a "
         "histogram says the values form a range."),
        ("The bin width is a choice.",
         "Too wide hides the peak, too narrow shows noise as structure, and the same "
         "values look different at each width."),
        ("State the axis.",
         "A cut y-axis makes small differences look enormous, and the reader needs the "
         "range to judge them."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["no numeric results", "the lesson makes qualitative claims about chart types"],
              ["no bin widths", "the lesson names the failure modes, not widths"],
              ["the axis rule", "the first scene's own statement"]],
        note="The lesson cites chart choice by question, bin width, and the y-axis range.",
    ),
)


SPECS["viz-advanced"] = dict(
    objectives=[
        ("The dashboard is stage five",
         "Source, validate, transform, warehouse, dashboard. The chart inherits every "
         "earlier decision."),
        ("A disagreement is usually a filter",
         "When a dashboard disagrees with the source, the cause is usually a filter, a "
         "time zone or a join."),
        ("Aggregates hide the shape",
         "One average can describe two completely different distributions, and a summary "
         "you cannot audit is decoration."),
    ],
    s1=dict(
        body=["Every number on a dashboard was filtered, joined and aggregated before it "
              "got there. The chart is the fifth stage, not the first.",
              "A dashboard that disagrees with the source is usually a filter, a time "
              "zone or a join, and not a chart bug. Row counts at each stage let you "
              "prove where the number came from."],
        chips=["source", "transform", "dashboard"],
        chip_size=9, chip_w=1.62,
        note="Trace the number back to the row before you defend the chart.",
        panel="five stages, one number",
        fig={"k": "steps", "args": {
            "steps": [("source", "which rows exist"),
                      ("validate", "which rows count"),
                      ("transform", "what a value means"),
                      ("warehouse", "what is joined"),
                      ("dashboard", "what is shown")]}},
    ),
    ex1=dict(
        title="Five stages, five ways to be wrong",
        intro=["Each stage decides something the chart can no longer check. That is why "
               "the row count at each stage is the evidence."],
        rows=[["stage", "what it decides", "what it can break"],
              ["source", "which rows exist", "a missing feed"],
              ["validate", "which rows count", "a dropped row"],
              ["transform", "what a value means", "a unit or a time zone"],
              ["warehouse", "what is joined", "a wrong key"],
              ["dashboard", "what is shown", "a filter"]],
        cols=_cols(1.4, 2.1, 2.2),
        body_font=BODY,
        foot="Row counts at each stage let you prove the number on the chart came from the "
             "rows you think.",
        panel="what each stage decides",
        fig={"k": "signals", "args": {
            "rows": [("row counts", "evidence", "per stage", "ok"),
                     ("the chart", "a summary", "no proof", "caution")],
            "note_text": "Count the rows before you defend the chart."}},
    ),
    mistake=dict(
        title="The chart is not the bug",
        body=["A number that disagrees with the source is a claim about the pipeline, not "
              "about the drawing. Look for the filter, the time zone or the join first.",
              "Row counts at each stage turn the argument into evidence: the count at the "
              "stage where the numbers diverge names the stage that changed."],
        chips=[("a filter", "caution"), ("row counts", "ok")],
        side=["the usual cause.", "the proof."],
        panel="where to look first",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a number that", "disagrees"],
            "cause": "A filter, a time zone or a join.",
            "check": "the check: row count per stage",
            "note_text": "Trace the number back to the row."}},
    ),
    s2=dict(
        body=["One average can describe two completely different distributions. The mean "
              "alone cannot be checked, because the shape it hides is the thing you would "
              "check it against.",
              "Show the distribution behind a headline number. When a dashboard number "
              "moves, the question is which stage changed: the source, the filter or the "
              "code."],
        strip="one average, two distributions",
        note="A single number is a summary; a summary you cannot audit is decoration.",
        panel="what the mean cannot show",
        fig={"k": "signals", "args": {
            "rows": [("the mean", "one number", "hidden shape", "caution"),
                     ("the spread", "the shape", "checkable", "ok")],
            "note_text": "Two datasets, one mean, two stories."}},
    ),
    ex2=dict(
        title="Ask what answers the question",
        intro=["Each question needs a different object. Choosing the summary before the "
               "question is how a dashboard becomes decoration."],
        rows=[["the question", "what answers it", "why that one"],
              ["what is the average", "the mean", "one summary of the set"],
              ["what shape is it", "a histogram", "the mean cannot show it"],
              ["did the number change", "row counts per stage", "it names the stage"],
              ["can I check the number", "the rows behind it", "a chart cannot prove it"]],
        cols=_cols(2.0, 1.8, 1.9),
        body_font=BODY,
        foot="The lesson gives no numbers here, so none are printed: every answer is a "
             "choice of object, not a value.",
        panel="question first, object second",
        fig={"k": "steps", "args": {
            "steps": [("the question", "what you want to know"),
                      ("the object", "mean, shape or rows"),
                      ("the check", "can it be audited")],
            "note_text": "Pick the object after the question."}},
    ),
    q=dict(
        text="A dashboard number drops by half overnight. Name the stages you would check, "
             "in order, and the evidence that proves which one changed.",
        hint="The lesson's five stages are the order. The evidence is the row count at "
             "each stage.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["stage to check first", ""],
                   ["stage to check second", ""],
                   ["the evidence", ""],
                   ["the usual cause", ""],
                   ["what you record", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="The five stages and the usual causes come from the lesson's own scenes.",
    ),
    ans=dict(
        bignum="5",
        panel="the stage behind the number",
        headline="The dashboard is stage five of five.",
        body=["Check the source and the filters first, then the join. The usual cause is a "
              "filter, a time zone or a join, not the chart.",
              "Prove it with the row count at each stage: the count at the stage where "
              "the numbers diverge names the stage that changed."],
        fig={"k": "steps", "args": {
            "steps": [("the number", "halved"),
                      ("the stages", "counted"),
                      ("the stage", "named")],
            "note_text": "The count at each stage is the evidence."}},
    ),
    summary=[
        ("The chart is the last stage.",
         "Source, validate, transform, warehouse, dashboard, and the chart inherits every "
         "earlier decision."),
        ("Disagreement is usually a filter.",
         "A filter, a time zone or a join, and the row count at each stage proves which "
         "one."),
        ("Aggregates hide the shape.",
         "One mean can describe two distributions, so show the shape behind the headline "
         "number."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["five stages", "the first scene's own list"],
              ["no metrics", "the lesson makes no numeric claims, so none are printed"],
              ["the usual causes", "the lesson's own statement about filters and joins"]],
        note="The lesson cites the dashboard pipeline and the audit of a summary number.",
    ),
)


SPECS["storytelling"] = dict(
    objectives=[
        ("Trace the claim to a stage",
         "Every stage keeps its counts, so a claim can be checked stage by stage. Name "
         "the baseline before the change."),
        ("Rejections are part of the story",
         "158 dropped rows change how the remaining 9,842 should be read, so the drop "
         "belongs on the slide."),
        ("One chart, one message",
         "A chart that needs three sentences is carrying three claims. The caveat "
         "belongs with the claim."),
    ],
    s1=dict(
        body=["State the comparison you are making: against last month, against another "
              "group, or against a target. Without a baseline a number means nothing.",
              "Rejections are part of the story. 158 dropped rows change how the "
              "remaining 9,842 should be read, so the drop goes on the slide next to the "
              "number it changes."],
        chips=["the baseline", "the counts", "the rejections"],
        chip_size=9, chip_w=1.62,
        note="Name the baseline before you name the change.",
        panel="a claim you can check",
        fig={"k": "steps", "args": {
            "steps": [("the claim", "what you want to say"),
                      ("the stage counts", "where the rows went"),
                      ("the baseline", "what it is compared to")],
            "note_text": "Each stage keeps its counts."}},
    ),
    ex1=dict(
        title="The counts behind one number",
        intro=["Each stage keeps its own count, so the number on the slide can be "
               "rebuilt from the stages instead of trusted."],
        rows=[["stage", "count", "what it means"],
              ["rows read", "10,000", "158 + 9,842"],
              ["rows dropped", "158", "rejected before the chart"],
              ["rows remaining", "9,842", "what the chart shows"]],
        cols=_cols(1.7, 1.4, 2.6),
        body_font=BODY,
        foot="10,000 is the sum of the two numbers the lesson gives: 158 dropped and "
             "9,842 kept.",
        panel="read it, then check it",
        fig={"k": "signals", "args": {
            "rows": [("dropped", "158", "not shown", "caution"),
                     ("kept", "9,842", "on the chart", "ok")],
            "note_text": "The drop changes how the rest is read."}},
    ),
    mistake=dict(
        title="A number with no baseline",
        body=["A number on its own cannot be wrong or right, because there is nothing to "
              "compare it to. The baseline is the sentence that makes it a claim.",
              "Against last month, against another group, or against a target: pick one, "
              "write it on the slide, and then the reader can disagree with something "
              "specific."],
        chips=[("a number", "caution"), ("a baseline", "ok")],
        side=["cannot be judged.", "makes it a claim."],
        panel="what each one gives the reader",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a number", "with no comparison"],
            "cause": "No baseline was named.",
            "check": "the check: against what?",
            "note_text": "Name the baseline before you name the change."}},
    ),
    s2=dict(
        body=["A chart that needs three sentences to explain is carrying three claims, "
              "not one. Show the calculation that produced the number, not only the "
              "number: readers who can check it trust it.",
              "State what the data cannot say. A correlation in a sample of 30 is not a "
              "law about the population, and the slide should say so in the same breath "
              "as the claim."],
        strip="claim, then evidence, then caveat",
        note="The caveat belongs in the same slide as the claim.",
        panel="what one slide carries",
        fig={"k": "steps", "args": {
            "steps": [("the claim", "one message"),
                      ("the calculation", "so it can be checked"),
                      ("the caveat", "what the data cannot say")],
            "note_text": "Three sentences means three claims."}},
    ),
    ex2=dict(
        title="Three things, one slide",
        intro=["Take any one of them away and the slide still looks finished, which is "
               "why it is easy to ship without it."],
        rows=[["what the slide carries", "why it is there", "what breaks without it"],
              ["the claim", "one message", "the reader supplies their own"],
              ["the calculation", "so it can be checked", "trust"],
              ["the caveat", "what the data cannot say", "an overclaim"]],
        cols=_cols(1.9, 1.9, 1.9),
        body_font=BODY,
        foot="The lesson's own rule: the caveat belongs in the same slide as the claim.",
        panel="three parts of one slide",
        fig={"k": "signals", "args": {
            "rows": [("a claim", "one", "checkable", "ok"),
                     ("three claims", "three", "one chart", "caution")],
            "note_text": "One chart, one message."}},
    ),
    q=dict(
        text="You kept 9,842 rows and dropped 158. A colleague says the drop is "
             "negligible. What do you put on the slide so they can check that claim "
             "instead of arguing with it?",
        hint="The lesson's answer is the stage counts plus the baseline the drop is "
             "compared against.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the two counts", ""],
                   ["what they add up to", ""],
                   ["the baseline", ""],
                   ["what the drop changes", ""],
                   ["the caveat", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="158 and 9,842 are the lesson's own numbers.",
    ),
    ans=dict(
        bignum="158",
        panel="the two counts, side by side",
        headline="158 of 10,000 rows were dropped.",
        body=["Put both counts on the slide: 158 dropped, 9,842 kept. The reader can add "
              "them and see that nothing vanished silently.",
              "Then name the baseline the drop is measured against, and say what the "
              "remaining rows cannot tell you. That is the whole story, and it fits on one "
              "slide."],
        fig={"k": "signals", "args": {
            "rows": [("dropped", "158", "named, not hidden", "caution"),
                     ("kept", "9,842", "the rows that stayed", "ok")],
            "note_text": "Both counts, on the same slide."}},
    ),
    summary=[
        ("Name the baseline.",
         "A number with nothing to compare it to cannot be judged, so the baseline goes on "
         "the slide with the number."),
        ("Rejections are part of the story.",
         "158 dropped rows change how the remaining 9,842 read, so the drop is on the "
         "slide."),
        ("One chart, one message.",
         "The claim, the calculation and the caveat belong together, because the caveat "
         "is what keeps the claim honest."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["158 dropped", "the first scene's own count"],
              ["9,842 kept", "the first scene's own count"],
              ["10,000 read", "158 + 9,842, added on this slide"],
              ["a sample of 30", "the second scene's example"]],
        note="The lesson cites the claim, the stage counts and the caveat as one slide.",
    ),
)


SPECS["scripting"] = dict(
    objectives=[
        ("Four steps, one direction",
         "Read, transform, write, report. An error in one link reaches the end of the "
         "chain."),
        ("Arguments, not edits",
         "Take the input and output paths as arguments, so the same code runs on a new "
         "file without being edited."),
        ("Report the counts",
         "Rows in, rows out, rows rejected. A run without counts is a run you cannot "
         "audit."),
    ],
    s1=dict(
        body=["A script that reads, transforms and writes is a chain: an error in one "
              "link reaches the end. Make it take the input path and the output path as "
              "arguments, so the same code runs on a new file without editing.",
              "A script that prints a report but writes nothing leaves no evidence that "
              "it ran. Rerunnable beats clever: the second run should give the same "
              "output as the first."],
        chips=["read", "transform", "write"],
        chip_size=9, chip_w=1.62,
        note="Rerunnable beats clever: the second run should give the same output.",
        panel="one direction only",
        fig={"k": "steps", "args": {
            "steps": [("read the input", "the path is an argument"),
                      ("do one job", "one transformation"),
                      ("write the output", "a file you can diff")],
            "note_text": "An error in one link reaches the end."}},
    ),
    ex1=dict(
        title="Four steps and what each leaves behind",
        intro=["Only two of these leave something a person can check later. That is the "
               "difference between a script you trust and a script you hope ran."],
        rows=[["step", "what it does", "what it leaves behind"],
              ["read", "opens the input path", "nothing"],
              ["transform", "applies one rule", "nothing"],
              ["write", "writes the output path", "a file you can diff"],
              ["report", "logs the counts", "a log you can read"]],
        cols=_cols(1.4, 2.1, 2.2),
        body_font=BODY,
        foot="A script that prints a report but writes nothing leaves no evidence that it "
             "ran.",
        panel="what survives the run",
        fig={"k": "signals", "args": {
            "rows": [("the screen", "gone", "when it closes", "caution"),
                     ("the log", "kept", "after the run", "ok")],
            "note_text": "Log to a file, not only to the screen."}},
    ),
    mistake=dict(
        title="A run with no counts cannot be audited",
        body=["The script printed nothing and exited without an error. That is not "
              "evidence that it worked: a silent truncation looks exactly like a clean "
              "run when there are no counts.",
              "Three numbers make it auditable: rows in, rows out, rows rejected. With "
              "them, a bad night is visible in the log the next morning."],
        chips=[("no counts", "caution"), ("three counts", "ok")],
        side=["looks like success.", "shows the truth."],
        panel="what the log can tell you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a script that ran", "with no numbers"],
            "cause": "Nothing logged rows in and rows out.",
            "check": "the check: three counts",
            "note_text": "A run without counts is a run you cannot audit."}},
    ),
    s2=dict(
        body=["Rows in, rows out, rows rejected: a script that logs these three can be "
              "trusted at 3 a.m. Log them to a file, not only to the screen, because the "
              "screen is gone when the terminal closes.",
              "Exit with a non-zero status on failure, so the scheduler knows the run "
              "failed instead of guessing from silence."],
        strip="rows in  /  rows out  /  rows rejected",
        note="A run without counts is a run you cannot audit.",
        panel="three counts, one log line",
        fig={"k": "steps", "args": {
            "steps": [("rows in", "what the run started with"),
                      ("rows out", "what it produced"),
                      ("rows rejected", "what it refused")],
            "note_text": "Three numbers, written to a file."}},
    ),
    ex2=dict(
        title="What each count catches",
        intro=["Each count answers a different failure. Logging one of them is how a run "
               "looks healthy while the output is empty."],
        rows=[["the count", "what it proves", "what it catches"],
              ["rows in", "the run had input", "a missing or wrong file"],
              ["rows out", "the run produced rows", "a silent truncation"],
              ["rows rejected", "the rule was applied", "a rule that got too strict"]],
        cols=_cols(1.4, 2.1, 2.2),
        body_font=BODY,
        foot="The lesson's own list: rows in, rows out, rows rejected.",
        panel="three counts, three failures",
        fig={"k": "signals", "args": {
            "rows": [("rows in", "input", "catches a missing file", "ink"),
                     ("rows out", "output", "catches a truncation", "ink"),
                     ("rows rejected", "refused", "catches a strict rule", "ok")],
            "note_text": "One count hides the other failures."}},
    ),
    q=dict(
        text="Your nightly script printed no errors and exited cleanly, and the dashboard "
             "is empty. Name the three counts you would have logged, and what you would "
             "check first.",
        hint="Start from the input: did the run have rows at all, and did it reject them "
             "all?",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["count 1", ""],
                   ["count 2", ""],
                   ["count 3", ""],
                   ["what you check first", ""],
                   ["the exit status", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="The three counts and the exit-status rule come from the lesson's own scenes.",
    ),
    ans=dict(
        bignum="3",
        panel="the counts, read in order",
        headline="Three counts make a run auditable.",
        body=["Log rows in, rows out and rows rejected, to a file. If rows in is zero the "
              "input was missing; if rows out is zero with rows in above zero, the run "
              "truncated or the rule rejected everything.",
              "Then exit with a non-zero status on failure, so the scheduler can see a "
              "failed run instead of guessing from an empty dashboard."],
        fig={"k": "steps", "args": {
            "steps": [("rows in", "did it have input"),
                      ("rows out", "did it produce anything"),
                      ("rows rejected", "did the rule refuse it")],
            "note_text": "Exit non-zero when it fails."}},
    ),
    summary=[
        ("Four steps, one direction.",
         "Read, transform, write, report, with the paths as arguments so the same code "
         "runs on a new file."),
        ("Report the counts.",
         "Rows in, rows out, rows rejected, written to a file: a run without counts cannot "
         "be audited."),
        ("Fail loudly.",
         "Exit with a non-zero status, so the scheduler knows the run failed instead of "
         "guessing."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["three counts", "the second scene's own list"],
              ["no data values", "the lesson makes no numeric claims about data"],
              ["exit non-zero", "the second scene's own rule"]],
        note="The lesson cites the four steps, the three counts and the exit status.",
    ),
)


SPECS["regex"] = dict(
    objectives=[
        ("Match or no match",
         "A pattern is a condition on text: one branch runs, never half of both."),
        ("Anchor it, then test the rejection",
         "^ and $ anchor the whole string. Without them a pattern matches a substring and "
         "passes a value you meant to reject."),
        ("A pattern is a filter",
         "Values that do not match are rejected at the door with the reason written down. "
         "For nested structures, use a parser."),
    ],
    s1=dict(
        body=["A pattern answers one question: does this text match? It is a condition on "
              "text, so one branch runs and never half of both.",
              "^ and $ anchor the whole string. Without them a pattern matches a "
              "substring and passes a value you meant to reject, which is why you test a "
              "value that should fail."],
        chips=["match", "no match", "anchor"],
        chip_size=9, chip_w=1.62,
        note="Anchor it, then test the rejection case.",
        panel="one question, two answers",
        fig={"k": "steps", "args": {
            "steps": [("^", "the string must start here"),
                      ("$", "the string must end here"),
                      ("the match", "or nothing at all")],
            "note_text": "Without anchors, a substring passes."}},
    ),
    ex1=dict(
        title="Anchored and unanchored, on the same input",
        intro=["Same character class, same input, different answer. The only difference "
               "is the two anchors."],
        rows=[["pattern", "input", "result"],
              ["^[0-9]{3}$", "123", "match, three digits"],
              ["^[0-9]{3}$", "12", "no match, too short"],
              ["[0-9]{3}", "1234", "match, a substring"]],
        cols=_cols(1.7, 1.2, 2.8),
        body_font=BODY,
        foot="The third row is the failure the anchors prevent: 1234 is not three digits, "
             "but the unanchored pattern says yes.",
        panel="why the anchors matter",
        fig={"k": "signals", "args": {
            "rows": [("anchored", "1234", "rejected", "ok"),
                     ("unanchored", "1234", "accepted", "caution")],
            "note_text": "The substring is the bug."}},
    ),
    mistake=dict(
        title="A pattern that accepts everything is decoration",
        body=["A pattern that accepts 99.9% of rows is a filter. One that accepts "
              "everything is decoration, because it rejects nothing and proves nothing.",
              "Count the rejections. Zero rejections usually means the pattern is too "
              "loose, not that the data is clean."],
        chips=[("zero rejections", "caution"), ("counted", "ok")],
        side=["too loose.", "measured."],
        panel="what the count tells you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["zero rows", "rejected"],
            "cause": "The pattern is too loose.",
            "check": "the check: count the rejections",
            "note_text": "Zero rejections usually means a loose pattern."}},
    ),
    s2=dict(
        body=["The pattern is the validate stage. Values that do not match are rejected at "
              "the door, and the reason is written down so the rejection can be audited "
              "later.",
              "For nested structures such as JSON or HTML, use a parser. A pattern will "
              "match most cases and fail quietly on the rest, which is the worst of both."],
        strip="match -> accept  /  no match -> reject",
        note="Count the rejections: zero rejections usually means the pattern is too loose.",
        panel="the door, and what it keeps",
        fig={"k": "signals", "args": {
            "rows": [("a match", "accepted", "one branch", "ok"),
                     ("no match", "rejected", "with a reason", "caution")],
            "note_text": "Write the reason down with the rejection."}},
    ),
    ex2=dict(
        title="A pattern or a parser",
        intro=["A pattern is a filter on text. When the text has structure inside it, the "
               "structure is what you actually need, and a pattern will miss it quietly."],
        rows=[["the input", "a pattern", "a parser"],
              ["a phone number", "right tool", "overkill"],
              ["an email field", "right tool", "overkill"],
              ["a JSON document", "wrong tool", "right tool"],
              ["an HTML page", "wrong tool", "right tool"]],
        cols=_cols(1.9, 1.9, 1.9),
        body_font=BODY,
        foot="A pattern will match most of a JSON document and fail quietly on the rest, "
             "which is why the lesson sends nested structures to a parser.",
        panel="filter or parse",
        fig={"k": "steps", "args": {
            "steps": [("a value", "one field, one shape"),
                      ("a document", "structure inside"),
                      ("the tool", "pattern or parser")],
            "note_text": "Structure needs a parser."}},
    ),
    q=dict(
        text="Write the pattern you would use to accept a value that is exactly three "
             "digits, and name the value you would test it against first.",
        hint="Two anchors and one character class. The test value is the one that should "
             "fail.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the pattern", ""],
                   ["what it anchors", ""],
                   ["a value that matches", ""],
                   ["a value that must fail", ""],
                   ["what the failure proves", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="The anchored pattern on the fourth slide is the lesson's own example.",
    ),
    ans=dict(
        bignum="^[0-9]{3}$",
        panel="the pattern, anchored",
        headline="Two anchors, one character class.",
        body=["^[0-9]{3}$ accepts exactly three digits and nothing else. Test it on 1234 "
              "first: the unanchored version accepts it, and the anchored one does not.",
              "Then count the rejections. Zero rejections means the pattern is too loose, "
              "not that the data is clean."],
        fig={"k": "steps", "args": {
            "steps": [("^", "start of the string"),
                      ("[0-9]{3}", "exactly three digits"),
                      ("$", "end of the string")],
            "note_text": "Test the value that should fail."}},
    ),
    summary=[
        ("A pattern is a condition.",
         "One branch runs, never half of both, and the anchors decide what the whole "
         "string has to be."),
        ("Test the rejection.",
         "The value you meant to reject is the test that matters, and the count of "
         "rejections is the proof."),
        ("Filter, do not parse.",
         "A pattern is right for one field and wrong for a document: nested structure "
         "needs a parser."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["99.9%", "the lesson's own threshold for a filter"],
              ["123 and 1234", "slide 4's own test values"],
              ["no data values", "the lesson makes no claims about a dataset"]],
        note="The lesson cites anchoring, the count of rejections, and parsers for nested "
             "structures.",
    ),
)


SPECS["errors"] = dict(
    objectives=[
        ("Catch the type you can handle",
         "except ValueError runs only when that exception type is raised, and "
         "keeps the type and the message in the log."),
        ("Never write a bare except",
         "A bare except catches everything, including the typos and the "
         "interrupts you wanted to see, so it hides bugs."),
        ("Let the rest travel",
         "An error nobody handled moves up the chain until something handles it "
         "or the program stops, and the traceback is the path it took."),
    ],
    s1=dict(
        body=["try runs the block. except runs only when that exception type is "
              "raised, so the type you name decides what you catch.",
              "except ValueError as e keeps the type and the message, so the log "
              "says what actually happened. A bare except catches everything, "
              "including the typos and the interrupts you wanted to see."],
        chips=["try", "except", "finally"],
        chip_size=10, chip_w=1.35,
        note="If you cannot say what you will do after catching it, do not catch "
             "it.",
        panel="the three blocks",
        fig={"k": "steps", "args": {
            "steps": [("try", "the block that may raise"),
                      ("except ValueError", "runs only for that type"),
                      ("finally", "runs either way")],
            "gate": 1,
            "note_text": "Name the type, keep the message, and let the rest go."}},
    ),
    ex1=dict(
        title="What each except actually catches",
        intro=["The exception is a value with a type, and the except clause "
               "matches on that type. Three cases, three different outcomes."],
        rows=[["raised", "except clause", "result"],
              ["ValueError", "ValueError", "kept, logged"],
              ["ValueError", "TypeError", "travels up"],
              ["KeyboardInterrupt", "bare", "swallowed"]],
        cols=_cols(1.7, 1.5, 2.0),
        foot="The wrong type does not catch: it lets the error travel, which is "
             "what you want when you cannot fix it.",
        panel="what each except catches",
        fig={"k": "signals", "args": {
            "rows": [("except ValueError", "matches", "message kept", "ok"),
                     ("except TypeError", "no match", "travels up", "caution"),
                     ("bare except", "all", "hides bugs", "caution")],
            "note_text": "The type you name is the whole decision."}},
    ),
    mistake=dict(
        title="The bare except that hides the bug",
        body=["A bare except catches everything: the typo in your own code, the "
              "Ctrl-C you pressed, the interrupt that was meant to stop the run.",
              "The log then says nothing, because there is nothing to say: the "
              "error was caught and thrown away."],
        chips=[("bare except", "caution"), ("the type", "ok")],
        side=["Caught and lost.", "Caught and logged."],
        panel="what each one leaves",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a blank line", "in the log"],
            "cause": "The bare except threw the error away.",
            "check": "the check: the traceback you never saw",
            "note_text": "Catch the type you can fix, and nothing else."}},
    ),
    s2=dict(
        body=["An exception that is not handled moves up the chain: the caller, "
              "then its caller, until something handles it or the program stops.",
              "The traceback is the path the error took. Read it from the last "
              "line backwards and it names the exact call that failed."],
        strip="let it reach the layer that knows",
        note="Cleanup belongs in finally, or in a with block.",
        panel="the path the error takes",
        fig={"k": "steps", "args": {
            "steps": [("the function that raised", "no handler here"),
                      ("its caller", "no handler: it passes on"),
                      ("the top level", "prints the traceback")],
            "gate": 2,
            "note_text": "Nothing is lost on the way up; each layer can decide."}},
    ),
    ex2=dict(
        title="Reading a traceback backwards",
        intro=["The traceback is not noise: it is the list of calls the error "
               "travelled through, newest last."],
        rows=[["line in the traceback", "what it names"],
              ["the last line", "the type and message"],
              ["the line above it", "the call that raised"],
              ["the top", "where the program started"]],
        cols=_cols(2.0, 3.2),
        foot="Start at the last line, then walk up until you reach the line you "
             "can fix.",
        panel="reading a traceback",
        fig={"k": "signals", "args": {
            "rows": [("last line", "the type", "start here", "ok"),
                     ("above it", "the call", "the line you fix", "ink"),
                     ("the top", "the start", "the path it took", "ink")],
            "note_text": "Newest last, so read it from the bottom up."}},
    ),
    q=dict(
        text="A function reads a number from a file and raises ValueError when "
             "the text is not a number. Write the try/except that catches that "
             "ValueError, keeps its message in the log, and lets every other "
             "error travel.",
        hint="Name the type after except. If you want the message, bind it with "
             "as. Do not write a bare except.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["the block that may raise", ""],
                   ["the type you name", ""],
                   ["what the log says", ""],
                   ["what you let travel", ""],
                   ["what you do not write", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="ValueError and the file read come from the lesson's first scene: "
             "there is no number on this slide to take on trust.",
    ),
    ans=dict(
        bignum="0",
        panel="what you catch",
        headline="No bare except: except ValueError as e keeps the message.",
        body=["try runs the read; except ValueError catches only that type and "
              "binds the exception to e, so the log line carries the real "
              "message.",
              "Every other error, including a TypeError in your own code, has no "
              "handler here and travels up to the layer that knows what to do."],
        fig={"k": "signals", "args": {
            "rows": [("caught", "ValueError", "logged with its message", "ok"),
                     ("let travel", "the rest", "the caller decides", "ink")],
            "note_text": "One type named, no bare except, nothing thrown away."}},
    ),
    summary=[
        ("An exception is a value with a type.",
         "except matches on that type, and except ValueError as e keeps the type "
         "and the message so the log says what happened."),
        ("A bare except hides bugs.",
         "It catches the typos and the interrupts too, and then there is nothing "
         "left to read in the log."),
        ("Let the rest travel, and read the traceback backwards.",
         "The last line names the error; the lines above name the calls it "
         "passed through on the way up."),
    ],
    source=dict(
        title="Where all this comes from",
        rows=[["What", "Where it comes from"],
              ["try / except / finally", "the caption of the lesson's first scene"],
              ["a bare except hides bugs", "the same scene's note"],
              ["the traceback is the path", "the lesson's second scene"]],
        note="Sources: Python 3 Tutorial, Errors and exceptions "
             "(docs.python.org/3/tutorial/errors.html). No invented numbers: "
             "every name on these slides comes from the lesson's two scenes.",
    ),
)


SPECS["files"] = dict(
    objectives=[
        ("Open, use, close in that order",
         "The with block closes the file even when the body raises, so the "
         "buffer always reaches the disk."),
        ("Read with the encoding the file was written in",
         "The same characters take 5 bytes in utf-8 and 4 in latin-1: the "
         "encoding decides what the bytes mean."),
        ("Count rows in, rows out, rows rejected",
         "10,000 in, 9,842 out and 158 rejected adds up; a count you did not "
         "log is a count you cannot defend."),
    ],
    s1=dict(
        body=["A file is a stream with a position: you open it, the position "
              "moves as you read or write, and you close it. Bytes you write go "
              "to a buffer first, and the buffer reaches the disk on close.",
              "Reading a file you were writing without closing it loses data: "
              "the buffer has not left memory yet. The with block closes the "
              "file on the way out, even when the body raises."],
        chips=["open", "write", "close"],
        chip_size=10, chip_w=1.35,
        note="The close is the step that makes the write real.",
        panel="the order of the steps",
        fig={"k": "steps", "args": {
            "steps": [("open", "open(path, encoding=\"utf-8\")"),
                      ("read or write", "the position moves forward"),
                      ("close", "the buffer reaches the disk")],
            "gate": 2,
            "note_text": "Skip the close and the last bytes stay in memory."}},
    ),
    ex1=dict(
        title="The same text, two encodings",
        intro=["The characters do not decide the bytes; the encoding does. "
               "Both rows below are the same four letters."],
        rows=[["written as", "bytes on disk", "length"],
              ["caf\u00e9, utf-8", " ".join("%02x" % b for b in
                                              "caf\u00e9".encode("utf-8")),
               str(len("caf\u00e9".encode("utf-8")))],
              ["caf\u00e9, latin-1", " ".join("%02x" % b for b in
                                                "caf\u00e9".encode("latin-1")),
               str(len("caf\u00e9".encode("latin-1")))]],
        cols=_cols(1.7, 2.1, 1.5),
        foot="Read a utf-8 file as latin-1 and you get two characters where "
             "there was one: the text is wrong, not just different.",
        panel="one string, two encodings",
        fig={"k": "bars", "args": {
            "rows": [("utf-8", len("caf\u00e9".encode("utf-8")), "ok"),
                     ("latin-1", len("caf\u00e9".encode("latin-1")), "caution")],
            "vmax": len("caf\u00e9".encode("utf-8")), "unit": " bytes",
            "caption": "bar length is the byte count",
            "note_text": "The same four letters, one byte apart."}},
    ),
    mistake=dict(
        title="Writing and reading without closing",
        body=["Write to a file, read it back in the same block, and you may "
              "read the old contents: the new bytes are still in the buffer.",
              "This is not a bug in the file. It is the order: the write became "
              "real only when the file closed."],
        chips=[("buffered", "caution"), ("closed", "ok")],
        side=["Still in memory.", "On the disk."],
        panel="what each one leaves behind",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["you read back", "the old bytes"],
            "cause": "The buffer never reached the disk.",
            "check": "the check: the file after the with block",
            "note_text": "The with block closes on the way out, even on error."}},
    ),
    s2=dict(
        body=["A pipeline step has three counts, not one: rows in, rows out and "
              "rows rejected. 10,000 in, 9,842 out and 158 rejected adds up "
              "exactly, so no row went missing.",
              "A step that reports only \"done\" hides the loss. The rejections "
              "have to be written down with a reason, or the same bad rows come "
              "back next run."],
        strip="every row has to land somewhere",
        note="A count you did not log is a count you cannot defend.",
        panel="10,000 rows, accounted for",
        fig={"k": "split", "args": {
            "parts": [("kept", 9842, "ok"), ("rejected", 158, "caution")],
            "total": 10000, "label": "10,000 rows in",
            "note_text": "9,842 + 158 = 10,000: the counts agree, so no row is "
                         "missing."}},
    ),
    ex2=dict(
        title="The three counts, written down",
        intro=["One run, logged as three numbers. The sum is the proof that the "
               "step kept every row or said why it did not."],
        rows=[["count", "value", "what it means"],
              ["rows in", "10,000", "read from source"],
              ["rows out", "9,842", "written to target"],
              ["rejected", "158", "kept with a reason"],
              ["out + rejected", "10,000", "equals rows in"]],
        cols=_cols(1.6, 1.3, 2.4),
        foot="When the three do not add up, the difference is the number of rows "
             "a step dropped without saying so.",
        panel="the three counts",
        fig={"k": "signals", "args": {
            "rows": [("rows in", "10,000", "the count you logged", "ink"),
                     ("rows out", "9,842", "written", "ok"),
                     ("rejected", "158", "with a reason", "caution")],
            "note_text": "9,842 + 158 = 10,000, so nothing went missing."}},
    ),
    q=dict(
        text="A nightly run reports 8,000 rows in, 7,000 rows out, and 400 "
             "rows rejected with a reason. Work out whether the counts add up, "
             "and name the first thing you would check.",
        hint="Add the rows that came out to the rows you rejected, then compare "
             "with the rows that went in.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["rows in", ""],
                   ["rows out", ""],
                   ["rejected", ""],
                   ["out + rejected", ""],
                   ["rows unaccounted for", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="8,000, 7,000 and 400 are this question's own numbers, chosen so "
             "the gap comes out exact.",
    ),
    ans=dict(
        bignum="600",
        panel="8,000 rows, three slices",
        headline="8,000 \u2212 7,000 \u2212 400 = 600 rows unaccounted for.",
        body=["The rows that came out and the rows you rejected add up to 7,400, "
              "which is 600 short of the 8,000 that went in.",
              "A gap that size is a step that dropped rows without writing a "
              "rejection: read the reject log, then the step that writes."],
        fig={"k": "split", "args": {
            "parts": [("kept", 7000, "ok"), ("rejected", 400, "caution"),
                      ("missing", 600, "ink")],
            "total": 8000, "label": "8,000 rows in",
            "note_text": "7,000 + 400 + 600 = 8,000: the third slice is the rows "
                         "nobody logged."}},
    ),
    summary=[
        ("A file is a stream, not a variable.",
         "You open it, the position moves as you read or write, and the close is "
         "what makes the write real."),
        ("The encoding decides what the bytes mean.",
         "The same four letters take 5 bytes in utf-8 and 4 in latin-1; read "
         "with the wrong one and the text comes out wrong."),
        ("Count rows in, out and rejected.",
         "10,000 in, 9,842 out, 158 rejected adds up; a step that reports only "
         "done is hiding the number that matters."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["10,000 in, 9,842 out, 158 rejected",
               "the caption of the lesson's second scene"],
              ["caf\u00e9: 5 bytes utf-8, 4 bytes latin-1",
               "the string encoded at build time"],
              ["8,000 / 7,000 / 400 / 600 in the question",
               "illustrative, and said so on the slide"]],
        note="Sources: Python 3 Tutorial, Reading and writing files "
             "(docs.python.org/3/tutorial/inputoutput.html); Kleppmann, "
             "Designing Data-Intensive Applications, ch. 10.",
    ),
)


SPECS["calculus-ai"] = dict(
    objectives=[
        ("Read a slope at one point",
         "At x = 3 the curve f(x) = x\u00b2/4 has slope 1.5: one step right "
         "raises the curve by 1.5."),
        ("Read the same slope off a triangle",
         "Rise \u00f7 run = 1.5 \u00f7 1 = 1.5, which is what f'(x) = x/2 gives "
         "at x = 3."),
        ("Turn many slopes into a gradient",
         "With several weights the slope becomes a vector, one partial "
         "derivative per weight, and training steps the other way."),
    ],
    s1=dict(
        body=["The tangent touches the curve at exactly one point, so its slope "
              "is the rate of change right there, not an average across an "
              "interval.",
              "The triangle reads the same number: rise \u00f7 run = 1.5 \u00f7 1 "
              "= 1.5, which is f'(x) = x/2 at x = 3."],
        chips=["one point", "rise \u00f7 run", "f'(x) = x/2"],
        chip_size=9, chip_w=1.62,
        note="The sign says which way to move; the size says how far it is worth "
             "moving.",
        panel="the tangent at x = 3",
        fig={"k": "tangent", "args": {"x0": 3.0}},
    ),
    ex1=dict(
        title="The triangle and the derivative agree",
        intro=["One point, one tangent, one triangle you could measure with a "
               "ruler. Every number here comes from f(x) = x\u00b2/4."],
        rows=[["step", "the working", "value"],
              ["the point", "x = 3", "y = 2.25"],
              ["the slope", "f'(x) = x/2", "1.5"],
              ["run", "one step right", "1"],
              ["rise", "1.5 \u00d7 1", "1.5"],
              ["read it as", "rise \u00f7 run", "1.5"]],
        cols=_cols(1.6, 2.0, 1.5),
        foot="The triangle is not a second opinion: it is the same slope, "
             "measured instead of differentiated.",
        panel="what the triangle says",
        fig={"k": "signals", "args": {
            "rows": [("slope", "1.5", "positive, so it rises", "ok"),
                     ("run", "1", "one step right", "ink"),
                     ("rise", "1.5", "1.5 \u00d7 1", "ink")],
            "note_text": "A positive slope means the curve is going up here."}},
    ),
    mistake=dict(
        title="Reading the tangent as an average",
        body=["A chord across two points gives an average slope. From x = 2 to "
              "x = 4 the rise is 3 over a run of 2, which is also 1.5. That "
              "coincidence is the trap.",
              "The tangent is the slope at one point. Move the point and the "
              "number changes: at x = 2 the slope is 1, at x = 4 it is 2."],
        chips=[("an average", "caution"), ("one point", "ok")],
        side=["A chord.", "The tangent."],
        panel="what each one measures",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["a chord gives", "an average"],
            "cause": "The tangent gives the slope at one point.",
            "check": "the check: f'(x) = x/2 at x = 3",
            "note_text": "Same number here, different question."}},
    ),
    s2=dict(
        body=["With several weights the slope becomes a vector: one partial "
              "derivative per weight. Each component says how fast the loss "
              "moves when that weight moves and the others stay still.",
              "The gradient points toward the fastest increase, so training "
              "steps the other way: the step is the gradient with its sign "
              "flipped."],
        strip="each component is a partial derivative",
        note="A gradient is a list of slopes, not one number.",
        panel="the gradient at w = (3, 1)",
        fig={"k": "grad", "args": {"w": (3, 1), "eta": 0.4}},
    ),
    ex2=dict(
        title="Two weights, two slopes",
        intro=["Take the same curve per weight: L(w1, w2) = (w1\u00b2 + w2\u00b2)/4. "
               "Each partial derivative is that weight over 2."],
        rows=[["weight", "partial derivative", "at (3, 1)"],
              ["w1", "w1 / 2", "1.5"],
              ["w2", "w2 / 2", "0.5"],
              ["the gradient", "(1.5, 0.5)", "up and right"],
              ["one step, \u03b7 = 0.4", "\u22120.4 \u00d7 gradient", "(\u22120.6, \u22120.2)"]],
        cols=_cols(1.7, 2.1, 1.7),
        foot="The step is the gradient times a negative number, so training "
             "moves against the slope, and the larger component moves further.",
        panel="which way each weight moves",
        fig={"k": "signals", "args": {
            "rows": [("w1", "1.5", "step \u22120.6", "ok"),
                     ("w2", "0.5", "step \u22120.2", "ink")],
            "note_text": "\u03b7 = 0.4 is this slide's step size."}},
    ),
    q=dict(
        text="Take w = (2, 4). Write the gradient of L, write one step with "
             "\u03b7 = 0.5, and say which weight moves more.",
        hint="Differentiate one weight at a time and hold the other still. A "
             "step is the gradient times a negative number.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["\u2202L/\u2202w1", ""],
                   ["\u2202L/\u2202w2", ""],
                   ["the gradient", ""],
                   ["one step, \u03b7 = 0.5", ""],
                   ["which weight moves more?", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="w = (2, 4) and \u03b7 = 0.5 are this question's own numbers, chosen "
             "so both components come out exact.",
    ),
    ans=dict(
        bignum="2\u00d7",
        panel="the two slopes at w = (2, 4)",
        headline="\u2207L = (1, 2), so one step with \u03b7 = 0.5 is (\u22120.5, \u22121).",
        body=["w1 / 2 = 1 and w2 / 2 = 2, so the gradient is (1, 2): the second "
              "weight has twice the slope of the first.",
              "One step with \u03b7 = 0.5 is \u22120.5 \u00d7 (1, 2) = (\u22120.5, \u22121), so w2 "
              "moves twice as far as w1."],
        fig={"k": "bars", "args": {
            "rows": [("w1 slope", 1, "ok"), ("w2 slope", 2, "caution")],
            "vmax": 2, "caption": "bar length is the slope",
            "note_text": "w2's slope is twice w1's, so its step is twice as "
                         "long."}},
    ),
    summary=[
        ("A slope is a direction and a size.",
         "At x = 3 the curve f(x) = x\u00b2/4 has slope 1.5: rise \u00f7 run = "
         "1.5 \u00f7 1 = 1.5, the same number f'(x) = x/2 gives."),
        ("The tangent is one point, not an interval.",
         "A chord averages two points; the tangent measures the rate of change "
         "right where you stand."),
        ("Many weights make a gradient.",
         "One partial derivative per weight, and training steps the other way: "
         "the step is the gradient times a negative number."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["f(x) = x\u00b2/4, slope 1.5 at x = 3", "the caption of the lesson's first scene"],
              ["rise \u00f7 run = 1.5 \u00f7 1", "the same caption, worked out"],
              ["(3, 2.25)", "the curve at x = 3, computed at build time"],
              ["the chord from x = 2 to x = 4", "the curve at both ends, computed at build time"],
              ["the gradient (1.5, 0.5) at w = (3, 1)", "one partial derivative per weight, computed at build time"],
              ["w = (2, 4) and \u03b7 = 0.5 in the question", "illustrative, and said so on the slide"]],
        note="Sources: OpenStax Calculus Volume 1 \u00a73.1; Goodfellow, Bengio & "
             "Courville, Deep Learning \u00a74.3.",
    ),
)


SPECS["linear-algebra"] = dict(
    objectives=[
        ("Read a dot product",
         "Multiply matching components and add them: 2\u00b7(\u22121) + 1\u00b72 = 0, "
         "so the two vectors meet at a right angle."),
        ("Use it as a similarity score",
         "It is large and positive when the vectors agree in direction, which is why "
         "embeddings with a high dot product are treated as related."),
        ("Read a determinant as an area scale",
         "det(A) = 6 multiplies every area by 6, and a determinant of zero loses a "
         "dimension so the matrix cannot be inverted."),
    ],
    s1=dict(
        body=["The dot product multiplies matching components and adds them: it is "
              "large and positive when the vectors agree in direction.",
              "In AI this is a similarity score: embeddings with a high dot product "
              "are treated as related."],
        chips=["multiply, then add", "zero: perpendicular", "a similarity score"],
        chip_size=9, chip_w=1.62,
        note="A dot product of zero is information, not a failure.",
        panel="two vectors on one grid",
        fig={"k": "vectors", "args": {"va": (2, 1), "vb": (-1, 2)}},
    ),
    ex1=dict(
        title="Zero is an answer",
        intro=["Matching components, one pair at a time, then one addition. The order "
               "matters more than the arithmetic."],
        rows=[["step", "the working", "value"],
              ["match x", "2 \u00b7 (\u22121)", "\u22122"],
              ["match y", "1 \u00b7 2", "2"],
              ["add them", "\u22122 + 2", "0"],
              ["read it as", "a right angle", "not related"]],
        cols=_cols(1.6, 2.0, 1.5),
        foot="Zero is information: the two vectors agree on nothing, and that is what "
             "a right angle means.",
        panel="what zero says",
        fig={"k": "signals", "args": {
            "rows": [("a \u00b7 b", "0", "perpendicular", "ok"),
                     ("both nonzero", "0", "still a right angle", "ink")],
            "note_text": "A zero dot product never means a broken vector."}},
    ),
    mistake=dict(
        title="Reading the drawing, not the calculation",
        body=["A sketch shows the relation: these arrows look perpendicular, and that "
              "parallelogram looks about six times the square.",
              "Only the arithmetic gives the exact number. The drawing suggests zero "
              "and six; the calculation is what proves them."],
        chips=[("a sketch", "caution"), ("the arithmetic", "ok")],
        side=["A relation.", "The exact number."],
        panel="what each one gives you",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["arrows that look", "square to the eye"],
            "cause": "Only the calculation gives the number.",
            "check": "the check: compute a \u00b7 b and det(A)",
            "note_text": "A drawing shows a relation; the calculation fixes the value."}},
    ),
    s2=dict(
        body=["det(A) = 2\u00b73 \u2212 1\u00b70 = 6, so the transformation multiplies "
              "every area by 6 and never collapses it to a line.",
              "A determinant of zero means the matrix loses a dimension: two different "
              "inputs land on the same output, so it cannot be inverted."],
        strip="read the determinant as a scale factor on area",
        note="The unit square is the measuring stick: whatever happens to it happens "
             "to every area.",
        panel="the unit square and its image",
        fig={"k": "area", "args": {"m": (2, 1, 0, 3)}},
    ),
    ex2=dict(
        title="One matrix, one scale factor",
        intro=["The determinant is one number that answers a question about every "
               "area the matrix touches."],
        rows=[["question", "the answer", "why"],
              ["det(A)", "2\u00b73 \u2212 1\u00b70", "= 6"],
              ["every area", "\u00d7 6", "the scale factor"],
              ["det = 0", "flat, not solid", "a dimension lost"],
              ["can it be inverted?", "only if det \u2260 0", "no unique output"]],
        cols=_cols(1.7, 2.1, 2.6),
        foot="A determinant of zero sends two different inputs to the same output, so "
             "no inverse can tell them apart.",
        panel="what the number decides",
        fig={"k": "signals", "args": {
            "rows": [("det(A)", "6", "every area \u00d7 6", "ok"),
                     ("det = 0", "0", "a dimension lost", "caution")],
            "note_text": "Both readings come from the same four entries."}},
    ),
    q=dict(
        text="Take c = (3, 2) and d = (\u22122, 3), then B = [[4, 1], [0, 2]]. Write "
             "c \u00b7 d, write det(B), and say what B does to area.",
        hint="Match components first, then add. For the determinant, cross-multiply "
             "and subtract.",
        work_title="work it out here",
        work_rows=[["what to work out", "your answer"],
                   ["c \u00b7 d", ""],
                   ["det(B)", ""],
                   ["what it does to area", ""],
                   ["are c and d perpendicular?", ""]],
        work_cols=_cols(2.4, 1.4),
        foot="c, d and B are this question's own numbers, chosen so both answers come "
             "out exact.",
    ),
    ans=dict(
        bignum="0",
        panel="a zero dot product",
        headline="c \u00b7 d = 0, so the two vectors are perpendicular.",
        body=["3\u00b7(\u22122) + 2\u00b73 = \u22126 + 6 = 0, and a zero dot product is "
              "a right angle.",
              "det(B) = 4\u00b72 \u2212 1\u00b70 = 8, so every area is multiplied by 8. "
              "The square of area 1 beside you becomes the parallelogram of area 8."],
        fig={"k": "area", "args": {"m": (4, 1, 0, 2)}},
    ),
    summary=[
        ("A dot product is agreement, measured.",
         "Multiply matching components and add: 2\u00b7(\u22121) + 1\u00b72 = 0 means "
         "perpendicular, and a high score means related."),
        ("Zero is information.",
         "A zero dot product says the vectors share no direction, which is a result "
         "and not a failure."),
        ("A determinant is an area scale.",
         "det(A) = 6 multiplies every area by 6, and det = 0 loses a dimension so the "
         "matrix has no inverse."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["a = (2, 1), b = (\u22121, 2)", "the caption of the lesson's first scene"],
              ["a \u00b7 b = 0", "the same caption, worked out"],
              ["A = [[2, 1], [0, 3]]", "the caption's 2\u00b73 \u2212 1\u00b70 = 6"],
              ["area 6", "the shoelace area of the parallelogram the deck draws, "
                         "computed at build time"],
              ["c, d and B in the question", "illustrative, and said so on the slide"],
              ["det(B) = 8", "the question's own matrix, worked out"]],
        note="Sources: Strang, Linear Algebra (MIT 18.06), Lecture 1.",
    ),
)


def fig_resize_box(sl, px, py, pw, ph):
    """Both frames at one scale: the box keeps its place on the object because
    every one of x, y, width and height is multiplied by the same 0.5."""
    IMG_W, IMG_H = 640, 480
    k = Inches(2.1) / IMG_W
    fw1, fh1 = int(IMG_W * k), int(IMG_H * k)
    fw2, fh2 = fw1 // 2, fh1 // 2
    fx, fy = px + Inches(0.32), py + Inches(1.10)
    frame(sl, fx, fy, fw1, fh1, label="640 \u00d7 480 px")
    rect(sl, fx + int(120 * k), fy + int(80 * k), int(160 * k), int(120 * k),
         fill=TURQ_100, line=TEAL, line_w=2.0)
    mono_label(sl, fx + int(120 * k), fy + int(80 * k) - Inches(0.24),
               Inches(1.5), "120,80 \u00b7 160\u00d7120", size=8)
    arrow(sl, fx + fw1 + Inches(0.10), fy + fh1 // 2 - Inches(0.15),
          Inches(0.30), Inches(0.3))
    mono_label(sl, fx + fw1 + Inches(0.02), fy + fh1 // 2 + Inches(0.19),
               Inches(0.5), "\u00d7 0.5", size=10, color=TEAL)
    gx, gy = fx + fw1 + Inches(0.50), fy + (fh1 - fh2) // 2
    frame(sl, gx, gy, fw2, fh2, label="320 \u00d7 240 px")
    rect(sl, gx + int(60 * k), gy + int(40 * k), int(80 * k), int(60 * k),
         fill=TURQ_100, line=TEAL, line_w=2.0)
    mono_label(sl, gx, gy + fh2 + Inches(0.08), Inches(1.7),
               "60,40 \u00b7 80\u00d760", size=8)
    mono_label(sl, px + Inches(0.32), py + Inches(3.34), pw - Inches(0.7),
               "120/640 = 60/320   and   80/480 = 40/240", size=10, color=INK)
    note(sl, px, py, pw, ph, ["Both frames at one scale: the box shrinks with the "
                              "image and stays on the object."])


FIGURES["resize_box"] = fig_resize_box


def fig_rotate_box(sl, px, py, pw, ph):
    """A 160 \u00d7 120 box turned 30\u00b0: the axis-aligned box around it has to
    grow to 199 \u00d7 184. The 30\u00b0 is the slide's own premise; both box
    sizes are computed from 160 \u00d7 120."""
    import math
    IMG_W, IMG_H = 640, 480
    w, h = 160.0, 120.0
    th = math.radians(30.0)
    W2 = w * math.cos(th) + h * math.sin(th)
    H2 = w * math.sin(th) + h * math.cos(th)
    k = Inches(2.55) / IMG_W
    fw, fh = int(IMG_W * k), int(IMG_H * k)
    fx, fy = px + Inches(0.50), py + Inches(1.12)
    frame(sl, fx, fy, fw, fh, label="640 \u00d7 480 px")
    cx, cy = fx + int((120 + w / 2) * k), fy + int((80 + h / 2) * k)
    # the turned object as an exact polygon: the box that contains it is
    # computed from the same corners, so the two cannot disagree
    corners = []
    for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2),
                   (-w / 2, h / 2)):
        rx = dx * math.cos(th) - dy * math.sin(th)
        ry = dx * math.sin(th) + dy * math.cos(th)
        corners.append((int(cx + rx * k), int(cy + ry * k)))
    builder = sl.shapes.build_freeform(corners[0][0], corners[0][1], scale=1.0)
    builder.add_line_segments(corners[1:], close=True)
    tilted = builder.convert_to_shape()
    tilted.fill.solid()
    tilted.fill.fore_color.rgb = TURQ_100
    tilted.line.color.rgb = TEAL
    tilted.line.width = Pt(2.0)
    tilted.shadow.inherit = False
    rect(sl, fx + int(120 * k), fy + int(80 * k), int(w * k), int(h * k),
         fill=None, line=LINE, line_w=1.5, dash=MSO_LINE_DASH_STYLE.DASH)
    rect(sl, fx + int((120 + w / 2 - W2 / 2) * k),
         fy + int((80 + h / 2 - H2 / 2) * k), int(W2 * k), int(H2 * k),
         fill=None, line=CAUTION, line_w=1.75)
    mono_label(sl, fx + int(344 * k), fy + int(96 * k), Inches(1.9),
               "the box grows\nto 199 \u00d7 184", size=9, color=CAUTION)
    mono_label(sl, fx, fy + fh + Inches(0.10), Inches(3.2),
               "160 \u00d7 120 turned 30\u00b0 \u2192 199 \u00d7 184", size=10,
               color=INK)
    note(sl, px, py, pw, ph, ["The dashed box is the one the label still holds; "
                              "the solid box is what an axis-aligned label needs."])


FIGURES["rotate_box"] = fig_rotate_box



SPECS["preprocessing"] = dict(
    objectives=[
        ("Decide the rule before the data",
         "Write down what counts as missing or duplicated, and who agreed to it, "
         "before a single row is touched."),
        ("Keep the count at every stage",
         "Rows in, rows rejected and rows out, so the table can prove nothing was "
         "dropped quietly."),
        ("Show the shape before and after",
         "Cleaning moves a mean far more than a median, so report both and say which "
         "one the decision used."),
    ],
    s1=dict(
        body=["Every cleaning step takes rows in and gives rows out. The difference is "
              "not waste, it is a decision, and the count is the only record of it: "
              "10,000 rows in and 9,842 out means 158 rows were refused by a rule "
              "somebody wrote.",
              "The rule has to be decided before you look at the data. Choosing it after "
              "you have seen which rows it removes is how a filter turns into an answer, "
              "because the rows that would have changed the conclusion are exactly the "
              "ones that get dropped."],
        strip="rows in = rows out + rows rejected",
        note="A step that cannot show its three counts cannot be audited.",
        panel="the stage and its rejects",
        fig={"k": "split", "args": {
            "parts": [["rows out", 9842, "ok"], ["rejected", 158, "caution"]],
            "total": 10000, "unit": " rows", "label": "10,000 rows in",
            "note_text": "9,842 kept and 158 rejected: the two add back to the "
                         "10,000 the stage was given."}},
    ),
    ex1=dict(
        title="One stage, three counts",
        intro=["The lesson gives the counts. The reject rate and the cost per thousand "
               "rows are arithmetic on them."],
        rows=[["count", "value", "what it says"],
              ["rows in", "10,000", "what it was given"],
              ["rows rejected", "158", "what the rule cut"],
              ["rows out", "9,842", "what came out"],
              ["reject rate", "1.58%", "158 \u00f7 10,000"],
              ["rejected per 1,000", "15.8", "158 \u00f7 10"]],
        cols=_cols(2.35, 1.0, 2.35),
        foot="158 \u00f7 10,000 = 0.0158, so 1.58% of the input never reached the "
             "table, and 158 \u00f7 10 = 15.8 rows are refused for every 1,000 read.",
        panel="the rejects against the input",
        fig={"k": "bars", "args": {
            "rows": [["rows out", 9842, "ok"], ["rejected", 158, "caution"]],
            "vmax": 10000, "unit": "",
            "note_text": "On one axis the 158 are a sliver, and they are still 158 "
                         "rows that left."}},
    ),
    mistake=dict(
        title="A rule chosen after the results",
        body=["The usual version is quiet: run the analysis, notice that a few rows "
              "pull the mean the wrong way, then add a rule that removes them and call "
              "it cleaning. The number changes and nothing on the slide says why.",
              "Deciding the rule first, and writing it in the code and in the report, is "
              "what separates cleaning from choosing an answer. A reader who cannot see "
              "the rule cannot tell the two apart either."],
        chips=[("a rule you can read", "ok"), ("a filter nobody sees", "caution")],
        side=["Written down, it can be checked.",
              "Unwritten, it is a hidden filter."],
        panel="what the rule took out",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["10,000 rows in", "158 rows gone", "the mean moved"],
            "cause": "A rule written after the results were seen.",
            "check": "Ask for the rule and the count before you accept the table.",
            "note_text": "The count is the evidence that a rule acted at all."}},
    ),
    s2=dict(
        body=["Removing extreme values moves the mean much more than the median, "
              "because the mean adds every value and the median only counts positions. "
              "The same cleaning step can look harmless on one number and large on the "
              "other.",
              "Filling missing values with the mean does the opposite damage: it pulls "
              "every gap to the middle, shrinks the spread, and makes the data look more "
              "certain than it was."],
        strip="the mean moves; the median counts positions",
        note="Report the shape before cleaning as well as after.",
        panel="one outlier, two summaries",
        fig={"k": "markers", "args": {
            "values": [4, 4, 4, 4, 4, 4, 4, 4, 4, 40], "mean": 7.6, "median": 4,
            "vmax": 40,
            "note_text": "Illustrative: nine readings of 4 and one of 40 put the mean "
                         "at 7.6 and the median at 4."}},
    ),
    ex2=dict(
        title="The mean and the median, before and after",
        intro=["The lesson names the effect without numbers, so the set here is "
               "illustrative: nine readings of 4 and one of 40."],
        rows=[["summary", "all ten", "without the 40", "moved by"],
              ["mean", "7.6", "4.0", "-3.6"],
              ["median", "4", "4", "0"]],
        cols=_cols(1.5, 1.5, 1.8, 1.5),
        foot="(9 \u00d7 4 + 40) \u00f7 10 = 76 \u00f7 10 = 7.6, and once the 40 "
             "leaves, 36 \u00f7 9 = 4. The median is 4 either way, because it counts "
             "the middle position.",
        note="Illustrative set, not the lesson's own data.",
        panel="the mean after the outlier",
        fig={"k": "bars", "args": {
            "rows": [["mean, all ten", 7.6, "caution"],
                     ["mean, without the 40", 4.0, "ok"],
                     ["median, all ten", 4, "ink"]],
            "vmax": 8, "unit": "",
            "note_text": "The mean falls 3.6 when one row leaves; the median does not "
                         "move at all."}},
    ),
    q=dict(
        text="Nine readings of 5 and one reading of 55. Work out the mean, the median, "
             "and the mean once the 55 is removed.",
        hint="Mean = total \u00f7 count. The median is the middle value once they are "
             "in order.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["count", "10"],
                   ["total", "9 \u00d7 5 + 55"], ["mean", ""], ["median", ""],
                   ["mean without the 55", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="10",
        panel="the mean against the median",
        headline="is the mean one reading pulls up: the median stays at 5, and the mean "
                 "falls back to 5 when it leaves.",
        body=["9 \u00d7 5 + 55 = 100, and 100 \u00f7 10 = 10, so one row in ten "
              "doubles the mean. The median is the fifth value in order, which is 5, and "
              "removing the 55 leaves nine readings of 5 with a mean of 45 \u00f7 9 = 5.",
              "That gap between 10 and 5 is the whole argument for reporting both: the "
              "mean says the set is high, and the median says nine of the ten readings "
              "are 5."],
        fig={"k": "bars", "args": {
            "rows": [["mean, all ten", 10, "caution"], ["median", 5, "ink"],
                     ["mean without the 55", 5, "ok"]],
            "vmax": 11, "unit": "",
            "note_text": "One reading of 55 lifts the mean to 10 and leaves the median "
                         "at 5."}},
    ),
    summary=[
        ("The rule comes before the data.",
         "Decide what counts as missing or duplicated, write it down, and keep the count "
         "of what it removed."),
        ("Three counts make a stage auditable.",
         "10,000 in, 158 rejected, 9,842 out. If the three do not add up, something was "
         "dropped quietly."),
        ("Cleaning changes the shape.",
         "One reading of 55 lifts the mean from 5 to 10 and leaves the median at 5, so "
         "report the shape before and after."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["10,000, 158 and 9,842", "the lesson's own stage counts"],
              ["1.58% and 15.8", "158 \u00f7 10,000 and 158 \u00f7 10"],
              ["4, 40, 7.6 and 4.0", "illustrative set, said so on the slide"],
              ["5, 55, 10 and 5", "the question's own readings"]],
        note="Sources: Kleppmann, Designing Data-Intensive Applications, ch. 2; "
             "OpenStax Introductory Statistics 2e, ch. 2.",
    ),
)

SPECS["algorithms"] = dict(
    objectives=[
        ("Write the base case first",
         "A recursive call that does not shrink its input never reaches the stop, and "
         "the stack runs out."),
        ("Give each function one job",
         "A function that prints, saves and sorts cannot be tested on its own, and a "
         "failure can come from any of the three."),
        ("Choose the structure by the cost",
         "A scan costs n per query and a tree costs log n, so sorting once pays off as "
         "the searches pile up."),
    ],
    s1=dict(
        body=["A function with one job can be tested alone: give it an input, compare "
              "the output. A function that also prints, saves and sorts has to be tested "
              "through all of that, and a failure can come from any of the three.",
              "Recursion has the same rule twice over. The base case returns without "
              "calling itself again, and every other call hands over a strictly smaller "
              "input, so the base case is reached in a number of steps you can count "
              "before you run it."],
        strip="a base case, then a step that shrinks",
        note="Without the shrink, the base case is never reached.",
        panel="one call, one smaller input",
        fig={"k": "steps", "args": {
            "steps": [["countdown(4)", "one call, input 4"],
                      ["countdown(3)", "input 3"],
                      ["countdown(2)", "input 2"],
                      ["countdown(1)", "input 1"],
                      ["countdown(0)", "the base case, returns"]],
            "gate": 4}},
    ),
    ex1=dict(
        title="Counting the calls before you run it",
        intro=["Each call hands over one less, so the number of calls is the input plus "
               "the one that hits the base case."],
        rows=[["call", "input", "returns", "hands over"],
              ["1st", "4", "-", "countdown(3)"],
              ["2nd", "3", "-", "countdown(2)"],
              ["3rd", "2", "-", "countdown(1)"],
              ["4th", "1", "-", "countdown(0)"],
              ["5th", "0", "0", "stops here"]],
        cols=_cols(1.2, 1.0, 1.2, 2.3),
        foot="Five calls for an input of 4: the input itself, plus the call that hits "
             "the base case. Each one hands over a smaller number, so the fifth is the "
             "last.",
        panel="five calls for an input of 4",
        fig={"k": "steps", "args": {
            "steps": [["call 1", "input 4"], ["call 2", "input 3"],
                      ["call 3", "input 2"], ["call 4", "input 1"],
                      ["call 5", "input 0, the base case"]],
            "gate": 4}},
    ),
    mistake=dict(
        title="A recursion with no way out",
        body=["Leaving out the base case, or writing a step that hands over the same "
              "input, gives a function that calls itself until the stack runs out. The "
              "error message names the recursion, not the missing stop, so it reads like "
              "a problem with the language.",
              "The fix is structural: write the base case first, then the step, and check "
              "that the step's input is strictly smaller than the argument it was "
              "given."],
        chips=[("a base case first", "ok"), ("the step first", "caution")],
        side=["It returns without calling itself.",
              "It has to shrink the input."],
        panel="the symptom and the cause",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the call repeats", "the stack fills", "RecursionError"],
            "cause": "No base case, or a step that hands over the same input.",
            "check": "Check the step's input is strictly smaller than its argument.",
            "note_text": "The error names the recursion; the missing stop is the "
                         "cause."}},
    ),
    s2=dict(
        body=["A comparison sort needs about n log n comparisons, and a balanced tree "
              "finds one item in about log n steps. Neither number depends on how fast "
              "the machine is, which is why they are the numbers to compare structures "
              "with.",
              "Sorting once and searching many times beats re-scanning the list for every "
              "query, and the gap grows with the number of searches: a scan costs n each "
              "time, and a tree costs log n."],
        strip="sort once: n log n, then log n per search",
        note="Ask how many times you will search before you choose the structure.",
        panel="one list, two costs",
        fig={"k": "bars", "args": {
            "rows": [["one scan of 1,024", 1024, "caution"],
                     ["one tree search", 10, "ok"]],
            "vmax": 1024, "unit": "",
            "note_text": "On the same axis the tree search is a sliver: 10 steps "
                         "against 1,024."}},
    ),
    ex2=dict(
        title="A thousand searches, two structures",
        intro=["The lesson gives the two costs per operation. The totals for a thousand "
               "searches are arithmetic on them."],
        rows=[["plan", "working", "steps"],
              ["scan on every search", "1,000 \u00d7 1,024", "1,024,000"],
              ["sort once", "1,024 \u00d7 10", "10,240"],
              ["then search the tree", "1,000 \u00d7 10", "10,000"],
              ["sort, then search", "10,240 + 10,000", "20,240"]],
        cols=_cols(2.2, 2.0, 1.6),
        foot="1,000 \u00d7 1,024 = 1,024,000 steps to scan every time, against "
             "10,240 + 10,000 = 20,240 to sort once and search the tree, which is about "
             "2% of the work.",
        note="1,024 items and 1,000 searches are illustrative; the costs are the "
             "lesson's.",
        panel="the two plans, on one axis",
        fig={"k": "bars", "args": {
            "rows": [["scan every time", 1024000, "caution"],
                     ["sort, then search", 20240, "ok"]],
            "vmax": 1024000, "unit": "",
            "note_text": "1,024,000 steps against 20,240: the tree plan is about 2% of "
                         "the scan."}},
    ),
    q=dict(
        text="The list holds 4,096 items. Sorting costs about n log n comparisons and a "
             "tree search about log n steps. Work out the comparisons to sort once, then "
             "the steps to find one item.",
        hint="4,096 = 2\u00b9\u00b2, so log\u2082 4,096 = 12. Comparisons = n "
             "\u00d7 log n.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["n", "4,096"], ["log\u2082 n", ""],
                   ["comparisons to sort", ""], ["steps for one search", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="12",
        panel="twelve steps and a sort",
        headline="is the tree search at 4,096 rows: 12 steps, against 49,152 "
                 "comparisons to sort the list once.",
        body=["4,096 = 2\u00b9\u00b2, so log\u2082 4,096 = 12 and the tree reaches "
              "one item in 12 steps. Sorting the same list costs about n log n = 4,096 "
              "\u00d7 12 = 49,152 comparisons.",
              "The 12 is why the sort is worth paying for when you search many times: "
              "after the 49,152, every search costs 12 instead of up to 4,096."],
        fig={"k": "bars", "args": {
            "rows": [["sort the list once", 49152, "caution"],
                     ["one tree search", 12, "ok"]],
            "vmax": 49152, "unit": "",
            "note_text": "12 steps for a search, 49,152 comparisons for the sort that "
                         "makes it possible."}},
    ),
    summary=[
        ("The base case comes first.",
         "It returns without calling itself, and the step that follows hands over a "
         "strictly smaller input."),
        ("One job per function.",
         "A function that does one thing can be tested on its own, and a failure points "
         "at one place."),
        ("The structure sets the cost.",
         "A scan costs n per query and a tree costs log n, so sorting once pays for "
         "itself as the searches pile up."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["4, 3, 2, 1 and 0", "the lesson's own recursion walk"],
              ["n log n and log n", "the lesson's cost statement"],
              ["1,024 and 1,000 searches", "illustrative, said so on the slide"],
              ["4,096, 12 and 49,152", "the question's own numbers"]],
        note="Sources: Python 3 Tutorial - Defining functions; Python 3 Tutorial - "
             "Data structures.",
    ),
)


SPECS["data-modeling"] = dict(
    objectives=[
        ("Name the entities first",
         "Students, courses and the enrolment between them come from the domain, not "
         "from the screen you will build later."),
        ("Give a many-to-many its own table",
         "A list of courses inside a student row breaks every count you will ask for."),
        ("Draw the keys on the diagram",
         "A primary key that is unique and never null, and a foreign key that promises "
         "the row it points at exists."),
    ],
    s1=dict(
        body=["Start from the kinds of thing the school talks about: a student, a course, "
              "and the enrolment that puts one on the other. Each kind becomes a table, "
              "and each attribute belongs to exactly one of them.",
              "A column that describes two things at once is the first sign the model is "
              "wrong. The enrolment is not an attribute of the student and it is not an "
              "attribute of the course, so it needs a table of its own."],
        strip="one table per kind of thing",
        note="If you cannot name the entity, you cannot name its table.",
        panel="three tables, one pair table",
        fig={"k": "steps", "args": {
            "steps": [["students", "one row per student"],
                      ["courses", "one row per course"],
                      ["enrolments", "one row per student on a course"]],
            "gate": 2}},
    ),
    ex1=dict(
        title="Three tables, and what a row means",
        intro=["The example is small on purpose: three students, two courses, and the "
               "enrolments that pair them."],
        rows=[["table", "one row is", "rows here"],
              ["students", "a student", "3"],
              ["courses", "a course", "2"],
              ["enrolments", "one pair", "4"]],
        cols=_cols(1.9, 2.0, 1.4),
        foot="Four enrolments for three students and two courses: the pair table is the "
             "only place the two meet, and one student can hold two rows in it.",
        note="Illustrative example, not the lesson's own data.",
        panel="the pairs, not the students",
        fig={"k": "bars", "args": {
            "rows": [["students", 3, "ok"], ["courses", 2, "ok"],
                     ["enrolments", 4, "ink"]],
            "vmax": 4, "unit": "",
            "note_text": "Four enrolments is a count of pairs, not a count of "
                         "students."}},
    ),
    mistake=dict(
        title="A list stored inside a row",
        body=["The shortcut is a column called courses that holds two or three names "
              "separated by commas. It fits the screen you are building today and it "
              "breaks every question you will ask tomorrow.",
              "You cannot count enrolments, you cannot add a second course without "
              "editing text, and you cannot make the course name agree with the courses "
              "table. The pair table costs one more table and answers all three."],
        chips=[("a pair table", "ok"), ("a comma list", "caution")],
        side=["One row per pair.",
              "One cell, many values."],
        panel="a list inside a row",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["one cell, two names", "no count of pairs", "no foreign key"],
            "cause": "A list stored in a column instead of a pair table.",
            "check": "Ask of every column: does this cell hold exactly one value?",
            "note_text": "The list looks tidy until the first question that has to "
                         "count."}},
    ),
    s2=dict(
        body=["A key is what makes a row a fact rather than one copy of a fact. A "
              "primary key is unique and never null; a natural key such as an email "
              "address can change, and a surrogate id does not.",
              "A foreign key is a promise that the row it points at exists. Without it "
              "the database will hold an enrolment for a course that was deleted, and "
              "nothing will complain until a report cannot add up."],
        strip="unique, never null, and drawn on the diagram",
        note="Draw the keys on the diagram, or the diagram is a sketch.",
        panel="the keys on the diagram",
        fig={"k": "steps", "args": {
            "steps": [["students", "student_id is the primary key"],
                      ["courses", "course_id is the primary key"],
                      ["enrolments", "student_id + course_id, both foreign keys"]]}},
    ),
    ex2=dict(
        title="The keys, and the rule each one carries",
        intro=["The pair table's key is the pair itself, which is also what stops the "
               "same enrolment being written twice."],
        rows=[["table", "key", "kind"],
              ["students", "student_id", "surrogate"],
              ["courses", "course_id", "surrogate"],
              ["enrolments", "student_id + course_id", "composite"]],
        cols=_cols(1.5, 2.6, 1.6),
        foot="Both surrogate keys are unique and never null. The pair table's composite "
             "key makes the same enrolment impossible to write twice, and its two parts "
             "are foreign keys, so an orphan row cannot be kept.",
        panel="one key per row",
        fig={"k": "steps", "args": {
            "steps": [["primary key", "unique and never null"],
                      ["foreign key", "points at a row that exists"],
                      ["composite key", "the pair is the fact"]],
            "gate": 2}},
    ),
    q=dict(
        text="A school has 30 students and 4 classes, and every student may join any "
             "class. Each student joins 2 classes. How many rows does the pair table "
             "hold, and how many rows does the student table hold?",
        hint="The pair table holds one row per student per class joined.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["students", "30"], ["classes", "4"],
                   ["classes per student", "2"], ["rows in the pair table", ""],
                   ["rows in the student table", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="60",
        panel="sixty pairs, one table",
        headline="is the pair table: 30 students times 2 classes each, and the student "
                 "table stays at 30 rows.",
        body=["30 \u00d7 2 = 60, so the pair table holds 60 rows and the student table "
              "holds 30. Putting the classes inside the student row would have stored a "
              "list in one cell and made the count of pairs impossible.",
              "The 4 classes are 4 rows in the courses table, whatever the number of "
              "students who join them."],
        fig={"k": "bars", "args": {
            "rows": [["students", 30, "ok"], ["classes", 4, "ok"],
                     ["enrolments", 60, "ink"]],
            "vmax": 60, "unit": "",
            "note_text": "60 pairs from 30 students and 4 classes: the pair table is "
                         "where the two meet."}},
    ),
    summary=[
        ("The domain names the tables.",
         "A student, a course and an enrolment: each is one kind of thing, and each "
         "attribute belongs to exactly one of them."),
        ("A many-to-many gets its own table.",
         "The pair table holds one row per pair, and it is the only place the two kinds "
         "of thing meet."),
        ("Keys are part of the model.",
         "A primary key is unique and never null, and a foreign key promises the row it "
         "points at exists."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["3 students, 2 courses, 4 enrolments", "illustrative, said so on the "
               "slide"],
              ["30 students, 4 classes, 2 each", "the question's own numbers"],
              ["60 rows", "30 \u00d7 2"]],
        note="Sources: PostgreSQL Documentation - Data definition.",
    ),
)

SPECS["normalization"] = dict(
    objectives=[
        ("Find the fact written twice",
         "A course name in every enrolment row is one fact stored many times, and it "
         "will drift."),
        ("Say each fact once",
         "One value per cell, and every non-key column depending on the whole key."),
        ("Pay for it with a join",
         "Splitting the table means a join to read it back, and that is the price of one "
         "source of truth."),
    ],
    s1=dict(
        body=["A course name stored in every enrolment row is one fact written four "
              "times. The day somebody fixes a typo in one row and not the others, the "
              "table holds two answers to the same question and nothing says which is "
              "right.",
              "First normal form is one value per cell: no lists inside a column. Second "
              "normal form is that every non-key column depends on the whole key, not "
              "part of it, which is what a pair table breaks when it carries the course "
              "name."],
        strip="one value per cell, and one fact per table",
        note="If a fact can be updated in two places, it will be updated in one.",
        panel="the same name, four times",
        fig={"k": "signals", "args": {
            "rows": [["course name", "4 copies", "which one is right?", "caution"],
                     ["enrolments", "4 rows", "one pair each", "ok"]],
            "note_text": "Illustrative: four enrolment rows carrying the same course "
                         "name."}},
    ),
    ex1=dict(
        title="Four rows, one fact, two versions",
        intro=["The table looks fine until you read the third row. One edit in one row "
               "made two versions of one course."],
        rows=[["row", "course_id", "course name", "teacher"],
              ["1", "C1", "Algebra I", "Hassan"],
              ["2", "C1", "Algebra I", "Hassan"],
              ["3", "C1", "Algebra 1", "Hassan"],
              ["4", "C2", "Geometry", "Fahmy"]],
        cols=_cols(0.8, 1.3, 1.9, 1.5),
        foot="Three rows say Algebra I and one says Algebra 1, so a query grouping by "
             "course name now returns two courses where the school has one.",
        note="Illustrative example, not the lesson's own data.",
        panel="one fact, two versions",
        fig={"k": "steps", "args": {
            "steps": [["one fact", "the course name"],
                      ["one place", "the courses table"],
                      ["one edit", "and nothing to drift"]]}},
    ),
    mistake=dict(
        title="Denormalising without a reason",
        body=["Duplicating a column is a real technique, and it is a guess when nobody "
              "measured the join it avoids. The cost you are trying to save is a query "
              "you have not timed.",
              "Normalise until the anomalies are gone, then measure the read, and only "
              "then copy a fact on purpose, with a note that says which query it "
              "serves."],
        chips=[("measured", "ok"), ("guessed", "caution")],
        side=["A query was timed.",
              "A feeling about speed."],
        panel="two copies, one answer",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the same name twice", "two answers", "no tie-breaker"],
            "cause": "A fact stored in two tables with no rule about which one wins.",
            "check": "Ask: can this fact be updated in two places?",
            "note_text": "Two copies are only safe when one of them is read-only and "
                         "rebuilt."}},
    ),
    s2=dict(
        body=["Splitting the table means a join to read it back. That cost is "
              "predictable: the database plans it, and the same query costs the same "
              "every time it runs.",
              "Duplicated data drifts in ways you find months later, in a report that "
              "does not add up. Write the query you need before you split the table, so "
              "you know what the join will look like."],
        strip="split first, then measure the join",
        note="Normalise until the anomalies are gone, then measure.",
        panel="what the join costs",
        fig={"k": "bars", "args": {
            "rows": [["copies, one wide table", 4, "caution"],
                     ["copies, normalised", 2, "ok"]],
            "vmax": 4, "unit": "",
            "note_text": "Illustrative: four enrolments over two courses store the "
                         "course name twice more than needed."}},
    ),
    ex2=dict(
        title="What the split saves and what it costs",
        intro=["Four enrolments over two courses, read as one wide table and as two "
               "normalised tables."],
        rows=[["measure", "one wide table", "two tables"],
              ["rows to store", "4", "2 + 4"],
              ["copies of the course name", "4", "2"],
              ["copies of the teacher", "4", "2"],
              ["joins to read it back", "none", "one"]],
        cols=_cols(2.2, 1.7, 1.5),
        foot="The wide table writes the course name and the teacher twice more than it "
             "has to; the split writes each once and pays for it with one join.",
        note="Illustrative example, not the lesson's own data.",
        panel="the copies and the join",
        fig={"k": "bars", "args": {
            "rows": [["copies, wide table", 4, "caution"],
                     ["copies, normalised", 2, "ok"]],
            "vmax": 4, "unit": "",
            "note_text": "Two copies fewer, and one join more."}},
    ),
    q=dict(
        text="A course runs 6 times with 25 enrolments each. The wide table repeats the "
             "course name in every enrolment row. How many copies of the course name are "
             "stored, and how many after normalising?",
        hint="Wide table: one copy per enrolment row. Normalised: one copy per course.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["runs", "6"],
                   ["enrolments per run", "25"], ["enrolment rows", ""],
                   ["copies, wide table", ""], ["copies, normalised", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="150",
        panel="one copy instead of 150",
        headline="is the course name copied once per enrolment: 6 runs of 25 rows, "
                 "against 6 copies after normalising.",
        body=["6 \u00d7 25 = 150 enrolment rows, so the wide table stores the course "
              "name 150 times. The normalised pair stores it once per course, which is "
              "6 times, and reads it back with a join.",
              "One edit in the courses table then reaches every one of the 150 rows, "
              "which is the whole point: there is only one place the name can be "
              "wrong."],
        fig={"k": "bars", "args": {
            "rows": [["copies, wide table", 150, "caution"],
                     ["copies, normalised", 6, "ok"]],
            "vmax": 150, "unit": "",
            "note_text": "150 copies against 6, and one edit instead of 150."}},
    ),
    summary=[
        ("A repeated fact will drift.",
         "Four enrolment rows carrying the course name became two versions of one course "
         "after a single edit."),
        ("Say each fact once.",
         "One value per cell, and every non-key column depends on the whole key, which is "
         "what the courses table gives you."),
        ("The join is the price.",
         "150 copies become 6 and one join. Measure the join before you copy a fact back "
         "on purpose."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["4 enrolment rows, 2 courses", "illustrative, said so on the slide"],
              ["6 runs of 25 enrolments", "the question's own numbers"],
              ["150 and 6", "6 \u00d7 25, and one copy per course"]],
        note="Sources: Wikipedia - Database normalization; PostgreSQL Documentation - "
             "SELECT.",
    ),
)


SPECS["normalization-3nf"] = dict(
    objectives=[
        ("Test a column against another",
         "If changing one non-key column forces a change in another, one of them belongs "
         "in a different table."),
        ("Move the dependent pair out",
         "The zip code and the city go to a table keyed by the zip, and the student row "
         "keeps only the zip."),
        ("Prove the query still answers",
         "Count the rows before and after the split: a normalisation that loses rows is a "
         "bug."),
    ],
    s1=dict(
        body=["A zip code determines a city, so a student row that stores both holds the "
              "same fact twice: once in the zip and once in the city beside it. Change "
              "the city for one zip and every student row in that zip is now wrong except "
              "the one you edited.",
              "The test is a question, not a rule to memorise: does changing this column "
              "force a change in another non-key column? If it does, one of the two "
              "belongs in another table, keyed by the one that decides."],
        strip="no non-key column depends on another",
        note="Every dependency that is not on the key belongs in another table.",
        panel="the zip carries the city",
        fig={"k": "steps", "args": {
            "steps": [["the student row", "zip and city together"],
                      ["the zip table", "one city per zip"],
                      ["the student row", "the zip only"]],
            "gate": 1}},
    ),
    ex1=dict(
        title="Six rows, three zips, one city each",
        intro=["Six students over three zip codes: the city is a fact about the zip, and "
               "the wide table writes it once per student."],
        rows=[["measure", "one wide table", "two tables"],
              ["rows", "6", "3 + 6"],
              ["copies of the city", "6", "3"],
              ["joins to read it", "none", "one"]],
        cols=_cols(2.2, 1.7, 1.5),
        foot="Six student rows over three zip codes store the city six times; the zip "
             "table stores it three times and one join puts the two back together.",
        note="Illustrative example, not the lesson's own data.",
        panel="six rows, three zips",
        fig={"k": "bars", "args": {
            "rows": [["wide table", 6, "caution"],
                     ["zip table", 3, "ok"]],
            "vmax": 6, "unit": "",
            "note_text": "Three copies instead of six, and one join more."}},
    ),
    mistake=dict(
        title="A column that answers to a column",
        body=["The third normal form question sounds abstract until you write two rows "
              "side by side: same zip, two different cities. One of them is wrong and the "
              "table has no way to say which.",
              "Splitting the pair costs a join and removes the disagreement entirely. The "
              "zip decides the city in exactly one place, and a wrong city is then wrong "
              "for every student in that zip, which is what you want to find."],
        chips=[("the zip decides", "ok"), ("the row decides", "caution")],
        side=["One city per zip.",
              "Two cities per zip."],
        panel="a column on a column",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["two cities, one zip", "no tie-breaker", "one is wrong"],
            "cause": "A non-key column depending on another non-key column.",
            "check": "Ask: does changing this column force a change in that one?",
            "note_text": "The question is about the data, not about the table's size."}},
    ),
    s2=dict(
        body=["After the split the same question needs a join, and the row count is the "
              "proof that nothing was lost. Six rows before the split and six rows back "
              "through the join is the check, and five is a bug.",
              "Write the question as a query first, then design the tables that answer "
              "it. The other order produces tables that are tidy and nobody queries."],
        strip="count the rows before and after",
        note="A normalisation that loses rows is a bug, not a design.",
        panel="the join puts the rows back",
        fig={"k": "bars", "args": {
            "rows": [["before the split", 6, "ink"],
                     ["after the join", 6, "ok"]],
            "vmax": 6, "unit": "",
            "note_text": "The same six rows come back through the join."}},
    ),
    ex2=dict(
        title="The same answer, read two ways",
        intro=["The question is the list of students with their city. The split changes "
               "how it is read, not what it returns."],
        rows=[["check", "before", "after"],
              ["rows in the answer", "6", "6"],
              ["tables read", "1", "2"],
              ["joins", "0", "1"],
              ["places the city lives", "6", "3"]],
        cols=_cols(2.2, 1.7, 1.5),
        foot="Six rows before and six rows after: the row count is the proof the split "
             "kept the data, and the join is the price of one place for the city.",
        note="Illustrative example, not the lesson's own data.",
        panel="one answer, two reads",
        fig={"k": "steps", "args": {
            "steps": [["students", "student_id, zip"],
                      ["zips", "zip is the key, city beside it"],
                      ["the query", "join on zip, count the rows"]]}},
    ),
    q=dict(
        text="A student table holds 240 rows over 12 zip codes, and each zip has exactly "
             "one city. How many copies of a city name does the wide table hold, and how "
             "many does the zip table hold?",
        hint="Wide table: one copy per student row. Zip table: one copy per zip code.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["student rows", "240"],
                   ["zip codes", "12"], ["copies, wide table", ""],
                   ["copies, zip table", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="240",
        panel="240 copies, or 12",
        headline="is the city stored once per student row: 240 rows over 12 zip codes, "
                 "against 12 copies in the zip table.",
        body=["The wide table writes the city 240 times, once beside every student. The "
              "zip table writes it 12 times, once per zip, and a join on the zip code "
              "puts the two back together.",
              "The row count is the check that the split is safe: 240 students before, "
              "240 rows after the join. If it comes back with fewer, the split is the "
              "bug."],
        fig={"k": "bars", "args": {
            "rows": [["wide table", 240, "caution"],
                     ["zip table", 12, "ok"]],
            "vmax": 240, "unit": "",
            "note_text": "240 copies against 12, and one join instead of none."}},
    ),
    summary=[
        ("A column can depend on a column.",
         "If changing one non-key column forces a change in another, one of them belongs "
         "in a different table."),
        ("The deciding column becomes the key.",
         "The zip code keys the zip table, and the student row keeps only the zip."),
        ("Count the rows to prove the split.",
         "240 before and 240 after the join is the check. A normalisation that loses rows "
         "is a bug."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["6 students, 3 zips", "illustrative, said so on the slide"],
              ["240 rows, 12 zip codes", "the question's own numbers"],
              ["240 and 12 copies", "one copy per student row, one per zip"]],
        note="Sources: Wikipedia - Database normalization; PostgreSQL Documentation - "
             "SELECT.",
    ),
)

SPECS["db-design"] = dict(
    objectives=[
        ("Say the relationship both ways",
         "One student has many enrolments, and each enrolment one student. The many side "
         "carries the key."),
        ("Put the key on the many side",
         "A many-to-many needs a table in between, and a nullable foreign key is a "
         "relationship that exists only sometimes."),
        ("Let the database refuse bad rows",
         "A unique constraint rejects the second duplicate whatever program wrote it, and "
         "a rule in code alone has exceptions."),
    ],
    s1=dict(
        body=["Write the relationship in both directions before you create a table: one "
              "student has many enrolments, and each enrolment has one student. The "
              "second sentence is the one that decides where the foreign key goes.",
              "A nullable foreign key is a design smell rather than a shortcut: it says "
              "the relationship exists sometimes, which is usually a different kind of "
              "thing that deserves its own row."],
        strip="one-to-many puts the key on the many side",
        note="Say the relationship out loud in both directions before you draw it.",
        panel="both directions, out loud",
        fig={"k": "steps", "args": {
            "steps": [["one student", "many enrolments"],
                      ["one enrolment", "one student, one course"],
                      ["many to many", "a table in between"]],
            "gate": 1}},
    ),
    ex1=dict(
        title="The same relationship, read both ways",
        intro=["The example is three students on two courses: the pair table carries both "
               "foreign keys, so neither side stores a list."],
        rows=[["relationship", "one way", "the other way"],
              ["student to enrolment", "one to many", "one student"],
              ["course to enrolment", "one to many", "one course"]],
        cols=_cols(1.9, 1.6, 1.9),
        foot="Both keys sit on the many side, which is the enrolment row: student_id and "
             "course_id. Nothing in the students table mentions a course.",
        note="Illustrative example, not the lesson's own data.",
        panel="the keys on the many side",
        fig={"k": "bars", "args": {
            "rows": [["students", 3, "ok"], ["courses", 2, "ok"],
                     ["enrolments", 4, "ink"]],
            "vmax": 4, "unit": "",
            "note_text": "Four enrolment rows carry both keys; the students table carries "
                         "none."}},
    ),
    mistake=dict(
        title="A relationship that exists sometimes",
        body=["A nullable student_id on the enrolment row means an enrolment can belong "
              "to nobody. The query that counts enrolments per student then has to decide "
              "what to do with the orphans, and every later reader has to make the same "
              "decision again.",
              "If an enrolment can exist without a student, it is not an enrolment. Model "
              "the other thing, give it a name, and let the foreign key be required."],
        chips=[("required", "ok"), ("sometimes null", "caution")],
        side=["Every row has one.",
              "Some rows have none."],
        panel="the orphan rows",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the key is null", "no row to point at", "a half pair"],
            "cause": "A nullable foreign key: the relationship holds only sometimes.",
            "check": "Ask: does every row have this relationship, or only some?",
            "note_text": "A required key makes the orphan row impossible to write."}},
    ),
    s2=dict(
        body=["A constraint is the only rule every writer obeys: the script, the manual "
              "edit and the service that will be written next year. A rule in application "
              "code holds for the code paths you remembered.",
              "Check that the constraint fires by inserting a duplicate on purpose and "
              "watching it fail. An untested constraint is a comment."],
        strip="let the database refuse the row",
        note="A rule that lives only in code is a rule with exceptions.",
        panel="the rule every writer obeys",
        fig={"k": "steps", "args": {
            "steps": [["the script", "goes through the database"],
                      ["the manual edit", "goes through the database"],
                      ["the next service", "goes through the database"]],
            "gate": 2}},
    ),
    ex2=dict(
        title="Four constraints, and the row each refuses",
        intro=["Each one is checked on insert, so the rule holds whoever writes."],
        rows=[["constraint", "refuses", "test it"],
              ["primary key", "a second same id", "insert it"],
              ["unique", "a second same email", "insert it"],
              ["foreign key", "an orphan row", "insert it"],
              ["not null", "a row with no value", "insert it"]],
        cols=_cols(1.7, 2.3, 1.4),
        foot="Inserting the bad row on purpose is the test: a constraint nobody has seen "
             "fail is a constraint you are trusting without evidence.",
        panel="the constraint and its test",
        fig={"k": "steps", "args": {
            "steps": [["insert a duplicate", "watch the database refuse it"],
                      ["insert an orphan", "watch the database refuse it"]]}},
    ),
    q=dict(
        text="A students table holds 500 rows and a unique constraint is about to be "
             "added to the email column. Three email addresses appear twice. How many "
             "rows have to be fixed before the constraint can be created?",
        hint="The constraint refuses the second row of each pair, not the first.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["rows", "500"],
                   ["emails appearing twice", "3"], ["rows to fix", ""],
                   ["rows left", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="3",
        panel="three rows, one per pair",
        headline="have to be fixed: each pair has one row the constraint will refuse, and "
                 "the other 497 rows are already unique.",
        body=["Three emails appear twice, so each pair holds one row the constraint "
              "refuses: 3 rows to fix, and 500 - 3 = 497 that already pass.",
              "The fix is a decision, not a delete: merge the pair, rename one, or give "
              "one a null the constraint allows only if the column is nullable. Whatever "
              "you choose, the database will then refuse the next duplicate for you."],
        fig={"k": "bars", "args": {
            "rows": [["rows that pass", 497, "ok"], ["rows to fix", 3, "caution"]],
            "vmax": 500, "unit": "",
            "note_text": "Three rows out of 500 stand between the table and the "
                         "constraint."}},
    ),
    summary=[
        ("Cardinality decides the shape.",
         "One student, many enrolments; each enrolment, one student. The key sits on the "
         "many side."),
        ("A many-to-many needs a table.",
         "The pair table carries both foreign keys, and neither side stores a list."),
        ("Constraints are the rules that hold.",
         "A unique constraint refuses the second duplicate whoever writes it, so test it "
         "by inserting one."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["3 students, 2 courses, 4 enrolments", "illustrative, said so on the "
               "slide"],
              ["500 rows, 3 duplicate emails", "the question's own numbers"],
              ["3 and 497", "one row per pair, and 500 - 3"]],
        note="Sources: PostgreSQL Documentation - Data definition; PostgreSQL "
             "Documentation - Constraints.",
    ),
)


SPECS["db-keys"] = dict(
    objectives=[
        ("Name the row you mean",
         "A primary key is unique and never null, which is what lets the database "
         "point at exactly one row."),
        ("Point at another table's row",
         "A foreign key holds another table's primary key, so the relationship is "
         "enforced by the database instead of remembered by people."),
        ("Decide what a delete does",
         "Deleting a parent row with children is a decision: refuse, cascade or set "
         "null. Refusing is the default."),
    ],
    s1=dict(
        body=["A primary key must be unique and never null: it is how the database "
              "knows which row you mean. Two rows cannot share it, and a row cannot "
              "leave it empty.",
              "ENROLLMENTS carries two foreign keys plus the term, so its primary key "
              "is the three columns together: one student in one class in one term. "
              "The same student may enrol again, in another class or another term."],
        strip="one column names the row, another points at a row",
        note="A table whose rows have no key cannot be updated safely.",
        panel="two roles in one model",
        fig={"k": "signals", "args": {
            "rows": [["students", "student_id", "which student?", "ok"],
                     ["classes", "class_id", "which class?", "ok"],
                     ["enrollments", "three columns", "which enrolment?", "caution"]],
            "note_text": "The first two keys name a row; the third is made of two "
                         "foreign keys and a term."}},
    ),
    ex1=dict(
        title="Every table needs a name for its rows",
        intro=["Three tables, and each one has a column set that identifies a row and "
               "nothing else."],
        rows=[["table", "the key", "what it identifies"],
              ["students", "student_id", "one student"],
              ["classes", "class_id", "one class"],
              ["enrollments", "three columns", "one enrolment"]],
        cols=_cols(1.7, 1.9, 1.9),
        foot="In ENROLLMENTS the key is student_id, class_id and term together: one "
             "student in one class in one term. student_id and class_id are foreign "
             "keys there, pointing at the other two tables.",
        note="The three tables are the lesson's own model.",
        panel="the key of each table",
        fig={"k": "steps", "args": {
            "steps": [["students", "student_id names a student"],
                      ["classes", "class_id names a class"],
                      ["enrollments", "three columns name an enrolment"]],
            "note_text": "Each key answers one question: which row is this?"}},
    ),
    mistake=dict(
        title="A key that is one column short",
        body=["Take only student_id and class_id as the key of ENROLLMENTS and the "
              "table accepts the same student in the same class twice, in two terms. "
              "The rows are different and the key says they are the same.",
              "The key is the whole sentence: one student, in one class, in one term. "
              "Drop the term and the sentence loses its time."],
        chips=[("two columns", "caution"), ("three columns", "ok")],
        side=["The key that refuses the second term.",
              "The key that allows it."],
        panel="what the key lets in",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["same student", "same class", "two terms"],
            "cause": "A key that leaves out the term, so the second term looks like a "
                     "duplicate.",
            "check": "Say the key out loud: one student in one class in one term?",
            "note_text": "A key is the sentence that describes exactly one row."}},
    ),
    s2=dict(
        body=["A foreign key stops a student row from pointing at a class that does "
              "not exist: the database refuses the insert, and the relationship stays "
              "true in the data.",
              "Deleting a parent row that has children needs a decision: refuse, "
              "cascade or set null. The default is refuse, and that is usually right, "
              "because a cascade deletes rows nobody named."],
        strip="without the foreign key, a relationship is an intention",
        note="A foreign key is a promise the database can check on every write.",
        panel="what a delete does",
        fig={"k": "steps", "args": {
            "steps": [["insert a child", "the parent must exist"],
                      ["delete a parent", "refused by default"],
                      ["or cascade", "the children go too"],
                      ["or set null", "the child stays, its key empties"]],
            "note_text": "Refuse is the default because it is the only option that "
                         "deletes nothing you did not name."}},
    ),
    ex2=dict(
        title="The foreign key refuses what does not fit",
        intro=["A term's import of 120 enrolment rows, checked on the way in. The "
               "counts are illustrative; the refusals are the lesson's point."],
        rows=[["what the row names", "outcome", "rows"],
              ["a student and a class", "accepted", "105"],
              ["a class that is missing", "refused", "12"],
              ["a student that is missing", "refused", "3"]],
        cols=_cols(2.2, 1.4, 1.2),
        foot="15 of the 120 rows never landed: the class_id or the student_id they "
             "named had no parent row, so the foreign key refused them at insert time.",
        note="Illustrative counts; the refusal rule is the lesson's.",
        panel="what the key refused",
        fig={"k": "bars", "args": {
            "rows": [["accepted", 105, "ok"], ["missing class", 12, "caution"],
                     ["missing student", 3, "caution"]],
            "vmax": 120, "unit": "",
            "note_text": "105 of 120 rows landed; 15 named a parent that is not there."}},
    ),
    q=dict(
        text="An enrolments table holds 300 rows. An insert brings 8: 2 name a missing "
             "class_id, 1 repeats a student already in that class, 5 are new. How many "
             "rows afterwards, and which key refused what?",
        hint="One refusal is about a missing parent row, the other is about a key that "
             "already exists.",
        work_title="work it out here",
        work_rows=[["the insert", "your answer"],
                   ["rows in the table", "300"],
                   ["new rows offered", "8"],
                   ["missing class", ""],
                   ["already enrolled", ""],
                   ["rows afterwards", ""]],
        work_cols=_cols(2.0, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="305",
        panel="five new rows",
        headline="land: 2 rows point at a class that does not exist and 1 repeats a key "
                 "the table already holds.",
        body=["The foreign key on class_id refused the 2 rows whose parent is missing, "
              "and the primary key of student_id, class_id and term refused the row that "
              "was already enrolled. 300 plus 5 is 305.",
              "Both refusals happen at insert time, before any other row sees the data. "
              "A check in the application would have to be remembered on every write; "
              "the keys do not forget."],
        fig={"k": "bars", "args": {
            "rows": [["rows before", 300, "ink"], ["new rows", 8, "ok"],
                     ["landed", 5, "ok"], ["rows afterwards", 305, "ink"]],
            "vmax": 305, "unit": "",
            "note_text": "300 rows, 8 offered, 5 landed, 305 afterwards."}},
    ),
    summary=[
        ("A primary key names one row.",
         "Unique and never null, so the database can point at exactly one row; a "
         "composite key is several columns acting as one name."),
        ("A foreign key makes a relationship a fact.",
         "It holds another table's primary key and refuses a child whose parent does "
         "not exist."),
        ("A delete with children is a decision.",
         "Refuse, cascade or set null: refuse is the default, and cascade deletes rows "
         "nobody named."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["120, 105, 12 and 3", "illustrative import counts"],
              ["300, 8, 5 and 305", "the question's own counts"],
              ["refuse, cascade, set null", "PostgreSQL ON DELETE options"]],
        note="Sources: PostgreSQL Documentation - Constraints and CREATE TABLE.",
    ),
)


SPECS["db-views"] = dict(
    objectives=[
        ("A view saves the question",
         "It stores a SELECT, and the clauses run again every time you read it, so the "
         "rows are always current."),
        ("A materialized view stores the answer",
         "Reading it is fast and the rows are stale until someone refreshes it, which "
         "is a different trade."),
        ("A trigger is code nobody called",
         "It fires with the event, it can be disabled, and a constraint cannot, so the "
         "rule you rely on should be the constraint."),
    ],
    s1=dict(
        body=["A view is a stored SELECT: the definition is saved, the rows are not. "
              "Every read runs the clauses again on the current data, so a view cannot "
              "be out of date.",
              "A materialized view stores the result instead: reading it is fast, and "
              "it is stale until someone refreshes it. That is the trade: speed for "
              "freshness."],
        strip="a view saves typing, not computing",
        note="If a read is slow, ask whether the work is the query or the rows.",
        panel="a saved question",
        fig={"k": "steps", "args": {
            "steps": [["CREATE VIEW", "the query is stored"],
                      ["SELECT from it", "the query runs again"],
                      ["the rows", "whatever is there now"]],
            "note_text": "The view holds the question; the table holds the answer."}},
    ),
    ex1=dict(
        title="Stored, re-run, or refreshed",
        intro=["Three things you can read, and what each one does with the clauses."],
        rows=[["what you read", "the clauses run", "how fresh"],
              ["a view", "every read", "current rows"],
              ["a materialized view", "on REFRESH", "stale since then"],
              ["a table", "never", "as written"]],
        cols=_cols(1.9, 1.7, 1.9),
        foot="A view costs the query on every read; a materialized view costs a refresh "
             "and hides everything written since it; a table costs a write for every "
             "change and never runs a query you did not send.",
        note="The three rows are the three objects, not three speeds.",
        panel="stored or re-run",
        fig={"k": "signals", "args": {
            "rows": [["a view", "every read", "current?", "ok"],
                     ["materialized", "on REFRESH", "stale?", "caution"],
                     ["a table", "never", "as written", "ink"]],
            "note_text": "Same rows, three different answers to when the work happens."}},
    ),
    mistake=dict(
        title="A view read as a cache",
        body=["A view that returned the right rows yesterday returns the right rows "
              "today, because it re-runs. Reading a slow report and deciding the numbers "
              "are frozen is the mistake: nothing was stored.",
              "The cached thing is the materialized view, and it says so in its name. If "
              "the numbers look old, look for a REFRESH in the job list, not for a bug "
              "in the query."],
        chips=[("a view", "ok"), ("materialized", "caution")],
        side=["Re-runs on every read.",
              "Stores until someone refreshes."],
        panel="where the rows come from",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["fast yesterday", "wrong today", "same query"],
            "cause": "A materialized view nobody refreshed, read as if it were live.",
            "check": "Read the definition: does it store the rows or re-run them?",
            "note_text": "A view cannot be stale; a materialized view is stale by "
                         "default."}},
    ),
    s2=dict(
        body=["The trigger fires with the INSERT, UPDATE or DELETE, and its timing and "
              "condition decide what the row becomes: BEFORE can change the row, AFTER "
              "sees it already written.",
              "A constraint is part of the table and cannot be skipped. A trigger is "
              "code: it can be disabled, and then the rule it guarded is gone. A "
              "trigger that writes to a second table runs inside the same transaction, "
              "so a failure undoes both writes."],
        strip="a constraint cannot be skipped, a trigger can",
        note="Write the rule as a constraint whenever the rule can be one.",
        panel="what fires with the event",
        fig={"k": "steps", "args": {
            "steps": [["INSERT", "the row arrives"],
                      ["BEFORE", "the row can still change"],
                      ["the row is written", "inside the transaction"],
                      ["AFTER", "code runs on the new row"],
                      ["COMMIT", "both writes land, or neither"]],
            "gate": 3}},
    ),
    ex2=dict(
        title="Timing decides what the trigger can see",
        intro=["The same trigger body does different work at BEFORE and at AFTER."],
        rows=[["event", "timing", "what it can change"],
              ["INSERT", "BEFORE / AFTER", "the row arriving"],
              ["UPDATE", "BEFORE / AFTER", "the old and new row"],
              ["DELETE", "BEFORE / AFTER", "the row leaving"],
              ["TRUNCATE", "BEFORE only", "no row at a time"]],
        cols=_cols(1.5, 1.8, 2.0),
        foot="A BEFORE trigger can rewrite the row before it is stored; an AFTER trigger "
             "can only react to what was stored. Neither runs if it is disabled, and a "
             "constraint has no such switch.",
        note="Timing and the disable switch are the lesson's; the table is its shape.",
        panel="before, after, or never",
        fig={"k": "signals", "args": {
            "rows": [["a constraint", "always", "can it be skipped?", "ok"],
                     ["a trigger", "if enabled", "can it be skipped?", "caution"],
                     ["a view", "on read", "does it write?", "ink"]],
            "note_text": "Only one of the three runs whether or not anyone remembers it."}},
    ),
    q=dict(
        text="An UPDATE touches 40 line rows, and an AFTER trigger on lines rewrites "
             "orders.total each time: 40 writes. Row 31 fails a check. How many "
             "rewrites survive, and what happens to the UPDATE?",
        hint="A trigger runs inside the same transaction as the statement that fired it.",
        work_title="work it out here",
        work_rows=[["question", "your answer"],
                   ["lines updated", "40"],
                   ["trigger writes", ""],
                   ["the failing row", "row 31"],
                   ["writes that survive", ""],
                   ["the UPDATE itself", ""]],
        work_cols=_cols(2.1, 1.7),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="0",
        panel="no rewrites survive",
        headline="None survive: the UPDATE is rolled back with them, because the "
                 "trigger ran inside the same transaction.",
        body=["All 40 rewrites belong to one transaction. Row 31 fails, the statement "
              "fails, and the transaction rolls back, so none of the 40 totals is "
              "stored and the orders table is exactly as it was.",
              "That is the useful part of the coupling: a second write that fails "
              "cannot leave the first one counted. It is also the cost: a trigger makes "
              "every write to the lines table pay for the orders table."],
        fig={"k": "bars", "args": {
            "rows": [["lines touched", 40, "ink"], ["trigger writes", 40, "ok"],
                     ["writes committed", 0, "caution"]],
            "vmax": 40, "unit": "",
            "note_text": "40 lines, 40 writes, 0 committed: one transaction, one "
                         "rollback."}},
    ),
    summary=[
        ("A view re-runs, a materialized view stores.",
         "One is always current and pays the query on every read; the other is fast and "
         "stale until a REFRESH."),
        ("A trigger is code with a timing.",
         "BEFORE can change the row, AFTER reacts to it, and both run inside the "
         "transaction that fired them."),
        ("Prefer the constraint.",
         "A constraint cannot be disabled; a trigger can, and then the rule it guarded "
         "is silently gone."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["40 lines, 40 writes, 0 committed", "the question's own counts"],
              ["BEFORE / AFTER", "PostgreSQL trigger timing"],
              ["REFRESH", "PostgreSQL materialized views"]],
        note="Sources: PostgreSQL Documentation - CREATE VIEW, CREATE TRIGGER.",
    ),
)

_MON = [118, 121, 119, 124, 122, 120, 305, 123, 119, 121]
_MON_MEAN = round(sum(_MON) / len(_MON), 1)
_MON_SORT = sorted(_MON)
_MON_MEDIAN = (_MON_SORT[4] + _MON_SORT[5]) / 2.0

SPECS["db-security"] = dict(
    objectives=[
        ("Grant what the job needs",
         "Each role gets the privileges its work requires and nothing else, so a bug "
         "cannot reach a table the job never touches."),
        ("The app is not the owner",
         "The application connects with its own role, because an owner's privileges "
         "turn one bug into one dropped table."),
        ("Close the door before the lock",
         "The network, the port and the connection come before privileges: a database "
         "reachable from the internet has nothing left to defend."),
    ],
    s1=dict(
        body=["The teacher updates grades but never reads the audit table; the student "
              "reads the student table and nothing else. Each role is written down as a "
              "grant, so the rule survives the person who wrote it.",
              "The application should connect with its own role, not the owner's: then a "
              "bug in the app cannot drop a table, because that role was never given "
              "the right to."],
        strip="grant what the job needs, deny the rest by default",
        note="A privilege you did not need is only noticed when it leaks.",
        panel="three roles, three tables",
        fig={"k": "signals", "args": {
            "rows": [["teacher", "grades only", "can it read audit?", "ok"],
                     ["student", "students only", "can it write?", "ok"],
                     ["the app", "its own role", "is it the owner?", "caution"]],
            "note_text": "The default is no: a role that was not granted a table cannot "
                         "see it."}},
    ),
    ex1=dict(
        title="Written down as grants",
        intro=["Four grants cover the whole application, and the audit table has none "
               "of them."],
        rows=[["role", "table", "allowed"],
              ["teacher", "grades", "SELECT, UPDATE"],
              ["student", "students", "SELECT"],
              ["the app", "orders", "SELECT, INSERT"],
              ["the app", "audit", "nothing"]],
        cols=_cols(1.5, 1.5, 2.2),
        foot="The audit table has no grant at all, which is the point: a role reaches a "
             "table because someone granted it, never because the table is there.",
        note="The grants are the lesson's shape; the role names are examples.",
        panel="who may touch what",
        fig={"k": "steps", "args": {
            "steps": [["teacher", "grades, read and write"],
                      ["student", "their own row, read"],
                      ["the app", "orders, no audit"]],
            "note_text": "Each row of the table is one line of the rule."}},
    ),
    mistake=dict(
        title="The application connects as the owner",
        body=["It works, and it works with every privilege the database has. The day a "
              "query is built from the wrong string, that bug runs with the owner's "
              "rights, and the owner can drop the table.",
              "The fix costs one CREATE ROLE and a handful of grants: the application "
              "gets exactly the tables it uses, and a mistake becomes a permission "
              "error instead of a lost table."],
        chips=[("the owner", "caution"), ("its own role", "ok")],
        side=["Can drop the table.",
              "Can only do its job."],
        panel="who the app logs in as",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["one bug", "one drop", "no undo"],
            "cause": "The application connects with the owner's role, so it holds the "
                     "owner's privileges.",
            "check": "Does the app's role own any table? It should own none.",
            "note_text": "Least privilege is what turns a bug into an error message."}},
    ),
    s2=dict(
        body=["Before privileges come the network, the port and the connection itself. A "
              "database reachable from the internet loses the argument about "
              "privileges: the first thing to fix is the door, not the lock.",
              "Row-level security goes one step further: the same table returns "
              "different rows to different roles, so the teacher sees their classes and "
              "the student sees one row."],
        strip="a database open to the internet has nothing left to defend",
        note="Fix the door first: privileges on a reachable database are a formality.",
        panel="the order to fix it in",
        fig={"k": "steps", "args": {
            "steps": [["the port", "not reachable from outside"],
                      ["the network", "the app's hosts only"],
                      ["the connection", "TLS and its own role"],
                      ["the privileges", "least per role"],
                      ["the rows", "row-level security"]],
            "gate": 1}},
    ),
    ex2=dict(
        title="The same table, different rows",
        intro=["Row-level security keeps one table and filters it per role, so the rule "
               "lives in the database instead of in every query."],
        rows=[["role", "which rows it gets", "where the rule is"],
              ["teacher", "the classes they teach", "a policy"],
              ["student", "their own row", "a policy"],
              ["the app", "its user's rows", "a policy + role"]],
        cols=_cols(1.5, 2.2, 2.0),
        foot="Without row-level security the filter is a WHERE clause that every query "
             "has to remember. With it, a query that forgets the clause returns fewer "
             "rows, not more.",
        note="The roles are examples; the mechanism is the lesson's.",
        panel="one table, three views",
        fig={"k": "signals", "args": {
            "rows": [["teacher", "their classes", "which rows?", "ok"],
                     ["student", "their own row", "which rows?", "ok"],
                     ["the app", "its user's rows", "which rows?", "caution"]],
            "note_text": "One table, and the policy decides which rows each role sees."}},
    ),
    q=dict(
        text="An app role needs to read orders, add rows to order_lines, and nothing "
             "else. How many grants does it need, and what does a query on the audit "
             "table do?",
        hint="A grant names one table and one kind of work.",
        work_title="work it out here",
        work_rows=[["the work", "your answer"],
                   ["tables the app uses", ""],
                   ["kinds of work", ""],
                   ["grants needed", ""],
                   ["a query on audit", ""]],
        work_cols=_cols(2.0, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="2",
        panel="two grants",
        headline="2 grants, and the audit query fails: the role was never granted that "
                 "table.",
        body=["One grant for SELECT on orders and one for INSERT on order_lines. The "
              "audit table needs no grant to deny it, because the default is already "
              "no.",
              "That is the whole shape of least privilege: the list of what a role may "
              "do is short enough to read, and everything not on the list fails "
              "loudly."],
        fig={"k": "bars", "args": {
            "rows": [["grants written", 2, "ok"], ["tables reached", 2, "ok"],
                     ["audit grants", 0, "caution"]],
            "vmax": 3, "unit": "",
            "note_text": "Two grants, two tables, and nothing on audit."}},
    ),
    summary=[
        ("Grant the job, deny the rest.",
         "A role reaches a table because someone granted it; everything else fails at "
         "the database, not in the application."),
        ("The application is not the owner.",
         "Its own role turns a bug into a permission error instead of a dropped table."),
        ("The door comes before the lock.",
         "Network and connection first, then privileges, then row-level security for "
         "which rows a role may see."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["4 grants, 4 tables", "the lesson's own example"],
              ["2 grants", "the question's own counts"],
              ["SELECT, INSERT, UPDATE", "PostgreSQL GRANT privileges"]],
        note="Sources: PostgreSQL Documentation - GRANT, Row Security Policies.",
    ),
)


SPECS["db-monitoring"] = dict(
    objectives=[
        ("Read a series, not a reading",
         "One slow minute is not an incident: the shape of the series is what tells you "
         "whether something changed."),
        ("Use p95, not the average",
         "One slow query in a hundred disappears inside an average and stands out at "
         "the ninety-fifth percentile."),
        ("Test the restore",
         "RPO is how much data you may lose and RTO is how long you may stay down; only "
         "a timed restore proves either number."),
    ],
    s1=dict(
        body=["Four numbers cover most of it: latency, error rate, open connections and "
              "free disk. Watching them as a series tells you what is normal, and a "
              "threshold only means something against that normal.",
              "Use p95 rather than the average: one slow query per hundred hides "
              "completely inside an average, and it is the one your users remember."],
        strip="an alert that fires every day is not an alert",
        note="A threshold without a baseline is a guess with a number on it.",
        panel="the four numbers",
        fig={"k": "signals", "args": {
            "rows": [["latency", "120 ms", "how slow?", "ok"],
                     ["errors", "0.4 %", "how often?", "ok"],
                     ["disk", "18 %", "free space?", "caution"]],
            "note_text": "Four numbers, one page: latency, errors, connections, disk."}},
    ),
    ex1=dict(
        title="Ten minutes, one spike",
        intro=["An illustrative series of ten minutes at about 120 ms, with one minute "
               "at 305 ms. The shape is the lesson's; the values are examples."],
        rows=[["minute", "latency", "over 300 ms"],
              ["1 to 6", "118 to 124 ms", "no"],
              ["7", "305 ms", "yes"],
              ["8 to 10", "119 to 123 ms", "no"]],
        cols=_cols(1.3, 2.2, 1.7),
        foot="The mean of the ten minutes is 139.2 ms and the median is 121 ms: the "
             "median describes the normal minute, the mean is pulled by the one spike.",
        note="Illustrative series; the spike and the two statistics are the lesson's "
             "point.",
        panel="ten minutes, one spike",
        fig={"k": "markers", "args": {
            "values": _MON, "median": _MON_MEDIAN, "vmax": 320,
            "note_text": "Median 121 ms. The mean is 139.2 ms: one spike moves the "
                         "mean and not the median."}},
    ),
    mistake=dict(
        title="The average hides the slow query",
        body=["A page that takes 90 ms for 95 requests and 900 ms for 5 has an average "
              "of 130.5 ms, which looks healthy. The five users waited 900 ms.",
              "p95 answers a different question: 95 of 100 requests were faster than "
              "this. When the average and p95 disagree, the average is describing a "
              "request nobody made."],
        chips=[("the average", "caution"), ("p95", "ok")],
        side=["One number for all 100.",
              "The slow tail, named."],
        panel="which number to watch",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["average 130 ms", "five users 900 ms", "dashboard green"],
            "cause": "An average over a tail: 5 of 100 requests are ten times slower and "
                     "vanish into it.",
            "check": "Ask what p95 is. If it is far above the mean, the mean is hiding "
                     "someone.",
            "note_text": "Watch the percentile your users feel, not the middle."}},
    ),
    s2=dict(
        body=["RPO is how much data you may lose; RTO is how long you may stay down. "
              "Both are promises, and both need a test: a backup nobody restored is a "
              "file, not a plan.",
              "A base backup plus the archived write-ahead log lets you restore to a "
              "chosen moment, not only to last night. Restore into a separate server on "
              "a schedule and time it: the number you measure is your real RTO."],
        strip="restoring is the test, copying is not",
        note="Time the restore, not the backup: the restore is what the outage waits on.",
        panel="the chain that must hold",
        fig={"k": "steps", "args": {
            "steps": [["the base backup", "one full copy"],
                      ["the write-ahead log", "every change since"],
                      ["a test server", "restore into it"],
                      ["the clock", "your real RTO"],
                      ["the gap", "your real RPO"]],
            "gate": 3}},
    ),
    ex2=dict(
        title="Two promises, measured",
        intro=["Targets written down, and what the last test measured."],
        rows=[["promise", "target", "measured"],
              ["RPO, data lost", "5 min", "2 min"],
              ["RTO, time down", "30 min", "41 min"],
              ["restore tested", "monthly", "once, in March"]],
        cols=_cols(1.8, 1.4, 2.0),
        foot="The RPO held and the RTO did not: 41 minutes against a 30 minute promise. "
             "The third row is the one that decides whether the first two are real.",
        note="Illustrative measurements; the two definitions are the lesson's.",
        panel="the promise and the measurement",
        fig={"k": "bars", "args": {
            "rows": [["RPO target", 5, "ok"], ["RPO measured", 2, "ok"],
                     ["RTO target", 30, "ink"], ["RTO measured", 41, "caution"]],
            "vmax": 45, "unit": " min",
            "note_text": "Minutes: the RPO beat its target, the RTO missed it by 11."}},
    ),
    q=dict(
        text="A hundred requests: 95 of them take 90 ms and 5 take 900 ms. What is the "
             "average, and what is p95?",
        hint="p95 is the value 95 of the 100 requests came in under.",
        work_title="work it out here",
        work_rows=[["the numbers", "your answer"],
                   ["fast requests", "95 at 90 ms"],
                   ["slow requests", "5 at 900 ms"],
                   ["the total time", ""],
                   ["the average", ""],
                   ["p95", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="900",
        panel="milliseconds at p95",
        headline="against an average of 130.5 ms: the mean says the page is fast and p95 "
                 "says who waited.",
        body=["95 times 90 ms is 8,550 ms, 5 times 900 ms is 4,500 ms, and 13,050 ms "
              "over 100 requests is 130.5 ms. p95 is 900 ms, because 95 of the 100 came "
              "in under it.",
              "Both numbers are true. The average answers what a request costs the "
              "server; p95 answers what the slowest twentieth of users experience."],
        fig={"k": "bars", "args": {
            "rows": [["the average", 130.5, "ok"], ["p95", 900, "caution"]],
            "vmax": 900, "unit": " ms",
            "note_text": "130.5 ms on average, 900 ms at p95: the same hundred requests."}},
    ),
    summary=[
        ("Watch the series, not the reading.",
         "A baseline turns a number into a signal; without one a threshold is a guess."),
        ("p95 answers what users feel.",
         "The average hides the slow tail, and the tail is what people remember."),
        ("RPO and RTO are promises until tested.",
         "A restore into a separate server, timed on a schedule, is the only proof that "
         "either one holds."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["118 to 124, and 305", "an illustrative ten-minute series"],
              ["139.2 ms and 121 ms", "computed from those ten values"],
              ["90 ms, 900 ms, 130.5 ms", "the question's own arithmetic"],
              ["RPO and RTO", "PostgreSQL continuous archiving"]],
        note="Sources: PostgreSQL Documentation - pg_stat_statements, Continuous "
             "Archiving and Point-in-Time Recovery.",
    ),
)

_DIST = [12, 13, 14, 15, 60]
_DIST_MEAN = round(sum(_DIST) / float(len(_DIST)), 1)
_DIST_SORT = sorted(_DIST)
_DIST_MEDIAN = float(_DIST_SORT[len(_DIST_SORT) // 2])

SPECS["stats-distributions"] = dict(
    objectives=[
        ("Look at the shape first",
         "A mean and a standard deviation describe a symmetric hump well and a long "
         "tail badly, so the shape comes before the summary."),
        ("Know what the mean is",
         "The mean adds every value, so it is a balance point: one large value moves it "
         "and nothing else has to change."),
        ("Know what the median is",
         "The median counts positions, so the same large value leaves it exactly where "
         "the middle is."),
    ],
    s1=dict(
        body=["Mean and standard deviation describe centre and spread. On a skewed shape "
              "the mean is pulled toward the tail, and the spread describes a hump that "
              "is not there.",
              "A normal curve is symmetric: mean, median and mode sit together. A skewed "
              "curve separates them, and the gap between the two numbers is the size of "
              "the tail."],
        strip="before you ask for the mean, look at the shape",
        note="The shape decides which summary is honest.",
        panel="two shapes, one centre",
        fig={"k": "steps", "args": {
            "steps": [["symmetric", "mean, median and mode together"],
                      ["skewed", "the mean pulled to the tail"],
                      ["the median", "still at the middle"]],
            "note_text": "Same centre, different story: the tail is what the mean "
                         "follows."}},
    ),
    ex1=dict(
        title="The same five values, one of them raised",
        intro=["Two illustrative sets that differ in one value: the highest goes from 16 "
               "to 60."],
        rows=[["the values", "mean", "median"],
              ["12, 13, 14, 15, 16", "14.0", "14.0"],
              ["12, 13, 14, 15, 60", "22.8", "14.0"]],
        cols=_cols(2.6, 1.2, 1.2),
        foot="One value moved and the mean moved with it, from 14.0 to 22.8. The median "
             "did not move at all: it still counts three values below and two above, so "
             "the middle is still 14.",
        note="Illustrative values; the effect on the two statistics is the lesson's.",
        panel="one value, two summaries",
        fig={"k": "markers", "args": {
            "values": _DIST, "mean": _DIST_MEAN, "median": _DIST_MEDIAN, "vmax": 60,
            "note_text": "The mean sits at 22.8, the median at 14: the same five "
                         "values."}},
    ),
    mistake=dict(
        title="Quoting the mean of a long tail",
        body=["Report the mean income of a street with one mansion on it and the number "
              "describes nobody: it is the balance point of the values, not the typical "
              "case.",
              "That is why income and house prices are reported as medians. A handful of "
              "very large values would drag a mean away from the case most people live "
              "in."],
        chips=[("the mean", "caution"), ("the median", "ok")],
        side=["Follows the tail.",
              "Stays at the middle."],
        panel="which summary to quote",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["mean 22.8", "median 14", "one value 60"],
            "cause": "A mean over a long tail: the one large value is in the sum and the "
                     "typical case is not.",
            "check": "Plot the values. If one side of the hump is long, quote the "
                     "median.",
            "note_text": "The mean is a balance point; the median is a position."}},
    ),
    s2=dict(
        body=["The mean adds every value, so one large value moves it. The median counts "
              "positions, so it does not move until the middle itself changes.",
              "Both are correct summaries of the same data. The question is which one "
              "answers what you were asked: a total cost, or a typical case."],
        strip="one outlier moves the mean, the median stays",
        note="Ask what the number is for before choosing which one to quote.",
        panel="the balance point",
        fig={"k": "steps", "args": {
            "steps": [["add the values", "a big value counts in full"],
                      ["divide by n", "the mean moves"],
                      ["count positions", "the median holds"]],
            "note_text": "The mean is arithmetic on the values; the median is their "
                         "order."}},
    ),
    ex2=dict(
        title="What one raised value does to each",
        intro=["The same change, measured on both statistics."],
        rows=[["statistic", "before", "after"],
              ["the mean", "14.0", "22.8"],
              ["the median", "14.0", "14.0"]],
        cols=_cols(1.8, 1.4, 1.4),
        foot="The mean rose by 8.8 and the median did not move. If the report was about "
             "a typical case, the mean just answered a question nobody asked.",
        note="Illustrative values from the five-value set.",
        panel="before and after",
        fig={"k": "bars", "args": {
            "rows": [["mean before", 14.0, "ink"], ["mean after", 22.8, "caution"],
                     ["median before", 14.0, "ok"], ["median after", 14.0, "ok"]],
            "vmax": 25, "unit": "",
            "note_text": "One value raised from 16 to 60: the mean moves, the median "
                         "does not."}},
    ),
    q=dict(
        text="Seven monthly incomes in thousands: 20, 22, 24, 25, 26, 28 and 200. What "
             "are the mean and the median, and which one would you quote?",
        hint="The mean is the sum over seven; the median is the fourth value in order.",
        work_title="work it out here",
        work_rows=[["the numbers", "your answer"],
                   ["the total", ""],
                   ["the mean", ""],
                   ["the middle value", ""],
                   ["the median", ""],
                   ["which to quote", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="25",
        panel="thousand, the median",
        headline="thousand at the median, against a mean of 49.3: the one income of 200 "
                 "is a seventh of the sum and none of the typical case.",
        body=["The seven values add to 345, so the mean is 49.3 thousand. The fourth "
              "value in order is 25, so the median is 25 thousand.",
              "Quote the median for a typical case and the mean for a total. The gap "
              "between 25 and 49.3 is the tail, not a mistake."],
        fig={"k": "bars", "args": {
            "rows": [["the median", 25, "ok"], ["the mean", 49.3, "caution"]],
            "vmax": 50, "unit": "k",
            "note_text": "25 thousand against 49.3 thousand: the same seven incomes."}},
    ),
    summary=[
        ("The shape comes before the summary.",
         "A mean and a standard deviation describe a symmetric hump; on a skewed shape "
         "they describe something that is not there."),
        ("The mean is a balance point.",
         "Every value counts in full, so one large value moves it."),
        ("The median is a position.",
         "It stays at the middle until the middle changes, which is why income and "
         "house prices are quoted as medians."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["12, 13, 14, 15, 16 and 60", "illustrative five-value sets"],
              ["14.0, 22.8 and 14.0", "computed from those values"],
              ["20 to 200, 345 and 49.3", "the question's own arithmetic"],
              ["the mean and the median", "NIST/SEMATECH e-Handbook"]],
        note="Sources: NIST/SEMATECH e-Handbook of Statistical Methods.",
    ),
)


SPECS["stats-hypothesis"] = dict(
    objectives=[
        ("alpha is chosen before you look",
         "The rejection region is fixed in advance; the p-value is computed afterwards "
         "from the data, and the two areas are different things."),
        ("p is not the chance the null is true",
         "It is the probability of a result at least this extreme if the null were true."),
        ("The standard error sets the scale",
         "z is the gap divided by the standard error, so the same gap becomes more "
         "significant as the sample grows."),
    ],
    s1=dict(
        body=["With alpha = 0.05 the rejection tails start at ±1.96. The observed z = "
              "2.00 sits beyond them, and its two-tailed area is p = 0.0455, so the "
              "result falls inside the rejection region.",
              "The red area is alpha, fixed before the data. The gold area is p, "
              "computed from the data. One is a decision you made; the other is a "
              "measurement you took."],
        strip="alpha is chosen before you look",
        note="Fix alpha first: choosing it after seeing p is choosing the answer.",
        panel="two areas, one test",
        fig={"k": "bars", "args": {
            "rows": [["alpha", 0.05, "ink"], ["p", 0.0455, "caution"]],
            "vmax": 0.06, "unit": "",
            "note_text": "0.05 fixed in advance, 0.0455 measured: p falls just inside "
                         "alpha."}},
    ),
    ex1=dict(
        title="Where each number comes from",
        intro=["Four numbers, and the moment each one exists."],
        rows=[["number", "value", "when"],
              ["alpha", "0.05", "before the data"],
              ["critical z", "1.96", "from alpha"],
              ["observed z", "2.00", "after the data"],
              ["p", "0.0455", "after the data"]],
        cols=_cols(1.7, 1.2, 2.1),
        foot="alpha and the critical value are the test; the observed z and p are the "
             "result. Mixing the two is how a p-value ends up chosen rather than "
             "measured.",
        note="The values are the lesson's own: alpha 0.05, z 2.00, p 0.0455.",
        panel="the test and the result",
        fig={"k": "steps", "args": {
            "steps": [["alpha", "chosen before the data"],
                      ["critical z", "1.96 for a two-tailed 0.05"],
                      ["observed z", "2.00 from the sample"],
                      ["p", "0.0455 from the curve"]],
            "note_text": "Two of these exist before the data and two after it."}},
    ),
    mistake=dict(
        title="p read as the chance the null is true",
        body=["p = 0.0455 does not mean a 4.55% chance that the null is true. It means "
              "that if the null were true, a result this extreme would happen 4.55% of "
              "the time.",
              "The null is the assumption the test works inside, not a hypothesis with a "
              "probability attached. To weigh the two hypotheses you need more than the "
              "p-value: you need what you believed before."],
        chips=[("p = 0.0455", "ok"), ("P(null) = 0.0455", "caution")],
        side=["A property of the data.",
              "A claim the test cannot make."],
        panel="what p does not say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["p = 0.0455", "not a 4.55% chance", "the null is assumed"],
            "cause": "Reading p as the probability that the null hypothesis is true, "
                     "which the test never computes.",
            "check": "Say it out loud: if the null were true, how often this extreme?",
            "note_text": "p describes the data under the null, not the null under the "
                         "data."}},
    ),
    s2=dict(
        body=["z = (x̄ - 100) / 3. A sample mean of 106 gives z = 2, and the "
              "two-tailed p follows from the curve.",
              "The standard error is σ/√n, so the same difference becomes more "
              "significant as the sample grows: the gap stays, the ruler shrinks."],
        strip="a bigger sample makes the same gap more significant",
        note="z is a gap measured in standard errors, not a gap in the units.",
        panel="the gap and the ruler",
        fig={"k": "bars", "args": {
            "rows": [["sigma", 15, "ink"], ["standard error", 3, "ok"],
                     ["the gap", 6, "caution"]],
            "vmax": 15, "unit": "",
            "note_text": "A gap of 6 is two standard errors of 3, so z = 2."}},
    ),
    ex2=dict(
        title="The same six-point gap, three samples",
        intro=["The test is fixed at mu = 100 and sigma = 15; only n changes."],
        rows=[["n", "standard error", "z"],
              ["9", "5.0", "1.20"],
              ["25", "3.0", "2.00"],
              ["100", "1.5", "4.00"]],
        cols=_cols(1.2, 2.0, 1.4),
        foot="The gap is six points in all three rows. At n = 9 it is 1.2 standard "
             "errors and not significant at 0.05; at n = 100 the same six points are four "
             "standard errors.",
        note="Computed from mu = 100, sigma = 15 and the three sample sizes.",
        panel="same gap, smaller ruler",
        fig={"k": "bars", "args": {
            "rows": [["n = 9", 1.2, "caution"], ["n = 25", 2.0, "ok"],
                     ["n = 100", 4.0, "ok"]],
            "vmax": 4.2, "unit": "",
            "note_text": "z rises from 1.20 to 4.00 while the gap stays at six points."}},
    ),
    q=dict(
        text="A test is fixed at mu = 100 and sigma = 15, and the sample is n = 36 with a "
             "mean of 105. What is the standard error, and what is z?",
        hint="The standard error is sigma over the square root of n.",
        work_title="work it out here",
        work_rows=[["the numbers", "your answer"],
                   ["sigma", "15"],
                   ["the square root of n", ""],
                   ["standard error", ""],
                   ["the gap", ""],
                   ["z", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="2",
        panel="the z",
        headline="standard errors: a gap of five points over a standard error of 2.5.",
        body=["The square root of 36 is 6, so the standard error is 15 / 6 = 2.5. The "
              "gap is 105 - 100 = 5, and 5 / 2.5 = 2.",
              "z = 2.00 is the value from the first scene, so this result sits just "
              "beyond the ±1.96 tails with p = 0.0455."],
        fig={"k": "bars", "args": {
            "rows": [["standard error", 2.5, "ok"], ["the gap", 5.0, "caution"],
                     ["z", 2.0, "ink"]],
            "vmax": 5, "unit": "",
            "note_text": "A gap of 5 over a standard error of 2.5 is z = 2."}},
    ),
    summary=[
        ("alpha before, p after.",
         "The rejection region is your decision and the p-value is your measurement, and "
         "choosing alpha afterwards chooses the answer."),
        ("p is about the data, not the null.",
         "It is the chance of a result this extreme if the null were true, never the "
         "chance that the null is true."),
        ("The standard error sets the scale.",
         "z is the gap over sigma/sqrt(n), so the same gap becomes more significant as "
         "the sample grows."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["0.05, 1.96 and 0.0455", "the lesson's own test and result"],
              ["100, 15, 25 and 106", "the lesson's fixed test values"],
              ["1.20, 2.00 and 4.00", "computed as 6 / (15 / sqrt(n))"],
              ["z and the standard error", "NIST/SEMATECH e-Handbook"]],
        note="Sources: NIST/SEMATECH e-Handbook of Statistical Methods.",
    ),
)

SPECS["stats-regression"] = dict(
    objectives=[
        ("Compare the two spreads",
         "ANOVA asks whether the spread between the group means beats the spread "
         "inside the groups, and F is that ratio."),
        ("Read r-squared as a share",
         "It is the share of the variation in y that the line explains; what is left "
         "over is everything the line cannot see."),
        ("A line is not a cause",
         "A high r-squared says the two columns move together, and a third variable can "
         "drive both of them."),
    ],
    s1=dict(
        body=["ANOVA compares the variance between group means with the variance inside "
              "the groups, and the ratio of the two is F. Groups that overlap this much "
              "produce a small F: a difference in means is not yet evidence of a real "
              "difference.",
              "It assumes roughly symmetric groups with similar spread. A skewed group "
              "breaks the assumption before the test breaks, which is why the shape is "
              "checked before F is quoted."],
        strip="a difference in means is only as good as the spread behind it",
        note="Two spreads decide the answer: between the groups and inside them.",
        panel="two spreads, one ratio",
        fig={"k": "steps", "args": {
            "steps": [["between groups", "how far the means sit apart"],
                      ["inside groups", "how far rows sit from their own mean"],
                      ["F", "the ratio of the two"]],
            "note_text": "A large F means the means are far apart compared with the "
                         "noise behind them."}},
    ),
    ex1=dict(
        title="Three groups that overlap",
        intro=["Illustrative group means and spreads: the means differ by two points and "
               "the rows sit four points from their own mean."],
        rows=[["group", "mean", "spread"],
              ["A", "24", "4.1"],
              ["B", "26", "4.3"],
              ["C", "25", "3.9"]],
        cols=_cols(1.4, 1.4, 1.6),
        foot="The means sit within two points of each other and each group spreads four "
             "points around its own mean, so the between spread is smaller than the "
             "inside spread and F comes out below 1.",
        note="Illustrative groups; the comparison of the two spreads is the lesson's.",
        panel="between and inside",
        fig={"k": "signals", "args": {
            "rows": [["between", "0.7", "how far apart?", "ok"],
                     ["inside", "4.1", "how far from own mean?", "ok"],
                     ["F", "0.17", "the ratio?", "caution"]],
            "note_text": "Between 0.7 against inside 4.1: F below 1 says the groups "
                         "overlap."}},
    ),
    mistake=dict(
        title="Quoting F over a skewed group",
        body=["F compares variances, so it needs the variance to describe the group. One "
              "skewed group makes the inside spread describe a tail, and the ratio stops "
              "meaning what it says.",
              "The order is shape first, then the test. If the shape refuses the test, "
              "the ranks version in the next lesson is the honest answer."],
        chips=[("symmetric groups", "ok"), ("a skewed group", "caution")],
        side=["F means what it says.",
              "The variance describes a tail."],
        panel="when F stops meaning it",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["one long tail", "inside spread 12", "F small"],
            "cause": "A skewed group, so the inside variance describes a tail instead "
                     "of a spread around the mean.",
            "check": "Plot each group. Are they symmetric, with similar spread?",
            "note_text": "The assumption is about shape, and the plot is where it is "
                         "checked."}},
    ),
    s2=dict(
        body=["r-squared is the share of the variation in y that the line explains. At "
              "0.97 the line accounts for 97% and leaves 3% for everything else.",
              "A high r-squared is not causation: a third variable can drive both "
              "columns, and the line cannot see it. The line describes the trend and says "
              "nothing about what causes it."],
        strip="the line describes the trend, not the cause",
        note="Ask what else could move both columns before you read the slope as a cause.",
        panel="what the line explains",
        fig={"k": "bars", "args": {
            "rows": [["explained", 97, "ok"], ["left over", 3, "caution"]],
            "vmax": 100, "unit": "%",
            "note_text": "97% of the variation in y, and 3% the line cannot see."}},
    ),
    ex2=dict(
        title="The same numbers behind the line",
        intro=["Ten points, a least-squares line, and the two statistics that come out of "
               "them."],
        rows=[["what", "value", "meaning"],
              ["r-squared", "0.97", "97% explained"],
              ["left over", "0.03", "not explained"],
              ["the slope", "2.0", "y rises 2 per x"]],
        cols=_cols(1.5, 1.2, 2.1),
        foot="The slope and r-squared are computed from the same ten points: the line "
             "rises two units of y for every unit of x, and it accounts for 97% of the "
             "variation.",
        note="Illustrative ten-point fit; the two statistics are the lesson's.",
        panel="three numbers, one line",
        fig={"k": "signals", "args": {
            "rows": [["r-squared", "0.97", "how much explained?", "ok"],
                     ["left over", "0.03", "how much not?", "caution"],
                     ["the slope", "2.0", "how fast does y rise?", "ink"]],
            "note_text": "One line, three numbers: a share, its complement, and a rate."}},
    ),
    q=dict(
        text="A fit over ten points gives y = 2x + 1 with r-squared 0.97. What does the "
             "line predict at x = 6, and what does a point ten units above the line at "
             "that x do to the fit?",
        hint="Put x into the line; then ask which way a point above the line pulls it.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["the line", "y = 2x + 1"],
                   ["x", "6"],
                   ["predicted y", ""],
                   ["the point sits", "10 above"],
                   ["the slope", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="13",
        panel="the predicted y",
        headline="at x = 6, and a point ten above the line pulls the fit up towards "
                 "itself.",
        body=["2 times 6 plus 1 is 13. A point ten units above the line at that x is a "
              "large residual, so least squares tilts the line towards it: the slope "
              "rises and r-squared falls.",
              "The line is fitted to all ten points, so one bad point changes the answer "
              "for every x. That is why the residuals are plotted before the slope is "
              "quoted."],
        fig={"k": "bars", "args": {
            "rows": [["predicted y", 13, "ok"], ["the point", 23, "caution"]],
            "vmax": 23, "unit": "",
            "note_text": "The line says 13, the point sits at 23: a residual of 10."}},
    ),
    summary=[
        ("F is a ratio of two spreads.",
         "Between the group means and inside the groups; when the inside spread wins, a "
         "gap in means is not evidence."),
        ("r-squared is a share, not a cause.",
         "It says how much of the variation the line accounts for, and nothing about "
         "what moves both columns."),
        ("Check the shape before the test.",
         "A skewed group makes the variance describe a tail, and the test stops meaning "
         "what it says."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["24, 26, 25 and 4.1", "illustrative group means and spreads"],
              ["0.7, 4.1 and 0.17", "the between and inside spreads, and their ratio"],
              ["0.97, 0.03 and 2.0", "the lesson's own ten-point fit"],
              ["ANOVA and r-squared", "NIST/SEMATECH e-Handbook"]],
        note="Sources: NIST/SEMATECH e-Handbook of Statistical Methods.",
    ),
)


SPECS["stats-nonparametric"] = dict(
    objectives=[
        ("Use the order, not the value",
         "A rank test compares positions, so one extreme value moves a rank by one place "
         "instead of moving a mean."),
        ("Know what ranks still assume",
         "They drop the normal shape and keep independence, and they answer whether one "
         "group tends to be larger."),
        ("Several columns ask about directions",
         "With more than one feature the question becomes which combination separates the "
         "cases, not which mean is bigger."),
    ],
    s1=dict(
        body=["A rank test uses the order of the values, so one extreme value moves a rank "
              "by one place, not the whole mean. Nonparametric tests drop the assumption "
              "of a normal shape; they still assume the samples are independent.",
              "They answer a slightly different question: whether one group tends to be "
              "larger, not whether the means differ by a specific amount. Ranks trade a "
              "precise answer for a safer assumption."],
        strip="ranks trade a precise answer for a safer assumption",
        note="Ask which question you need: a direction, or a size.",
        panel="order instead of value",
        fig={"k": "steps", "args": {
            "steps": [["order the values", "rank 1 to n"],
                      ["compare the ranks", "not the raw values"],
                      ["one extreme value", "moves one rank"]],
            "note_text": "The order survives the tail; the mean does not."}},
    ),
    ex1=dict(
        title="Two groups, one extreme value",
        intro=["The same five ranks in both groups, and one value of 500 in the second."],
        rows=[["group", "the values", "mean"],
              ["A", "1, 2, 3, 4, 5", "3.0"],
              ["B", "1, 2, 3, 4, 500", "102.0"]],
        cols=_cols(1.2, 2.4, 1.4),
        foot="The ranks are identical, so the rank test sees no difference. The means are "
             "3.0 and 102.0: the 500 is in the sum and the rank it moved is the last one.",
        note="Illustrative values; the effect on mean and rank is the lesson's.",
        panel="what the mean does to a tail",
        fig={"k": "bars", "args": {
            "rows": [["A mean", 3.0, "ok"], ["B mean", 102.0, "caution"]],
            "vmax": 102, "unit": "",
            "note_text": "3.0 against 102.0 from the same ranks: the mean follows the "
                         "500."}},
    ),
    mistake=dict(
        title="Ranks on samples that are not independent",
        body=["A rank test drops the normal shape and keeps independence. Pairs measured "
              "on the same person twice are not independent, and the ranks do not fix "
              "that.",
              "The test to reach for there is the paired one, on the differences. The "
              "shape decides which test; the design decides whether the test is allowed "
              "at all."],
        chips=[("independent samples", "ok"), ("the same person twice", "caution")],
        side=["A rank test fits.",
              "A paired test on differences."],
        panel="what ranks do not fix",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["same 20 people", "measured twice", "ranks agree"],
            "cause": "Ranks on dependent samples: the test assumes independence and the "
                     "design does not have it.",
            "check": "Was each row measured once, or the same case twice?",
            "note_text": "Shape chooses the test; the design says whether it is allowed."}},
    ),
    s2=dict(
        body=["A multivariate table is a matrix: rows are cases, columns are features, and "
              "the matrix transforms them together. With several features the question "
              "changes from one mean to a direction: which combination separates the "
              "cases.",
              "A Bayesian model starts from a prior and updates it with the data. A flat "
              "prior is a choice, not neutrality, and it has to be defended like any "
              "other."],
        strip="more columns mean a question about directions",
        note="A prior you cannot defend is an assumption you have not admitted.",
        panel="rows, columns, direction",
        fig={"k": "steps", "args": {
            "steps": [["rows", "the cases"],
                      ["columns", "the features"],
                      ["a direction", "which combination separates"]],
            "note_text": "One column asks about a mean; several ask about a direction."}},
    ),
    ex2=dict(
        title="One column, several columns, a prior",
        intro=["Three situations, and the question each one really asks."],
        rows=[["the data", "the question", "the tool"],
              ["one column", "is this mean different?", "a test on means"],
              ["several columns", "which combination?", "a direction"],
              ["a prior", "what did you believe?", "a statement to defend"]],
        cols=_cols(1.6, 2.2, 1.9),
        foot="The first row is a comparison, the second is a projection, and the third is "
             "a choice written down before the data. Each needs a different sentence in "
             "the report.",
        note="The three rows are the lesson's three situations.",
        panel="three questions",
        fig={"k": "signals", "args": {
            "rows": [["one column", "a mean", "the question?", "ok"],
                     ["several", "a direction", "the question?", "ok"],
                     ["a prior", "a choice", "is it neutral?", "caution"]],
            "note_text": "A mean, a direction, and a statement: three different reports."}},
    ),
    q=dict(
        text="Group A is 1, 2, 3, 4, 5 and group B is 1, 2, 3, 4, 500. The rank test "
             "returns p = 1.0. What are the two means, and which answer would you report?",
        hint="Add each group and divide by five; then ask what each test was asked.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["sum of A", ""],
                   ["mean of A", ""],
                   ["mean of B", ""],
                   ["the rank test says", "p = 1.0"],
                   ["which you report", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="1.0",
        panel="the p from the ranks",
        headline="against means of 3.0 and 102.0: the same five ranks, and one value of "
                 "500.",
        body=["Group A adds to 15 for a mean of 3.0; group B adds to 510 for a mean of "
              "102.0. The ranks are identical, so the rank test returns p = 1.0.",
              "Report both, and say which question you were asked. If the question is "
              "whether B tends to be larger, the ranks answer it. If it is how much "
              "larger, the 500 is the answer, and it is one value."],
        fig={"k": "bars", "args": {
            "rows": [["mean of A", 3.0, "ok"], ["mean of B", 102.0, "caution"],
                     ["the rank p", 1.0, "ink"]],
            "vmax": 102, "unit": "",
            "note_text": "The two means and the rank p on one scale: the p is a "
                         "probability, not a mean."}},
    ),
    summary=[
        ("Ranks compare order.",
         "One extreme value moves a rank by one place, which is why the rank test ignores "
         "the 500."),
        ("Independence is still assumed.",
         "Ranks drop the normal shape, not the design: the same case measured twice needs "
         "a paired test."),
        ("Several columns ask about a direction.",
         "And a prior is a choice written down before the data, to be defended like any "
         "other."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["1, 2, 3, 4, 5 and 500", "the lesson's own two groups"],
              ["3.0 and 102.0", "computed from those values"],
              ["p = 1.0", "the rank test on identical ranks"],
              ["rank tests and priors", "SciPy mannwhitneyu, NIST/SEMATECH"]],
        note="Sources: SciPy scipy.stats.mannwhitneyu, NIST/SEMATECH e-Handbook.",
    ),
)

SPECS["stats-cases"] = dict(
    objectives=[
        ("Write the chain before the test",
         "Source, collection, cleaning, analysis, conclusion: the claim is only as "
         "strong as its weakest link."),
        ("Name who was missing",
         "The second link breaks most often: who was measured, and who never entered "
         "the data at all."),
        ("Fix the cost of being wrong",
         "A false alarm wastes work and a missed effect keeps a bad decision alive, and "
         "alpha is chosen with that cost in view."),
    ],
    s1=dict(
        body=["Source, collection, cleaning, analysis, conclusion: break one link and the "
              "conclusion stops being supported. Write the chain down before the test, "
              "because it shows which link the claim depends on.",
              "The most common broken link is the second one: who was measured, and who "
              "was missing. A survey that reached the people who answer surveys describes "
              "the people who answer surveys."],
        strip="a conclusion is only as strong as its weakest link",
        note="If you cannot name the source, you cannot defend the number.",
        panel="the chain behind a number",
        fig={"k": "steps", "args": {
            "steps": [["source", "where the rows came from"],
                      ["collection", "who was measured, who was not"],
                      ["cleaning", "what was dropped, and why"],
                      ["analysis", "the test and its assumptions"],
                      ["conclusion", "what it does not cover"]],
            "gate": 1}},
    ),
    ex1=dict(
        title="One case, link by link",
        intro=["An illustrative case with one weak link, written down as a table."],
        rows=[["link", "this case", "the gap"],
              ["source", "one term of orders", "one term only"],
              ["collection", "1,200 of 1,500 invited", "300 never answered"],
              ["cleaning", "12 duplicates dropped", "why 12?"],
              ["analysis", "two-tailed test", "assumes independence"]],
        cols=_cols(1.4, 2.4, 1.9),
        foot="The analysis is sound and the conclusion still cannot be generalised past "
             "one term, because the source link says one term. The chain is read from the "
             "outside in, and the weakest link is the one to write next to the number.",
        note="Illustrative case; the five links are the lesson's.",
        panel="where the chain is thin",
        fig={"k": "signals", "args": {
            "rows": [["source", "1 term", "how far does it reach?", "caution"],
                     ["collection", "300 missing", "who is not in it?", "caution"],
                     ["analysis", "two-tailed", "what does it assume?", "ok"]],
            "note_text": "Two weak links and one sound one: the conclusion is capped by "
                         "the weakest."}},
    ),
    mistake=dict(
        title="Deciding alpha after seeing p",
        body=["If alpha is chosen once p is on the screen, the decision is already made "
              "and the number is decoration. Choosing 0.10 because p came out 0.07 is "
              "choosing the answer.",
              "alpha belongs in the method, written before the data, with the cost of "
              "being wrong next to it: a false alarm costs a review, a missed effect "
              "costs the decision you were trying to make."],
        chips=[("alpha first", "ok"), ("p first", "caution")],
        side=["The test decides.",
              "The result decides."],
        panel="which number came first",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["p = 0.07", "alpha 0.05", "alpha moved"],
            "cause": "alpha chosen after p was seen, so the threshold was fitted to the "
                     "result.",
            "check": "Was alpha written down before the data arrived?",
            "note_text": "A threshold you moved is not a threshold."}},
    ),
    s2=dict(
        body=["The case ends with a stated alpha, a computed p, and a sentence that says "
              "what happens if you are wrong. The sentence is the part people leave out, "
              "and it is the part that makes the number usable.",
              "Every test has a cost when it is wrong: a false alarm wastes work, a "
              "missed effect keeps a bad decision alive. Naming the cost is how alpha "
              "gets its value instead of its habit."],
        strip="say what you will do if the test is wrong",
        note="A conclusion without a cost is a number without a decision.",
        panel="the sentence at the end",
        fig={"k": "steps", "args": {
            "steps": [["alpha", "written before the data"],
                      ["p", "computed from the data"],
                      ["the sentence", "what happens if wrong"],
                      ["the limits", "who and what it does not cover"]],
            "note_text": "Three numbers and one sentence: the sentence is the deliverable."}},
    ),
    ex2=dict(
        title="Two ways to be wrong",
        intro=["The same test, and the two costs that decide what alpha should be."],
        rows=[["if wrong", "what it costs", "which way to lean"],
              ["a false alarm", "a review that was not needed", "a smaller alpha"],
              ["a missed effect", "a bad decision stays alive", "a larger alpha"]],
        cols=_cols(1.6, 2.6, 1.7),
        foot="Neither direction is free: a smaller alpha buys fewer false alarms with "
             "more missed effects. The choice belongs to whoever pays the cost, written "
             "down before the test.",
        note="The two costs are the lesson's; the wording is the case's.",
        panel="the cost of each mistake",
        fig={"k": "signals", "args": {
            "rows": [["false alarm", "wasted work", "who pays?", "ok"],
                     ["missed effect", "a bad decision", "who pays?", "caution"],
                     ["alpha", "the balance", "who chooses?", "ink"]],
            "note_text": "Alpha is where the two costs meet, so the person who pays them "
                         "sets it."}},
    ),
    q=dict(
        text="A case reports alpha = 0.05, p = 0.07 and stops there. What is missing from "
             "the conclusion, and what would you write next to the p?",
        hint="The test answered one question; the report owes the reader two more things.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["alpha", "0.05"],
                   ["p", "0.07"],
                   ["the decision", ""],
                   ["what is missing", ""],
                   ["the sentence", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="0.07",
        panel="above the alpha of 0.05",
        headline="the case cannot reject the null, and it still owes the reader the cost "
                 "of being wrong.",
        body=["p = 0.07 is above the stated alpha of 0.05, so the result does not fall in "
              "the rejection region. That is a decision, not a discovery.",
              "What is missing is the sentence: what the case will do if the test is "
              "wrong, and who the conclusion does not cover. A report that stops at p "
              "leaves the reader to invent both."],
        fig={"k": "bars", "args": {
            "rows": [["alpha", 0.05, "ink"], ["p", 0.07, "caution"]],
            "vmax": 0.08, "unit": "",
            "note_text": "0.07 against a stated 0.05: the result sits outside the "
                         "rejection region."}},
    ),
    summary=[
        ("The chain is the argument.",
         "Source, collection, cleaning, analysis, conclusion: the weakest link caps what "
         "the claim can say."),
        ("Collection is where it breaks.",
         "Who was measured and who was missing decides how far the conclusion reaches."),
        ("alpha before p, cost before alpha.",
         "A threshold chosen after the result is not a threshold, and a conclusion "
         "without a cost is a number without a decision."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["1,500, 1,200 and 12", "an illustrative case"],
              ["alpha 0.05 and p 0.07", "the question's own values"],
              ["the five links", "NIST/SEMATECH e-Handbook"]],
        note="Sources: NIST/SEMATECH e-Handbook of Statistical Methods.",
    ),
)

SPECS["programming"] = dict(
    objectives=[
        ("A name points at an object",
         "Assignment binds a name to an object; it does not put a value in a box, so two "
         "names can point at the same object."),
        ("A condition takes one path",
         "The test is true or false and exactly one branch runs, so the boundary value is "
         "the most useful case to try."),
        ("A loop repeats, then exits",
         "range gives the loop its items, and the loop ends when there is no next item, "
         "not when a counter hits a magic number."),
        ("A function returns a value",
         "One value comes back, the same inputs give the same output, and that is what "
         "makes the function testable."),
    ],
    s1=dict(
        body=["In Python a variable is a name bound to an object. The name holds no value "
              "of its own, so x = 5 creates an object 5 and binds the name x to it.",
              "y = x binds a second name to the same object: nothing is copied. Then "
              "x = x + 1 builds a new object 6 and moves x onto it, and y still points at "
              "5."],
        strip="names point at objects; assignment rebinds the name",
        note="The box picture is a teaching simplification. Names point, they do not hold.",
        panel="one object, two names",
        fig={"k": "steps", "args": {
            "steps": [["x = 5", "an object 5, bound to x"],
                      ["y = x", "y bound to the same object"],
                      ["x = x + 1", "a new 6, and x moves to it"]],
            "note_text": "Two names can point at one object, and rebinding one of them "
                         "leaves the other where it was."}},
    ),
    ex1=dict(
        title="Trace the two names, line by line",
        intro=["Four lines, and the state of each name after every one of them."],
        rows=[["the line", "x", "y", "what happened"],
              ["x = 5", "5", "none", "object 5 created"],
              ["y = x", "5", "5", "second name, same object"],
              ["x = x + 1", "6", "5", "new object 6, x moved"],
              ["print(y)", "6", "5", "prints 5, not 6"]],
        cols=_cols(1.5, 0.7, 0.7, 3.3),
        foot="x ends on 6 and y ends on 5, because the third line built a new object "
             "instead of changing the one y points at. This is the whole reason the "
             "printed answer is 5.",
        note="The four lines are the lesson's own example.",
        panel="what each name points at",
        fig={"k": "signals", "args": {
            "rows": [["x after", "6", "which object?", "ok"],
                     ["y after", "5", "which object?", "ok"],
                     ["printed", "5", "what came out?", "caution"]],
            "note_text": "Two names, two objects, and one line printed the older one."}},
    ),
    s2=dict(
        body=["The condition score >= 50 is either true or false. There is no third option "
              "and no partial run of both branches: one branch runs, the other does not.",
              "Change the value and watch the branch change. At 49 the fail branch runs, "
              "at 50 the pass branch runs, so the boundary belongs to the true side."],
        strip="a boundary value is the most useful test case",
        note="Test 49, 50 and 51: the two sides and the boundary itself.",
        panel="one test, two branches",
        fig={"k": "steps", "args": {
            "steps": [["score >= 50", "true or false, nothing else"],
                      ["the true side", "the pass branch runs"],
                      ["the false side", "the fail branch runs"]]}},
    ),
    ex2=dict(
        title="Three values, one boundary",
        intro=["The same line of code, tried at the boundary and on both sides of it."],
        rows=[["score", "score >= 50", "the branch"],
              ["49", "false", "fail"],
              ["50", "true", "pass"],
              ["51", "true", "pass"]],
        cols=_cols(1.3, 1.7, 1.7),
        foot="49 and 50 are one apart and take different branches, which is why the "
             "boundary is the case that finds the bug. Tests at 80 and at 20 both pass even "
             "when the boundary is wrong.",
        note="The three values are the lesson's own example.",
        panel="the three test values",
        fig={"k": "bars", "args": {
            "rows": [["score 49", 49, "caution"], ["score 50", 50, "ok"],
                     ["score 51", 51, "ok"]],
            "vmax": 51, "unit": "",
            "note_text": "Three values one apart: the branch changes between the first "
                         "two."}},
    ),
    s3=dict(
        body=["range(1, 5) produces 1, 2, 3, 4. The stop value 5 is never produced, so the "
              "loop runs four times, and the loop stops when the range has no next item.",
              "total starts at 0 and each iteration adds the current i: 1, then 3, then "
              "6, then 10. Trace the counter and the accumulator together; either one "
              "alone hides the bug."],
        strip="the loop ends when there is no next item",
        note="range stops before its second number, which is the usual off-by-one.",
        panel="four items, not five",
        fig={"k": "split", "args": {
            "parts": [["produced", 4, "ok"], ["the stop value", 1, "caution"]],
            "total": 5, "unit": "", "label": "range(1, 5)",
            "note_text": "Five numbers from 1 to 5, and the range produces four of them."}},
    ),
    ex3=dict(
        title="The accumulator, iteration by iteration",
        intro=["The same loop, with total printed after each pass."],
        rows=[["iteration", "i", "total before", "total after"],
              ["1", "1", "0", "1"],
              ["2", "2", "1", "3"],
              ["3", "3", "3", "6"],
              ["4", "4", "6", "10"]],
        cols=_cols(1.4, 0.8, 1.6, 1.6),
        foot="The column on the right is the one that matters: 1, 3, 6, 10. Each row "
             "starts from the previous answer, so a wrong total stays wrong for every row "
             "after it.",
        note="The trace is the lesson's own loop: range(1, 5) summed.",
        panel="the total after each pass",
        fig={"k": "bars", "args": {
            "rows": [["after pass 1", 1, "ok"], ["after pass 2", 3, "ok"],
                     ["after pass 3", 6, "ok"], ["after pass 4", 10, "ink"]],
            "vmax": 10, "unit": "",
            "note_text": "1, 3, 6, 10: each pass adds the next i to the total so far."}},
    ),
    s4=dict(
        body=["add(3, 4) returns 7 every time, and that repeatability is what makes a "
              "function testable: one value goes in, one value comes out, and the same "
              "inputs give the same output.",
              "A function that prints instead of returning is harder to test, because the "
              "result is not a value you can check. Return a value, then test the value."],
        strip="return a value, then test the value",
        note="Printing is for people; returning is for the program.",
        panel="a machine you can test",
        fig={"k": "steps", "args": {
            "steps": [["the inputs", "3 and 4 go in"],
                      ["the body", "one value is computed"],
                      ["the return", "7 comes back, every time"]]}},
    ),
    ex4=dict(
        title="The same call, three times",
        intro=["A function is testable because the answer does not change between calls."],
        rows=[["the call", "inputs", "returns"],
              ["add(3, 4)", "3, 4", "7"],
              ["add(3, 4)", "3, 4", "7"],
              ["add(0, 0)", "0, 0", "0"]],
        cols=_cols(1.7, 1.5, 1.5),
        foot="The first two rows are the same call and the same answer, which is the "
             "property the test relies on. The third row shows a second case: 0 and 0 "
             "return 0, not nothing.",
        note="The calls are the lesson's own example.",
        panel="same call, same answer",
        fig={"k": "signals", "args": {
            "rows": [["add(3, 4)", "7", "what comes back?", "ok"],
                     ["add(3, 4)", "7", "again?", "ok"],
                     ["add(0, 0)", "0", "a second case?", "ink"]],
            "note_text": "One value back, the same every time: a value a test can check."}},
    ),
    mistake=dict(
        title="A function that prints instead of returning",
        body=["A function that prints the answer leaves nothing for the test to check. The "
              "call returns None, and None is the same for a right answer and a wrong one.",
              "Returning the value separates the two jobs: the function computes, the "
              "caller decides what to do with the answer, and the test compares values."],
        chips=[("returns 7", "ok"), ("prints 7", "caution")],
        side=["A value a test can check.",
              "Nothing to compare."],
        panel="what the call gives back",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["it prints 7", "the call returns None", "the test passes anyway"],
            "cause": "The function prints the answer instead of returning it, so the test "
                     "compares None with None.",
            "check": "Can you write answer = f(...) and check the value?",
            "note_text": "Printing is for people; a test needs a value."}},
    ),
    q=dict(
        text="total = 0, then for i in range(1, 5): total = total + i. How many times does "
             "the loop run, and what is total at the end?",
        hint="range stops before its second number; add i each pass.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["the items from range", ""],
                   ["how many passes", ""],
                   ["total after pass 1", ""],
                   ["total after pass 4", ""],
                   ["what prints", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="10",
        panel="the total at the end",
        headline="after four passes: 1, then 3, then 6, then 10, and the loop ends "
                 "because range has no fifth item.",
        body=["range(1, 5) gives 1, 2, 3 and 4, so the loop runs four times and the "
              "accumulator ends at 10. Nothing reaches the stop value 5.",
              "The exit is the range running out, not a counter reaching 5. If the line "
              "said range(1, 6) the same code would print 15, which is the off-by-one to "
              "watch for."],
        fig={"k": "bars", "args": {
            "rows": [["after pass 1", 1, "ok"], ["after pass 2", 3, "ok"],
                     ["after pass 3", 6, "ok"], ["after pass 4", 10, "ink"]],
            "vmax": 10, "unit": "",
            "note_text": "Four passes, and the total climbs 1, 3, 6, 10."}},
    ),
    summary=[
        ("A name points at an object.",
         "y = x binds a second name to the same object, and x = x + 1 builds a new one, "
         "which is why y still sees 5."),
        ("A condition takes one branch.",
         "True or false, never both, and the boundary value is the case that finds the "
         "bug."),
        ("Loops exit when the items run out.",
         "range(1, 5) gives four items, and the accumulator is what the loop was for."),
        ("A function returns a value.",
         "Same inputs, same output, and a value a test can compare."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["5, 6 and the printed 5", "the lesson's own three-line example"],
              ["49, 50 and 51", "the lesson's boundary values"],
              ["range(1, 5) and 1, 3, 6, 10", "the lesson's own loop trace"],
              ["add(3, 4) = 7", "the lesson's own function example"]],
        note="Sources: Python 3 Reference - Data model; Python 3 Tutorial - More control "
             "flow tools, Defining functions.",
    ),
)

_V5 = [2, 3, 3, 5, 7]
_V5B = [2, 3, 3, 5, 15]

SPECS["statistics"] = dict(
    objectives=[
        ("See the shape first",
         "A mean and a standard deviation describe a symmetric hump; on a skewed shape "
         "they describe something that is not there."),
        ("Know what the mean balances",
         "The mean is the point where the distances balance, so one raised value moves it "
         "and the median stays."),
        ("Run a real z-test",
         "The standard error is sigma over the square root of n, and z is the gap "
         "measured in standard errors."),
        ("Read the decision, not the wish",
         "alpha is fixed before the data, p is computed from it, and failing to reject H0 "
         "is not proof that H0 is true."),
    ],
    s1=dict(
        body=["A symmetric, bell-shaped curve is summarised well by the mean and the "
              "standard deviation. A skewed distribution has a long tail on one side, and "
              "the mean is dragged toward that tail while the median stays put.",
              "Never draw a bar chart to explain a relationship that needs a curve, and "
              "never quote a mean for a shape that hides it. The summary number is a claim "
              "about the shape."],
        strip="look at the distribution first",
        note="The summary number is a claim about the shape, so check the shape first.",
        panel="the shape, then the number",
        fig={"k": "steps", "args": {
            "steps": [["symmetric", "mean and spread describe it"],
                      ["skewed", "the mean runs to the tail"],
                      ["the median", "stays at the middle"]],
            "note_text": "Same data, two summaries: the shape decides which one is "
                         "honest."}},
    ),
    ex1=dict(
        title="Five values, three summaries",
        intro=["The lesson's own five values: 2, 3, 3, 5 and 7."],
        rows=[["statistic", "value", "how it is computed"],
              ["mean", "4.0", "the sum 20 over 5"],
              ["median", "3.0", "third of five in order"],
              ["standard deviation", "2.0", "sample formula, n - 1"]],
        cols=_cols(1.9, 1.0, 2.6),
        foot="The mean is 4.0 and the median is 3.0, and they differ because the 7 pulls "
             "the balance point up. The standard deviation uses n - 1, which is the sample "
             "formula, so it is stated on the panel rather than assumed.",
        note="The five values and the n - 1 formula are the lesson's.",
        panel="three numbers, one set",
        fig={"k": "signals", "args": {
            "rows": [["mean", "4.0", "where it balances?", "ok"],
                     ["median", "3.0", "the middle value?", "ok"],
                     ["sd", "2.0", "how wide is it?", "ink"]],
            "note_text": "20 over 5, the third value in order, and the spread with n - 1."}},
    ),
    s2=dict(
        body=["With 2, 3, 3, 5, 7 the mean is 4.0 and the median is 3.0. The mean is the point "
              "where the distances balance: the two values below it pull one way and the "
              "three above pull the other.",
              "Raise the largest value and the mean climbs steadily while the median "
              "barely moves. One outlier is enough to move a mean, which is why a skewed "
              "shape is reported with a median."],
        strip="one outlier is enough to move a mean",
        note="The mean balances distances; the median counts positions.",
        panel="the balance point, at scale",
        fig={"k": "markers", "args": {
            "values": _V5, "mean": 4.0, "median": 3.0, "vmax": 8,
            "note_text": "2, 3, 3, 5, 7 with the mean at 4.0 and the median at 3.0."}},
    ),
    ex2=dict(
        title="Raise the largest value",
        intro=["The same five values with the 7 raised to 15."],
        rows=[["the values", "mean", "median"],
              ["2, 3, 3, 5, 7", "4.0", "3.0"],
              ["2, 3, 3, 5, 15", "5.6", "3.0"]],
        cols=_cols(2.6, 1.2, 1.2),
        foot="The sum went from 20 to 28, so the mean went from 4.0 to 5.6. The median is "
             "still the third value in order, so it is still 3.0: one value moved and the "
             "middle did not.",
        note="Illustrative change on the lesson's own five values.",
        panel="the mean moves, the median holds",
        fig={"k": "bars", "args": {
            "rows": [["mean before", 4.0, "ink"], ["mean after", 5.6, "caution"],
                     ["median before", 3.0, "ok"], ["median after", 3.0, "ok"]],
            "vmax": 6, "unit": "", "decimals": 1,
            "note_text": "4.0 to 5.6 on the mean, and 3.0 to 3.0 on the median."}},
    ),
    s3=dict(
        body=["One-sample z-test: H0 says mu = 100, with sigma = 15, n = 25 and alpha = "
              "0.05. The standard error is sigma over the square root of n, so 15 / 5 = 3, "
              "and z is the gap over that standard error.",
              "The tails beyond ±1.96 are the rejection regions at alpha = 0.05. A "
              "p-value is not the probability that H0 is true; it is the probability of "
              "data this extreme if H0 were true."],
        strip="z is the gap measured in standard errors",
        note="alpha and the critical value are the test; z and p are the result.",
        panel="the test, stated",
        fig={"k": "steps", "args": {
            "steps": [["H0: mu = 100", "sigma 15, n 25, alpha 0.05"],
                      ["standard error", "15 / 5 = 3"],
                      ["z", "the gap over 3"],
                      ["|z| beyond 1.96", "reject H0 at 0.05"]]}},
    ),
    ex3=dict(
        title="One sample, worked step by step",
        intro=["A sample mean of 106 against the same test."],
        rows=[["step", "the arithmetic"],
              ["standard error", "15 / 5 = 3"],
              ["the gap", "106 - 100 = 6"],
              ["z", "6 / 3 = 2.00"],
              ["two-tailed p", "0.0455"]],
        cols=_cols(2.0, 3.2),
        foot="The gap of six points is two standard errors, so z = 2.00. The two-tailed "
             "area beyond 2.00 is 0.0455, which is smaller than alpha = 0.05, so this "
             "sample clears the bar.",
        note="sigma 15, n 25, mu 100 and the two-tailed p are the lesson's own values.",
        panel="z against the critical value",
        fig={"k": "bars", "args": {
            "rows": [["z", 2.0, "ok"], ["the critical value", 1.96, "ink"]],
            "vmax": 2.2, "unit": "", "decimals": 2,
            "note_text": "2.00 against 1.96: the result sits just beyond the bar."}},
    ),
    s4=dict(
        body=["State alpha before you look at the data. Choosing it afterwards turns a "
              "test into a story, because the threshold was fitted to the result.",
              "Failing to reject H0 is not proof that H0 is true. It means the data did "
              "not clear the bar you set, and the bar was your decision, not the data's."],
        strip="failing to reject H0 is not proof that H0 is true",
        note="Three numbers and a sentence: alpha, p, and what happens if you are wrong.",
        panel="the same rule, every time",
        fig={"k": "steps", "args": {
            "steps": [["alpha", "chosen before the data"],
                      ["p", "computed from the data"],
                      ["the sentence", "what happens if wrong"]]}},
    ),
    ex4=dict(
        title="Three samples, three decisions",
        intro=["The same test and the same formula: z = (x̄ - 100) / 3, two-tailed p "
               "at alpha = 0.05."],
        rows=[["the sample mean", "z", "p", "the decision"],
              ["106", "2.00", "0.0455", "reject H0"],
              ["103", "1.00", "0.3173", "keep H0"],
              ["102", "0.67", "0.5028", "keep H0"]],
        cols=_cols(1.7, 1.0, 1.2, 1.6),
        foot="Only the first sample clears alpha. The other two keep H0, which is not the "
             "same as proving it: the data simply did not clear the bar set at 0.05.",
        note="Computed with the lesson's formula from the three sample means.",
        panel="p against the alpha of 0.05",
        fig={"k": "bars", "args": {
            "rows": [["p at 106", 0.0455, "ok"], ["p at 103", 0.3173, "caution"],
                     ["p at 102", 0.5028, "caution"]],
            "vmax": 0.55, "unit": "", "decimals": 4,
            "note_text": "Only 0.0455 is under alpha 0.05; the other two are far above "
                         "it."}},
    ),
    mistake=dict(
        title="p read as the chance H0 is true",
        body=["p = 0.0455 does not mean a 4.55% chance that H0 is true. It means that if "
              "H0 were true, data this extreme would happen 4.55% of the time.",
              "H0 is the assumption the test works inside, not a hypothesis with a "
              "probability attached. Failing to reject it is not proof of it either: the "
              "data did not clear the bar, and that is all."],
        chips=[("p = 0.0455", "ok"), ("P(H0) = 0.0455", "caution")],
        side=["A property of the data.",
              "A claim the test cannot make."],
        panel="what p does not say",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["p = 0.0455", "H0 not proved", "no 4.55% chance"],
            "cause": "Reading p as the probability that H0 is true, which the test never "
                     "computes.",
            "check": "Say it: if H0 were true, how often this extreme?",
            "note_text": "p describes the data under H0, not H0 under the data."}},
    ),
    q=dict(
        text="The same test again: mu = 100, sigma = 15, n = 25, alpha = 0.05. The sample "
             "mean is 103. What is z, and what is the decision?",
        hint="The standard error is still 3; the gap is what changed.",
        work_title="work it out here",
        work_rows=[["the question", "your answer"],
                   ["standard error", "3"],
                   ["the gap", ""],
                   ["z", ""],
                   ["the two-tailed p", ""],
                   ["the decision", ""]],
        work_cols=_cols(2.0, 1.6),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="1.00",
        panel="the z at a mean of 103",
        headline="p = 0.3173, so the test keeps H0: three points did not clear the bar.",
        body=["The gap is 103 - 100 = 3, and 3 / 3 = 1.00. The two-tailed area beyond 1.00 "
              "is 0.3173, far above alpha = 0.05.",
              "Keeping H0 is not proof that mu = 100. It means this sample did not clear "
              "the bar, and a larger sample would shrink the standard error and give the "
              "same three points a better chance."],
        fig={"k": "bars", "args": {
            "rows": [["z at 103", 1.00, "caution"], ["the critical value", 1.96, "ink"]],
            "vmax": 2.0, "unit": "", "decimals": 2,
            "note_text": "1.00 against 1.96: the result stays inside the bar."}},
    ),
    summary=[
        ("The shape comes before the number.",
         "A mean and a standard deviation describe a symmetric hump; a skewed shape needs "
         "a median."),
        ("The mean balances, the median counts.",
         "One raised value moves the mean from 4.0 to 5.6 and leaves the median at 3.0."),
        ("z is a gap in standard errors.",
         "The standard error is sigma over the square root of n, so 6 points over 3 is "
         "z = 2.00."),
        ("alpha before p, and H0 is not proved.",
         "Failing to reject H0 means the data did not clear the bar you set."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["2, 3, 3, 5, 7 and 4.0 / 3.0", "the lesson's own five values"],
              ["2, 3, 3, 5, 15 and 5.6", "the same values with the largest raised"],
              ["100, 15, 25, 1.96 and 0.05", "the lesson's own z-test"],
              ["2.00, 1.00, 0.67 and their p", "computed as (x - 100) / 3"]],
        note="Sources: NIST/SEMATECH e-Handbook - Confidence limits for the mean, Measures "
             "of scale; Z-test (two-tailed critical value 1.96 at alpha 0.05).",
    ),
)

SPECS["indexing"] = dict(
    objectives=[
        ("See what a sorted copy buys",
         "An index finds one row in about log n steps instead of scanning all n, and it "
         "is a second copy that every write must update."),
        ("Read the plan before the index",
         "Index the column you filter by, and check the plan changed. Without the plan "
         "the index is a guess."),
        ("Denormalise only with a measurement",
         "A stored total saves a join and creates a value that can disagree, so it needs "
         "an owner and a rule."),
    ],
    s1=dict(
        body=["An index is a second copy of one column, kept sorted. Finding one row in a "
              "sorted structure takes about log n comparisons, where scanning the table "
              "takes n, so the gap grows with the table rather than with the machine.",
              "The copy is not free: every insert, update and delete has to maintain it. "
              "An index on a column you never filter by buys nothing and costs on every "
              "write."],
        strip="an index buys reads with writes",
        note="Index the columns in your WHERE clause, and count the writes you pay for.",
        panel="sorted means fewer steps",
        fig={"k": "bars", "args": {
            "rows": [["scan the table", 1000000, "caution"],
                     ["index lookup", 20, "ok"]],
            "vmax": 1000000, "unit": "",
            "note_text": "Illustrative: a million rows is about 20 steps down a sorted "
                         "index, and a million in a scan."}},
    ),
    ex1=dict(
        title="The same table, with and without the index",
        intro=["The scan grows with the table and the index grows with its logarithm: "
               "ten times the rows is one more step, not ten times the work."],
        rows=[["rows", "steps scanning", "steps with an index"],
              ["1,000", "1,000", "10"],
              ["1,000,000", "1,000,000", "20"]],
        cols=_cols(1.6, 2.0, 2.2),
        foot="1,000 rows is about 10 steps down the index and 1,000,000 is about 20, "
             "while the scan grows a thousand times for the same change in the table.",
        note="Illustrative sizes; the log n cost is the lesson's.",
        panel="the scan and the index",
        fig={"k": "bars", "args": {
            "rows": [["1,000 rows, scanned", 1000, "caution"],
                     ["1,000 rows, indexed", 10, "ok"]],
            "vmax": 1000, "unit": "",
            "note_text": "A thousand rows is a thousand steps in a scan and about ten "
                         "down the index."}},
    ),
    mistake=dict(
        title="An index on a column nobody filters",
        body=["Adding indexes until the query gets faster is how a database ends up with "
              "twenty indexes and slow writes. Each one is maintained on every insert, "
              "and only the ones matching a filter earn that cost.",
              "Read the plan before and after. If the plan did not change, the index is "
              "not being used, and dropping it is the improvement."],
        chips=[("the WHERE column", "ok"), ("every column", "caution")],
        side=["The plan uses it.",
              "Writes pay for it."],
        panel="the cost without the read",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["writes slow down", "reads unchanged", "the plan is the same"],
            "cause": "An index on a column no query filters by.",
            "check": "Read the plan before and after; if it did not change, drop it.",
            "note_text": "An index earns its writes only by changing a plan."}},
    ),
    s2=dict(
        body=["Keeping a total on the parent row saves a join and creates a second copy "
              "of a fact. The copy is cheap to read and it needs an owner: something has "
              "to recalculate it, and something has to decide which number wins when the "
              "two disagree.",
              "Measure first. A join over an indexed key is often fast enough that the "
              "copy is not worth its risk, and a copy nobody measured is a guess with a "
              "maintenance cost."],
        strip="measure first, then copy",
        note="A duplicated value is a decision you must maintain forever.",
        panel="the total that can disagree",
        fig={"k": "steps", "args": {
            "steps": [["the order rows", "the source of truth"],
                      ["the stored total", "a copy beside the parent"],
                      ["when they disagree", "which one wins?"]],
            "gate": 1}},
    ),
    ex2=dict(
        title="The copy is cheaper, and it has an owner",
        intro=["Two ways to read the same total, and the cost that does not show up in "
               "the query plan."],
        rows=[["read", "from rows", "from a copy"],
              ["cost", "a sum", "one read"],
              ["risk", "none", "it drifts"],
              ["who keeps it", "the table", "a job"]],
        cols=_cols(1.7, 1.9, 1.9),
        foot="The copy saves the sum and it needs a trigger or a scheduled job to stay "
             "true, plus a rule for which number wins when the copy and the rows "
             "disagree.",
        panel="the copy and its owner",
        fig={"k": "steps", "args": {
            "steps": [["recalculate on write", "a trigger, paid per write"],
                      ["recalculate in a job", "a delay you choose"],
                      ["never", "the two drift apart"]],
            "gate": 1}},
    ),
    q=dict(
        text="A query scans 1,000,000 rows and takes 400 ms. With an index on the filter "
             "column it takes 4 ms. How many times faster is the read, and what does "
             "every insert pay?",
        hint="Times faster = the slow time divided by the fast time.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["scan", "400 ms"], ["index", "4 ms"],
                   ["times faster", ""], ["what an insert pays", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="100",
        panel="a hundred times faster",
        headline="is the read with the index: 400 ms becomes 4 ms, and every insert now "
                 "also updates the index.",
        body=["400 \u00f7 4 = 100, so the read is a hundred times faster. The insert "
              "pays for it: the index is a second copy, and every row written has to be "
              "placed in it.",
              "The trade is worth it when the column is filtered far more often than it "
              "is written, and it is a loss when it is the other way round. That is why "
              "you count both before you add the second index."],
        fig={"k": "bars", "args": {
            "rows": [["without the index", 400, "caution"],
                     ["with the index", 4, "ok"]],
            "vmax": 400, "unit": " ms",
            "note_text": "400 ms against 4 ms on the same query, before the write cost."}},
    ),
    summary=[
        ("An index is a sorted copy.",
         "It finds a row in about log n steps instead of n, which is why it matters more "
         "as the table grows."),
        ("Every write pays for it.",
         "An index on a column no query filters by costs on every insert and saves no "
         "read."),
        ("A copy needs an owner.",
         "A stored total is cheap to read and needs a rule for when it is recalculated "
         "and which number wins."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["1,000,000 and 20 steps", "illustrative size, log\u2082 of it"],
              ["1,000 and 10 steps", "illustrative size, log\u2082 of it"],
              ["400 ms and 4 ms", "the question's own timings"],
              ["100 times", "400 \u00f7 4"]],
        note="Sources: PostgreSQL Documentation - Indexes.",
    ),
)

SPECS["advanced-sql"] = dict(
    objectives=[
        ("Know which clause sees what",
         "WHERE picks rows before grouping, HAVING picks groups after, and a row rejected "
         "by WHERE never reaches an aggregate."),
        ("Count rows or count values",
         "COUNT(*) counts rows and COUNT(DISTINCT col) counts values, and the two answers "
         "are different questions."),
        ("Read the query as a pipeline",
         "Rows are filtered, grouped, filtered again and sorted, and each stage sees only "
         "what the one before it left."),
    ],
    s1=dict(
        body=["One query answers one question. SELECT reads the columns, WHERE picks the "
              "rows, GROUP BY builds the groups, HAVING filters the groups and ORDER BY "
              "sorts what is left.",
              "The result of a grouped query holds one row per group, so any column in "
              "SELECT has to be in GROUP BY or inside an aggregate. That rule is what "
              "stops a query returning a value that belongs to no particular row."],
        strip="WHERE picks rows, HAVING picks groups",
        note="Say whether you are counting rows or counting values.",
        panel="one row per group",
        fig={"k": "steps", "args": {
            "steps": [["SELECT", "the columns to read"],
                      ["WHERE", "which rows take part"],
                      ["GROUP BY", "how the rows are grouped"],
                      ["HAVING", "which groups survive"]]}},
    ),
    ex1=dict(
        title="Two counts, two questions",
        intro=["The same column can be counted as rows or as distinct values, and the "
               "answers are not close."],
        rows=[["question", "clause", "answer"],
              ["how many enrolments?", "COUNT(*)", "100"],
              ["how many students?", "COUNT(DISTINCT)", "7"]],
        cols=_cols(2.0, 2.6, 1.2),
        foot="100 enrolment rows belong to 7 students: COUNT(*) counts rows and "
             "COUNT(DISTINCT student_id) counts values, so the average is 100 \u00f7 7 "
             "= 14.3 enrolments each.",
        note="Illustrative counts; the two clauses are the lesson's.",
        panel="the count and the count",
        fig={"k": "bars", "args": {
            "rows": [["rows", 100, "ok"], ["students", 7, "ink"]],
            "vmax": 100, "unit": "",
            "note_text": "100 rows and 7 students: 14.3 enrolments each on average."}},
    ),
    mistake=dict(
        title="A row condition in the wrong clause",
        body=["Moving a condition between WHERE and HAVING changes the answer, not just "
              "the speed. A row condition in HAVING runs after the counting, so the rows "
              "it should have removed were already counted.",
              "The question to ask is which thing the condition is about: a row or a "
              "group. A condition on a column is a row condition; a condition on COUNT "
              "or SUM is a group condition."],
        chips=[("about a row", "ok"), ("about a group", "ok")],
        side=["WHERE, before counting.",
              "HAVING, after counting."],
        panel="a row or a group?",
        fig={"k": "symptom_cause", "args": {
            "symptom": ["the count changes", "the filter moved", "the same data"],
            "cause": "A row condition written in HAVING, or a group condition in WHERE.",
            "check": "Ask: is this condition about a row or about a group?",
            "note_text": "Both clauses filter; only one of them filters before the "
                         "count."}},
    ),
    s2=dict(
        body=["Rows are filtered, then grouped, then filtered again, then sorted. The "
              "pipeline explains the result: a row rejected by WHERE never reaches a "
              "group, so no aggregate can see it.",
              "LIMIT without ORDER BY returns an arbitrary set, because the database "
              "owes you no order. If the answer changes between runs, the missing clause "
              "is ORDER BY."],
        strip="filter, group, filter again, sort",
        note="If the answer changes between runs, you are missing an ORDER BY.",
        panel="the pipeline, in order",
        fig={"k": "steps", "args": {
            "steps": [["the table", "every row"],
                      ["WHERE", "rows removed"],
                      ["GROUP BY", "groups built"],
                      ["HAVING", "groups removed"],
                      ["ORDER BY", "the order of the result"]],
            "gate": 3}},
    ),
    ex2=dict(
        title="Each stage sees what the one before it left",
        intro=["The counts here are illustrative: 100 orders, 64 of them paid, 12 "
               "customers, and 4 customers with more than five paid orders."],
        rows=[["stage", "rows in", "rows out"],
              ["the table", "100", "100"],
              ["WHERE paid", "100", "64"],
              ["GROUP BY customer", "64", "12"],
              ["HAVING over five", "12", "4"]],
        cols=_cols(2.2, 1.5, 1.5),
        foot="64 of the 100 rows are paid, they fall into 12 customer groups, and 4 of "
             "those groups hold more than five paid orders. The 36 unpaid rows were "
             "invisible to every count.",
        note="Illustrative counts, not the lesson's own data.",
        panel="each stage sees fewer",
        fig={"k": "bars", "args": {
            "rows": [["the table", 100, "ink"], ["after WHERE", 64, "ok"],
                     ["groups built", 12, "ok"], ["groups returned", 4, "caution"]],
            "vmax": 100, "unit": "",
            "note_text": "100 rows, 64 after the filter, 12 groups, and 4 groups "
                         "returned."}},
    ),
    q=dict(
        text="A table holds 500 orders. WHERE keeps the 200 paid ones, they form 25 "
             "customer groups, and HAVING COUNT(*) > 3 keeps 6 of those groups. How many "
             "rows reach GROUP BY, how many groups are built, and how many are returned?",
        hint="Each clause sees only what the one before it left.",
        work_title="work it out here",
        work_rows=[["step", "your answer"], ["rows in the table", "500"],
                   ["rows after WHERE", ""], ["groups built", ""],
                   ["groups returned", ""]],
        work_cols=_cols(2.1, 1.5),
        foot="Work it out before the next slide.",
    ),
    ans=dict(
        bignum="200",
        panel="two hundred rows",
        headline="reach GROUP BY: the 300 rows WHERE removed never entered a group, so "
                 "no count can see them.",
        body=["500 rows in the table, 200 paid ones through WHERE, 25 customer groups "
              "built from them, and 6 groups left after HAVING COUNT(*) > 3.",
              "The 300 unpaid rows are not counted and not excluded by HAVING: they were "
              "already gone. Moving that condition to HAVING would count all 500 first "
              "and give a different answer."],
        fig={"k": "bars", "args": {
            "rows": [["rows in the table", 500, "ink"],
                     ["rows after WHERE", 200, "ok"],
                     ["groups built", 25, "ok"],
                     ["groups returned", 6, "caution"]],
            "vmax": 500, "unit": "",
            "note_text": "500 rows, 200 through the filter, 25 groups, 6 returned."}},
    ),
    summary=[
        ("WHERE filters rows, HAVING filters groups.",
         "A row rejected by WHERE never reaches an aggregate, which is why the same "
         "condition in the two places gives different answers."),
        ("Rows and values are different counts.",
         "COUNT(*) counts rows and COUNT(DISTINCT col) counts values: 100 enrolment rows "
         "belong to 7 students."),
        ("The clauses are a pipeline.",
         "Filter, group, filter again, sort. Each stage sees only what the one before it "
         "left."),
    ],
    source=dict(
        title="Where these numbers come from",
        rows=[["Number", "Where it comes from"],
              ["100 rows, 7 students", "illustrative, said so on the slide"],
              ["100, 64, 12 and 4", "illustrative, said so on the slide"],
              ["500, 200, 25 and 6", "the question's own numbers"]],
        note="Sources: PostgreSQL Documentation - SELECT.",
    ),
)

def build(lesson, spec, out):
    scenes = lesson["scenes"]
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    total = 15 if spec.get("s4") else (12 if spec.get("s3") else 11)
    _cur = lesson["curriculum"]["en"]
    if "—" in _cur:
        code, course = [x.strip() for x in _cur.split("—", 1)]
    else:
        code, course = "", _cur.strip()
    _dom = lesson["domain"]["en"].upper()
    _grade_lbl = lesson["grade"]["en"].upper()
    if _grade_lbl.endswith(_dom):
        _grade_lbl = _grade_lbl[: -len(_dom)].rstrip(" \u00b7").strip()

    def chrome(slide, n):
        rect(slide, M, Inches(6.85), W - 2 * M, Inches(0.012), fill=LINE)
        text(slide, M, Inches(6.96), Inches(8.4), Inches(0.28),
             [code + "  ·  " + course if code else course], size=10,
             color=INK_3, font=MONO)
        text(slide, W - M - Inches(1.3), Inches(6.96), Inches(1.3), Inches(0.28),
             [str(n) + " / " + str(total)], size=10, color=INK_3, font=MONO,
             align=PP_ALIGN.RIGHT)

    _n = [0]

    def nxt(slide):
        _n[0] += 1
        chrome(slide, _n[0])

    def head(slide, eyebrow, title, size=32):
        text(slide, M, Inches(0.42), Inches(9.6), Inches(0.28),
             [eyebrow.upper()], size=11, color=TEAL, bold=True, font=MONO)
        text(slide, M, Inches(0.78), Inches(11.6), Inches(1.0), [title], size=size,
             color=INK, bold=True, spacing=1.02)

    def draw_fig(slide, fig, px, py, pw, ph):
        if isinstance(fig, dict):
            FIGURES[fig["k"]](slide, px, py, pw, ph, **fig.get("args", {}))
        else:
            FIGURES[fig](slide, px, py, pw, ph)

    def fig_key(fig):
        return fig["k"] if isinstance(fig, dict) else fig

    def panel_box(slide, title, fig_name, box=PANEL):
        px, py, pw, ph = box
        key = fig_key(fig_name)
        if key in SCALED and "drawn to scale" not in title:
            title = (title + "  \u00b7  drawn to scale") if title else "drawn to scale"
        panel(slide, px, py, pw, ph, title)
        draw_fig(slide, fig_name, px, py, pw, ph)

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
         [(code + "  ·  " if code else "")
          + _dom + ("  ·  " + _grade_lbl if _grade_lbl else "")], size=12, color=TEAL, bold=True,
         font=MONO)
    text(sl, Inches(0.95), Inches(1.85), Inches(11.4), Inches(1.6),
         spec.get("cover_title") or [lesson["title"]["en"]], size=48, color=INK,
         bold=True, spacing=1.0)
    text(sl, Inches(0.95), Inches(3.5), Inches(9.6), Inches(1.4),
         [lesson["subtitle"]["en"]], size=19, color=INK_2, spacing=1.35)
    rect(sl, Inches(0.95), Inches(5.15), Inches(11.4), Inches(0.022), fill=TEAL)
    text(sl, Inches(0.95), Inches(5.35), Inches(11.4), Inches(0.34), [course],
         size=15, color=TEAL, bold=True)
    text(sl, Inches(0.95), Inches(5.72), Inches(11.4), Inches(0.3),
         ["Source: " + strip_tags(scenes[0]["source"])], size=12, color=INK_3,
         font=MONO)
    nxt(sl)

    # ---- 2. objectives ----------------------------------------------------
    sl = blank(prs)
    head(sl, "This lesson", "By the end of this lesson you can")
    _no = len(spec["objectives"])
    y = Inches(2.15) if _no <= 3 else Inches(1.62)
    _ostep = Inches(1.42) if _no <= 3 else Inches(1.22)
    _osize = 22 if _no <= 3 else 20
    for i, (title, detail) in enumerate(spec["objectives"], 1):
        chip(sl, M, y + Inches(0.04), Inches(0.52), Inches(0.52), str(i), size=18)
        text(sl, Inches(1.6), y, Inches(10.6), Inches(0.42), [title], size=_osize,
             color=INK, bold=True)
        text(sl, Inches(1.6), y + Inches(0.46), Inches(10.6), Inches(0.6),
             [detail], size=15 if _no > 3 else 16, color=INK_2, spacing=1.2)
        y += _ostep
    nxt(sl)

    # ---- 3. concept one ---------------------------------------------------
    c1 = spec["s1"]
    sl = blank(prs)
    head(sl, "Scene 1 · concept", scenes[0]["title"]["en"])
    para(sl, Inches(1.95), c1["body"], size=17, h=Inches(2.3))
    if c1.get("chips"):
        chips_row(sl, Inches(4.42), c1["chips"],
                  size=c1.get("chip_size", 11),
                  w=Inches(c1.get("chip_w", 1.78)))
    elif c1.get("strip"):
        strip_box(sl, Inches(4.35), c1["strip"])
    if c1.get("note"):
        small_note(sl, Inches(5.35), c1["note"])
    panel_box(sl, c1["panel"], c1["fig"])
    nxt(sl)

    # ---- 4. worked example one -------------------------------------------
    e1 = spec["ex1"]
    sl = blank(prs)
    head(sl, "Scene 1 · worked example", e1["title"])
    para(sl, Inches(1.85), e1["intro"], size=15, h=Inches(1.1), spacing=1.3)
    rows = e1["rows"]
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(2.95), COL_W, rows, e1["cols"], size=13, row_h=rh,
          body_font=e1.get("body_font"))
    small_note(sl, Inches(2.95) + rh * len(rows) + Inches(0.16), e1["foot"],
               size=13)
    panel_box(sl, e1["panel"], e1["fig"])
    nxt(sl)

    # ---- 5. the mistake (placed after the last worked example) ------------
    def emit_mistake():
        mk = spec["mistake"]
        sl = blank(prs)
        head(sl, "The mistake", mk["title"])
        para(sl, Inches(1.9), mk["body"], size=16, h=Inches(2.7), spacing=1.34)
        if len(mk["chips"]) == 3:
            for i, (label, kind) in enumerate(mk["chips"]):
                badge(sl, M, Inches(4.55) + Inches(0.52) * i, Inches(2.5),
                      Inches(0.42), label, kind)
            text(sl, M + Inches(2.75), Inches(4.75), Inches(2.9), Inches(1.2),
                 mk["side"], size=15, color=INK_3, spacing=1.35)
        else:
            for i, (label, kind) in enumerate(mk["chips"]):
                cy = Inches(4.95) + Inches(0.6) * i
                badge(sl, M, cy, Inches(3.2), Inches(0.5), label, kind, size=12)
                if i < len(mk["side"]):
                    text(sl, M + Inches(3.4), cy + Inches(0.09), Inches(2.4),
                         Inches(0.4), [mk["side"][i]], size=15, color=INK_3)
        panel_box(sl, mk["panel"], mk["fig"])
        nxt(sl)

    if not spec.get("s4"):
        emit_mistake()

    # ---- 6. concept two ---------------------------------------------------
    c2 = spec["s2"]
    sl = blank(prs)
    head(sl, "Scene 2 · concept", scenes[1]["title"]["en"])
    para(sl, Inches(1.9), c2["body"], size=17, h=Inches(2.35))
    if c2.get("chips"):
        chips_row(sl, Inches(4.42), c2["chips"], size=c2.get("chip_size", 9.5),
                  w=Inches(c2.get("chip_w", 1.04)),
                  h=Inches(0.46))
    elif c2.get("strip"):
        strip_box(sl, Inches(4.35), c2["strip"])
    if c2.get("note"):
        small_note(sl, Inches(5.35), c2["note"])
    panel_box(sl, c2["panel"], c2["fig"])
    nxt(sl)

    # ---- 7. worked example two -------------------------------------------
    e2 = spec['ex2']
    sl = blank(prs)
    head(sl, 'Scene 2 · worked example', e2['title'])
    para(sl, Inches(1.85), e2['intro'], size=15, h=Inches(1.1), spacing=1.3)
    rows = e2['rows']
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(3.0), COL_W, rows, e2['cols'], size=13, row_h=rh,
          body_font=e2.get('body_font'))
    small_note(sl, Inches(3.0) + rh * len(rows) + Inches(0.16), e2['foot'],
               size=12.5)
    if e2.get('note'):
        text(sl, M, Inches(6.28), COL_W, Inches(0.34), [e2['note']], size=10,
             color=INK_3, font=MONO, spacing=1.2)
    panel_box(sl, e2['panel'], e2['fig'])
    nxt(sl)

    # ---- 8. concept three (optional third scene) --------------------------
    if spec.get("s3") and not spec.get("s4"):
        c3 = spec["s3"]
        sl = blank(prs)
        head(sl, c3.get("eyebrow", "Scene 3 \u00b7 concept"),
             c3.get("title") or scenes[2]["title"]["en"])
        para(sl, Inches(1.9), c3["body"], size=17, h=Inches(2.35))
        if c3.get("chips"):
            chips_row(sl, Inches(4.42), c3["chips"],
                      size=c3.get("chip_size", 9.5),
                      w=Inches(c3.get("chip_w", 1.04)),
                      h=Inches(0.46))
        elif c3.get("strip"):
            strip_box(sl, Inches(4.35), c3["strip"])
        if c3.get("note"):
            small_note(sl, Inches(5.35), c3["note"])
        panel_box(sl, c3["panel"], c3["fig"])
        nxt(sl)

    # ---- 8b. scenes three and four, each a concept and an example ---------
    if spec.get("s4"):
        for idx, (ckey, ekey) in enumerate((("s3", "ex3"), ("s4", "ex4")), start=3):
            cX = spec[ckey]
            sl = blank(prs)
            head(sl, "Scene %d \u00b7 concept" % idx,
                 cX.get("title") or scenes[idx - 1]["title"]["en"])
            para(sl, Inches(1.9), cX["body"], size=17, h=Inches(2.35))
            if cX.get("chips"):
                chips_row(sl, Inches(4.42), cX["chips"],
                          size=cX.get("chip_size", 9.5),
                          w=Inches(cX.get("chip_w", 1.04)),
                          h=Inches(0.46))
            elif cX.get("strip"):
                strip_box(sl, Inches(4.35), cX["strip"])
            if cX.get("note"):
                small_note(sl, Inches(5.35), cX["note"])
            panel_box(sl, cX["panel"], cX["fig"])
            nxt(sl)

            eX = spec[ekey]
            sl = blank(prs)
            head(sl, "Scene %d \u00b7 worked example" % idx, eX["title"])
            para(sl, Inches(1.85), eX["intro"], size=15, h=Inches(1.1),
                 spacing=1.3)
            rows = eX["rows"]
            rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
            table(sl, M, Inches(3.0), COL_W, rows, eX["cols"], size=13,
                  row_h=rh, body_font=eX.get("body_font"))
            small_note(sl, Inches(3.0) + rh * len(rows) + Inches(0.16),
                       eX["foot"], size=12.5)
            if eX.get("note"):
                text(sl, M, Inches(6.28), COL_W, Inches(0.34), [eX["note"]],
                     size=10, color=INK_3, font=MONO, spacing=1.2)
            panel_box(sl, eX["panel"], eX["fig"])
            nxt(sl)
        emit_mistake()

    # ---- 9. your turn -----------------------------------------------------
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
    nxt(sl)

    # ---- 9. answer --------------------------------------------------------
    an = spec['ans']
    sl = blank(prs)
    rect(sl, 0, 0, W, H, fill=SURFACE_2)
    rect(sl, 0, 0, Inches(0.22), H, fill=TEAL)
    text(sl, Inches(0.95), Inches(1.05), Inches(8.0), Inches(0.3), ['ANSWER'],
         size=12, color=TEAL, bold=True, font=MONO)
    big = an['bignum']
    if len(big) <= 3:
        size = 96
    elif len(big) <= 6:
        size = 76
    else:
        # a whole pattern as the answer: small enough to stay inside 2.85 in
        size = 32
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
    atitle = an.get('panel') or ""
    if fig_key(an['fig']) in SCALED and "drawn to scale" not in atitle:
        atitle = (atitle + "  \u00b7  drawn to scale") if atitle else "drawn to scale"
    panel(sl, Inches(6.9), Inches(1.0), Inches(5.6), Inches(4.9), atitle or None)
    draw_fig(sl, an['fig'], Inches(6.9), Inches(1.0), Inches(5.6), Inches(4.9))
    nxt(sl)

    # ---- 10. summary ------------------------------------------------------
    sl = blank(prs)
    _words = {1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five'}
    head(sl, 'Summary', '%s things to keep' % _words.get(len(spec['summary']), len(spec['summary'])))
    _ns = len(spec['summary'])
    y = Inches(2.05) if _ns <= 3 else Inches(1.72)
    _h = Inches(1.35) if _ns <= 3 else Inches(1.12)
    _step = Inches(1.55) if _ns <= 3 else Inches(1.26)
    for i, (title, detail) in enumerate(spec['summary'], 1):
        rect(sl, M, y, Inches(11.6), _h, fill=SURFACE_2, line=LINE,
             radius=0.05)
        rect(sl, M, y + Inches(0.08), Inches(0.07), _h - Inches(0.16), fill=TEAL)
        text(sl, Inches(1.25), y + Inches(0.16), Inches(10.9), Inches(0.4),
             [title], size=20, color=INK, bold=True)
        text(sl, Inches(1.25), y + Inches(0.58), Inches(10.9), Inches(0.5),
             [detail], size=15, color=INK_2, spacing=1.2)
        y += _step
    nxt(sl)

    # ---- 11. source -------------------------------------------------------
    src = spec['source']
    sl = blank(prs)
    head(sl, 'Source', src['title'])
    rows = src['rows']
    rh = Inches(0.36) if len(rows) > 6 else Inches(0.42)
    table(sl, M, Inches(2.15), Inches(11.4), rows,
          [Inches(4.6), Inches(6.8)], size=13, centre_body=False, row_h=rh,
          body_font=BODY)
    text(sl, M, Inches(2.15) + rh * len(rows) + Inches(0.35), Inches(11.4),
         Inches(0.6), [src['note']], size=12, color=INK_3, spacing=1.3)
    text(sl, M, Inches(6.35), Inches(11.4), Inches(0.4),
         ['Everything here is a shape, a text box or a table: edit any of it '
          'in PowerPoint.'], size=12, color=INK_3)
    nxt(sl)

    _strip_theme_style(prs)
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
