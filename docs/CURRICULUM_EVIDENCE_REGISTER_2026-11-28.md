# Curriculum evidence review — 28 November 2026

## Scope and evidence standard

This register is an **incomplete, evidence-graded review** of the EBDA Learning question banks against the two curriculum folders supplied by the school. It must not be represented as an item-by-item sign-off or as verification of 50 independent textbook questions per lesson. The current practice engines frequently generate 50 interactions by repeating a smaller set of concepts with different question formats.

**Primary sources**
- Grade-organized curricula (Years 1–3): https://drive.google.com/drive/folders/1mt16svQM1lV3rhQpTcUMWOSbOwIHeazK
- Subject-organized curricula and question banks: https://drive.google.com/drive/folders/1hV-zYMCGaqlE-99RHy3eQZzdIiTSoUfq

## Source-backed examples checked against retrieved documents

| Subject | Grade | Curriculum evidence | Assessment status |
| --- | --- | --- | --- |
| Social Studies | 2 | [2026–2027 Term 1 textbook](https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view): Unit 1, Lesson 1 “موقع مصر وأهميته” begins p. 5. The book explicitly covers Egypt's geographic and astronomical location. Unit 2 lessons begin pp. 36, 45, 53. | **Concept aligned** for the location and named unit themes. Question wording and distractors still need item-level assessment. |
| Business English | 3 | [English AI(SB)-1](https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view): Unit 1, Lesson 3 “Visualizing Data” lists listening to a business presentation and writing a performance report on trends. | **Topic aligned, assessment coverage partial**: vocabulary-only items do not establish listening/writing competency. |
| Economics | 3 | [Economics source bank](https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view); the implementation uses original numerical scenarios to practice supply/demand, equilibrium and project feasibility. | **Concept practice, not verified publisher items**. Numeric values are original; each question needs page-level matching and answer validation. |
| Civics | 1 | [Curriculum file](https://drive.google.com/file/d/1GTNjX05pYM9J51nn0LRj6eGwRT425nwq/view) previously recorded as 2025–2026 while implementation metadata references 2023–2024. | **Edition conflict — not certified for 2026–2027** until the correct source is identified. |

## Structural findings

- `social-studies-practice.js` programmatically produces 50 prompts from concept/definition pairs with multiple-choice, fill-in and true/false variants. They are not 50 distinct publisher questions.
- `economics-practice.js` also produces 50 variants per lesson and injects teacher-authored numerical cases. Its current public disclaimer correctly says the numerical examples are original.
- `business-english-practice.js` primarily tests technical vocabulary. The official student book also expects listening, speaking, project delivery and writing.
- `question-bank-audit.js` already defines `curriculumReferences`, but a matching predicate on a concept/definition alone is **not proof** that the exact question is drawn from the official page or that it is suitable for a formal exam.
- `curriculum-audit.js` documents 116 AI Data Engineering sessions, 50 generated activities each; all 18 units explicitly remain **PARTIAL** on full rubric acceptance.
- The prior 24 referenced question templates in three lessons are a limited sample, not bank-wide certification.

## Acceptance criteria for each item

Each candidate question should include:
1. Grade, academic year, semester, subject, unit and lesson.
2. Source file URL and source edition; an exact page, activity or section locator where available.
3. Question stem, answer, distractors and explanation, checked against source content.
4. Review outcome: **VERIFIED_CONCEPT**, **VERIFIED_ITEM**, **SUPPLEMENTARY**, **EDITION_CONFLICT**, **OUT_OF_SCOPE**, or **NEEDS_REVIEW**. `VERIFIED_ITEM` requires question-by-question evidence, not merely a keyword match.
5. Reviewer and review date, if human academic sign-off has occurred.

**Default disposition:** all unreviewed questions remain `NEEDS_REVIEW`; generated examples may be `SUPPLEMENTARY` even when concept aligned. Do not claim formal academic approval.

## CI / deployment observation (28 November 2026)

At commit `4f063e14f155ee51c76beb5dc230d3221fedb901`, [Validate & Publish](https://github.com/mostafaatteef-eng/NTSS/actions/runs/46156750511) reported **success**, while [Security Regression](https://github.com/mostafaatteef-eng/NTSS/actions/runs/46156750533) reported **failure** (62 passed, 4 failed). The failures occur in historical file-hash / allowed-change assertions in `content-release-tests.cjs`, `math-release-tests.cjs` (2), and `physics-slider-tests.cjs`. They must be reviewed as historical release-contract drift, rather than silently removed or reported as security vulnerabilities without supporting evidence.

The CI outcome is **not** a comprehensive curriculum audit nor independent confirmation of live browser cache freshness.
