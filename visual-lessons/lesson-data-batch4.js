/* EBDA Visual Lessons — batch 4 of the 54-lesson generalisation.
 *
 * Curriculum order, continuing from batch 3: the last three database lessons, the
 * whole statistics unit, and the first lesson of data sourcing.
 * `2:1:2` (database schemas) and `2:1:5` (practical SQL) stay out: the reference
 * lesson `databases` already teaches both scene by scene.
 *
 * Content rules unchanged: one idea per scene, every number comes from the figure
 * or the simulation itself, every scene names its source, and a simulation is
 * never described as a real run.
 */
(function () {
  "use strict";
  if (!window.VL_LESSONS || !Array.isArray(window.VL_LESSONS.lessons)) return;

  window.VL_LESSONS.lessons.push(
    /* ================= 2:1:3 Database keys ================= */
    {
      id: "db-keys",
      key: "2:1:3",
      mark: "PK",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U2-L02 — Database keys", ar: "G02-U2-L02 — مفاتيح قواعد البيانات" },
      title: { en: "A key is a row's identity", ar: "المفتاح هو هوية الصف" },
      subtitle: {
        en: "One column decides which row you mean; another column decides which row it belongs to.",
        ar: "عمود بيحدد أنهي صف تقصده، وعمود تاني بيحدد الصف ده تابع لمين.",
      },
      scenes: [
        {
          id: "identity",
          sim: "er",
          title: { en: "Primary key and foreign key", ar: "المفتاح الأساسي والمفتاح الخارجي" },
          caption: {
            en: "student_id names a student, class_id points at a class. The chips highlight each role in the same model.",
            ar: "<span dir=ltr>student_id</span> بيميّز الطالب، و<span dir=ltr>class_id</span> بيشاور على الفصل. الأزرار بتوضّح دور كل عمود في نفس المخطط.",
          },
          body: [
            { en: "A primary key must be unique and never null: it is how the database knows which row you mean.", ar: "المفتاح الأساسي لازم يكون فريد ومش فاضي: بيه القاعدة بتعرف أنهي صف تقصده." },
            { en: "ENROLLMENTS carries two foreign keys plus the term, so its primary key is the three columns together: one student in one class in one term.", ar: "جدول <span dir=ltr>ENROLLMENTS</span> شايل مفتاحين خارجيين مع الترم، فمفتاحه الأساسي التلاتة مع بعض: طالب في فصل في ترم واحد." },
          ],
          keyline: { en: "A row with no primary key has no name the database can use.", ar: "صف من غير مفتاح أساسي مفيش اسم تقدر القاعدة تناديه بيه." },
          source: "PostgreSQL Documentation — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
        {
          id: "relation",
          diagram: "database-relationships",
          title: { en: "The relationship lives in the foreign key", ar: "العلاقة عايشة في المفتاح الخارجي" },
          caption: {
            en: "One class has many students; the foreign key is what makes that sentence true in the data.",
            ar: "الفصل الواحد فيه طلاب كتير، والمفتاح الخارجي هو اللي بيخلّي الجملة دي صحيحة في البيانات.",
          },
          body: [
            { en: "A foreign key stops a student row from pointing at a class that does not exist: the database refuses the insert.", ar: "المفتاح الخارجي بيمنع صف طالب يشاور على فصل مش موجود: القاعدة بترفض الإدخال." },
            { en: "Deleting a parent row with children needs a decision: refuse, cascade, or set null. The default is refuse, and that is usually right.", ar: "حذف صف أب ليه أبناء محتاج قرار: يترفض، أو يتحذف معاه، أو يبقى فاضي. الافتراضي إنه يترفض، وده غالبًا الصح." },
          ],
          keyline: { en: "Without the foreign key the relationship is an intention, not a fact.", ar: "من غير المفتاح الخارجي العلاقة بتبقى نيّة مش حقيقة." },
          source: "PostgreSQL Documentation — CREATE INDEX, <span dir=\"ltr\">postgresql.org/docs/current/sql-createindex.html</span>",
        },
      ],
    },

    /* ================= 2:2:3 Views and triggers ================= */
    {
      id: "db-views",
      key: "2:2:3",
      mark: "VW",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L04 — Views and triggers", ar: "G02-U3-L04 — العروض والمشغلات" },
      title: { en: "Saved queries and automatic code", ar: "استعلامات محفوظة وكود بيشتغل لوحده" },
      subtitle: {
        en: "A view saves the question, not the answer. A trigger runs code you did not call.",
        ar: "العرض بيحفظ السؤال مش الإجابة. والمشغّل بينفّذ كود إنت ما ناديتهوش.",
      },
      scenes: [
        {
          id: "view",
          sim: "sql",
          title: { en: "A view is a stored SELECT", ar: "العرض استعلام محفوظ" },
          caption: {
            en: "The view is not a copy of the rows: every time you read it, the clauses run again on the current data.",
            ar: "العرض مش نسخة من الصفوف: كل مرة تقراه، الجمل بتتنفذ تاني على البيانات الحالية.",
          },
          body: [
            { en: "The clauses here run against the sample tables in the browser, so what you see is what those clauses return.", ar: "الجمل دي بتتنفذ على جداول العينة جوه المتصفح، فاللي بتشوفه هو اللي الجمل بترجّعه فعلًا." },
            { en: "A materialized view stores the result instead: reading it is fast, and it is stale until someone refreshes it.", ar: "العرض المادي بيخزّن النتيجة بدل كده: قراءته سريعة، وبيبقى قديم لحد ما حد يحدّثه." },
          ],
          keyline: { en: "A view saves typing, not computing.", ar: "العرض بيوفّر الكتابة، مش الحساب." },
          source: "PostgreSQL Documentation — CREATE VIEW, <span dir=\"ltr\">postgresql.org/docs/current/sql-createview.html</span>",
        },
        {
          id: "trigger",
          diagram: "sql-query",
          title: { en: "A trigger runs after the event", ar: "المشغّل بيشتغل بعد الحدث" },
          caption: {
            en: "The trigger fires with the INSERT, UPDATE or DELETE, and its order and condition decide what the row becomes.",
            ar: "المشغّل بيشتغل مع الإدخال أو التعديل أو الحذف، وترتيبه وشرطه هما اللي بيحددوا الصف هيبقى إيه.",
          },
          body: [
            { en: "A constraint is part of the table and cannot be skipped. A trigger is code: it can be disabled, and then the rule it guarded is gone.", ar: "القيد جزء من الجدول ومش ممكن يتخطى. المشغّل كود: ممكن يتوقف، وساعتها القاعدة اللي كان بيحرسها بتختفي." },
            { en: "A trigger that writes to a second table runs inside the same transaction, so a failure undoes both writes.", ar: "المشغّل اللي بيكتب في جدول تاني بيشتغل جوه نفس المعاملة، فلو فشل، الكتابتين بيترجعوا." },
          ],
          keyline: { en: "A trigger nobody knows about costs more than the problem it solves.", ar: "المشغّل اللي محدش يعرف عنه حاجة أغلى من المشكلة اللي بيحلها." },
          source: "PostgreSQL Documentation — CREATE TRIGGER, <span dir=\"ltr\">postgresql.org/docs/current/sql-createtrigger.html</span>",
        },
      ],
    },

    /* ================= 2:2:4 Database security ================= */
    {
      id: "db-security",
      key: "2:2:4",
      mark: "GR",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L05 — Database security", ar: "G02-U3-L05 — أمان قواعد البيانات" },
      title: { en: "Give the least, check the most", ar: "أقل صلاحية، وأكتر مراجعة" },
      subtitle: {
        en: "Every role gets the privileges it needs and nothing else, and every privileged action leaves a trace.",
        ar: "كل دور بياخد الصلاحيات اللي محتاجها وبس، وكل تصرف بصلاحية عالية بيسيب أثر.",
      },
      scenes: [
        {
          id: "grants",
          diagram: "db-grants",
          title: { en: "Who may touch which table", ar: "مين يقدر يلمس أنهي جدول" },
          caption: {
            en: "Three roles, three tables, one rule: grant what the job needs, and deny the rest by default.",
            ar: "تلات أدوار، تلات جداول، وقاعدة واحدة: امنح اللي الشغل محتاجه، والباقي ممنوع من الأصل.",
          },
          body: [
            { en: "The teacher updates grades but never reads the audit table; the student reads the student table and nothing else.", ar: "المدرس بيعدّل الدرجات بس مش بيقرا جدول التدقيق؛ والطالب بيقرا جدول الطلاب ومش حاجة تانية." },
            { en: "The application should connect with its own role, not the owner's: then a bug in the app cannot drop a table.", ar: "التطبيق لازم يتصل بدور خاص بيه مش بدور المالك: كده أي غلطة في التطبيق مش هتقدر تحذف جدول." },
          ],
          keyline: { en: "A privilege you did not need is only noticed when it leaks.", ar: "الصلاحية الزيادة مش بتتحاسب عليها غير لما تتسرّب." },
          source: "PostgreSQL Documentation — GRANT, <span dir=\"ltr\">postgresql.org/docs/current/sql-grant.html</span>",
        },
        {
          id: "reach",
          diagram: "server-infrastructure",
          title: { en: "Who can reach the database at all", ar: "مين يقدر يوصل للقاعدة أصلًا" },
          caption: {
            en: "Before privileges come the network, the port and the connection itself.",
            ar: "قبل الصلاحيات فيه الشبكة والمنفذ والاتصال نفسه.",
          },
          body: [
            { en: "A database reachable from the internet loses the argument about privileges: the first thing to fix is the door, not the lock.", ar: "قاعدة متاحة من الإنترنت بتخسر نقاش الصلاحيات: أول حاجة تتصلح هي الباب مش الكالون." },
            { en: "Row-level security goes one step further: the same table returns different rows to different roles.", ar: "أمان مستوى الصف بيكمّل الخطوة: نفس الجدول بيرجّع صفوف مختلفة لأدوار مختلفة." },
          ],
          keyline: { en: "A database open to the internet has no privileges left to defend.", ar: "قاعدة مفتوحة على الإنترنت مفيش صلاحيات باقية تتحمي بيها." },
          source: "PostgreSQL Documentation — Row Security Policies, <span dir=\"ltr\">postgresql.org/docs/current/ddl-rowsecurity.html</span>",
        },
      ],
    },

    /* ================= 2:2:5 Monitoring and management ================= */
    {
      id: "db-monitoring",
      key: "2:2:5",
      mark: "p95",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L06 — Monitoring and management", ar: "G02-U3-L06 — مراقبة وإدارة قواعد البيانات" },
      title: { en: "Watch the numbers, test the backups", ar: "راقب الأرقام، واختبر النسخ" },
      subtitle: {
        en: "Monitoring answers what is happening now; a restore test answers whether you could survive losing it.",
        ar: "المراقبة بترد على إيه اللي بيحصل دلوقتي؛ واختبار الاسترجاع بيرد على سؤال لو خسرته هتقدر ترجع.",
      },
      scenes: [
        {
          id: "health",
          diagram: "db-health",
          title: { en: "One reading is not an incident", ar: "قراءة واحدة مش حادثة" },
          caption: {
            en: "The series is an example: latency sits near 120 ms, crosses the 300 ms line once, and comes back.",
            ar: "السلسلة مثال: زمن الاستجابة حوالين <span dir=ltr>120</span> مللي، بيعدّي خط <span dir=ltr>300</span> مرة واحدة، وبعدها بيرجع.",
          },
          body: [
            { en: "Four numbers cover most of it: latency, error rate, open connections, and free disk.", ar: "أربع أرقام بيغطوا معظم الحكاية: زمن الاستجابة، ونسبة الأخطاء، والاتصالات المفتوحة، والمساحة الفاضية." },
            { en: "Use p95 rather than the average: one slow query per hundred hides completely inside an average.", ar: "استخدم <span dir=ltr>p95</span> بدل المتوسط: استعلام بطيء من كل مية بيختفي خالص جوه المتوسط." },
          ],
          keyline: { en: "An alert that fires every day is not an alert.", ar: "التنبيه اللي بيصحّ كل يوم مش تنبيه." },
          source: "PostgreSQL Documentation — pg_stat_statements, <span dir=\"ltr\">postgresql.org/docs/current/pgstatstatements.html</span>",
        },
        {
          id: "backup",
          diagram: "backup-recovery",
          title: { en: "An untested backup is not a backup", ar: "النسخة اللي متجرّبتش مش نسخة" },
          caption: {
            en: "RPO is how much data you may lose; RTO is how long you may stay down. Both are promises, and both need a test.",
            ar: "RPO هو كام بيانات ممكن تخسرها، وRTO هو كام وقت تستحمل تقف. الاتنين وعود، والاتنين محتاجين اختبار.",
          },
          body: [
            { en: "A base backup plus the archived write-ahead log lets you restore to a chosen moment, not only to last night.", ar: "نسخة أساسية مع سجل التغييرات المؤرشف بيخلّوك ترجع للحظة تختارها، مش لآخر ليلة بس." },
            { en: "Restore into a separate server on a schedule, and time it: the number you measure is your real RTO.", ar: "اختبر الاسترجاع على سيرفر منفصل بجدول منتظم، وقيس الوقت: الرقم اللي تقيسه هو RTO الحقيقي." },
          ],
          keyline: { en: "Restoring is the test; copying is not.", ar: "الاسترجاع هو الاختبار، مش النسخ." },
          source: "PostgreSQL Documentation — Continuous Archiving and Point-in-Time Recovery, <span dir=\"ltr\">postgresql.org/docs/current/continuous-archiving.html</span>",
        },
      ],
    },

    /* ================= 3:0:1 Probability distributions ================= */
    {
      id: "stats-distributions",
      key: "3:0:1",
      mark: "σ",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U1-L01 — Probability distributions", ar: "G03-U1-L01 — التوزيعات الاحتمالية" },
      title: { en: "The shape decides the summary", ar: "الشكل هو اللي بيحدد الملخص" },
      subtitle: {
        en: "A mean describes a symmetric hump well and a long tail badly. Look at the shape before you quote a number.",
        ar: "المتوسط بيوصف التوزيع المتماثل كويس والذيل الطويل بشكل غلط. بص على الشكل قبل ما تقتبس رقم.",
      },
      scenes: [
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "Two shapes, two summaries", ar: "شكلين، وملخصين" },
          caption: {
            en: "The symmetric curve and the skewed one share a centre but not a story.",
            ar: "المنحنى المتماثل والملتوي بيتشاركوا المركز، لكن مش بيتشاركوا الحكاية.",
          },
          body: [
            { en: "Mean and standard deviation describe centre and spread; on a skewed shape the mean is pulled toward the tail.", ar: "المتوسط والانحراف المعياري بيوصفوا المركز والانتشار؛ وفي الشكل الملتوي المتوسط بيتسحب ناحية الذيل." },
            { en: "A normal curve is symmetric: mean, median and mode sit together. A skewed curve separates them.", ar: "المنحنى الطبيعي متماثل: المتوسط والوسيط والمنوال مع بعض. والملتوي بيفرّقهم." },
          ],
          keyline: { en: "Before you ask for the mean, look at the shape.", ar: "قبل ما تسأل عن المتوسط، بص على الشكل." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
        {
          id: "balance",
          sim: "stats-mean",
          title: { en: "The mean is a balance point", ar: "المتوسط نقطة اتزان" },
          caption: {
            en: "Raise the highest value and watch the mean move while the median holds.",
            ar: "ارفع أعلى قيمة وشوف المتوسط بيتحرك والوسيط بيقاوم.",
          },
          body: [
            { en: "The mean adds every value, so one large value moves it. The median counts positions, so it does not move.", ar: "المتوسط بيجمع كل القيم، فقيمة كبيرة واحدة بتحرّكه. الوسيط بيعدّ المواقع، فمش بيتحرك." },
            { en: "That is why income and house prices are reported as medians: a handful of very large values would drag a mean away from the typical case.", ar: "عشان كده الدخل وأسعار البيوت بتتنشر كوسيط: شوية قيم كبيرة جدًا بتسحب المتوسط بعيد عن الحالة العادية." },
          ],
          keyline: { en: "One outlier moves the mean; the median stays where the middle is.", ar: "قيمة شاذة واحدة بتحرّك المتوسط؛ الوسيط بيفضل في نص الترتيب." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
      ],
    },

    /* ================= 3:0:2 Hypothesis testing ================= */
    {
      id: "stats-hypothesis",
      key: "3:0:2",
      mark: "p",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U1-L02 — Hypothesis testing", ar: "G03-U1-L02 — اختبار الفرضيات" },
      title: { en: "How significant is the result?", ar: "النتيجة معنوية قد إيه؟" },
      subtitle: {
        en: "alpha is chosen before you look. p says how far the result sits from the null, not whether the null is true.",
        ar: "<span dir=ltr>α</span> بتتحدد قبل ما تبص. و<span dir=ltr>p</span> بتقول النتيجة بعيدة عن الفرض الصفري قد إيه، مش إذا كان الفرض صحيح.",
      },
      scenes: [
        {
          id: "curve",
          diagram: "hypothesis-test",
          title: { en: "The p-value on the curve", ar: "قيمة <span dir=ltr>p</span> على المنحنى" },
          caption: {
            en: "With alpha = 0.05 the rejection tails start at ±1.96. The observed z = 2.00 sits beyond them, and its two-tailed area is p = 0.0455.",
            ar: "مع <span dir=ltr>α&nbsp;=&nbsp;0.05</span> أطراف الرفض بتبدأ عند <span dir=ltr>±1.96</span>. القيمة المشاهدة <span dir=ltr>z&nbsp;=&nbsp;2.00</span> بعدهم، فمساحة الطرفين <span dir=ltr>p&nbsp;=&nbsp;0.0455</span>.",
          },
          body: [
            { en: "The red area is alpha, fixed before the data. The gold area is p, computed from the data.", ar: "المساحة الحمراء هي <span dir=ltr>α</span>، بتتحدد قبل البيانات. والذهبية هي p، بتتحسب من البيانات." },
            { en: "p is not the probability that the null hypothesis is true. It is the probability of a result at least this extreme if the null were true.", ar: "p مش احتمال إن الفرض الصفري صحيح. هي احتمال نتيجة متطرفة بالدرجة دي لو الفرض الصفري كان صح." },
          ],
          keyline: { en: "p is not the probability that the hypothesis is true.", ar: "p مش احتمال إن الفرض صح." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
        {
          id: "test",
          sim: "stats-test",
          title: { en: "Move the sample mean", ar: "حرّك متوسط العينة" },
          caption: {
            en: "The test is fixed at μ = 100, σ = 15 and n = 25, so the standard error is 3.",
            ar: "الاختبار ثابت على <span dir=ltr>μ&nbsp;=&nbsp;100</span> و<span dir=ltr>σ&nbsp;=&nbsp;15</span> و<span dir=ltr>n&nbsp;=&nbsp;25</span>، فالخطأ المعياري <span dir=ltr>3</span>.",
          },
          body: [
            { en: "z = (x̄ − 100) / 3. A sample mean of 106 gives z = 2, and the two-tailed p follows from the curve.", ar: "<span dir=ltr>z&nbsp;=&nbsp;(x̄&nbsp;−&nbsp;100)&nbsp;/&nbsp;3</span>. متوسط عينة <span dir=ltr>106</span> بيدي <span dir=ltr>z&nbsp;=&nbsp;2</span>، وقيمة <span dir=ltr>p</span> من الطرفين بتتطلع من المنحنى." },
            { en: "The standard error is σ/√n: the same difference becomes more significant as the sample grows.", ar: "الخطأ المعياري = <span dir=ltr>σ/√n</span>: نفس الفرق بيبقى دال إحصائيًا أكتر كل ما حجم العينة يكبر." },
          ],
          keyline: { en: "A bigger sample makes the same gap more significant.", ar: "العينة الأكبر بتخلّي نفس الفرق أكتر معنوية." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
      ],
    },

    /* ================= 3:0:3 ANOVA, correlation, regression ================= */
    {
      id: "stats-regression",
      key: "3:0:3",
      mark: "r²",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U1-L03 — ANOVA, correlation, regression", ar: "G03-U1-L03 — تحليل التباين والارتباط والانحدار" },
      title: { en: "Compare groups, then fit a line", ar: "قارن المجموعات، وبعدها ارمي خط" },
      subtitle: {
        en: "ANOVA asks whether the spread between groups beats the spread inside them. Regression describes a trend, not a cause.",
        ar: "تحليل التباين بيسأل هل الانتشار بين المجموعات أكبر من الانتشار جواها. والانحدار بيوصف اتجاه، مش سبب.",
      },
      scenes: [
        {
          id: "groups",
          diagram: "distributions",
          title: { en: "Between groups against inside groups", ar: "بين المجموعات وجواها" },
          caption: {
            en: "If the groups overlap this much, a difference in their means is not yet evidence of a real difference.",
            ar: "لو المجموعات متداخلة بالدرجة دي، فرق المتوسطات مش دليل كفاية على فرق حقيقي.",
          },
          body: [
            { en: "ANOVA compares the variance between group means with the variance inside the groups; the ratio is F.", ar: "تحليل التباين بيقارن التباين بين متوسطات المجموعات بالتباين جوه المجموعات؛ والنسبة هي F." },
            { en: "It assumes roughly symmetric groups with similar spread. A skewed group breaks the assumption before the test breaks.", ar: "بيفترض مجموعات متماثلة تقريبًا وانتشارها متقارب. المجموعة الملتوية بتكسر الافتراض قبل ما الاختبار يكسر." },
          ],
          keyline: { en: "A difference between means is only as good as the spread behind it.", ar: "الفرق بين المتوسطات قيمته على قد الانتشار اللي وراه." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
        {
          id: "fit",
          diagram: "scatter-fit",
          title: { en: "The line through the points", ar: "الخط اللي بيوصف النقط" },
          caption: {
            en: "Ten points, a least-squares line, and r-squared from the same numbers the points were drawn from.",
            ar: "عشر نقط، وخط المربعات الصغرى، وr² محسوبة من نفس الأرقام اللي النقط اترسمت بيها.",
          },
          body: [
            { en: "r-squared is the share of the variation in y that the line explains; 0.97 here leaves 3% for everything else.", ar: "<span dir=ltr>r²</span> هي نسبة التغير في <span dir=ltr>y</span> اللي الخط بيفسّرها؛ <span dir=ltr>0.97</span> هنا بتسيب <span dir=ltr>3%</span> لكل حاجة تانية." },
            { en: "A high r-squared is not causation: a third variable can drive both columns, and the line cannot see it.", ar: "r² العالية مش سببية: متغير تالت ممكن يحرّك العمودين، والخط مش شايفه." },
          ],
          keyline: { en: "The line describes the trend; it does not show that x causes y.", ar: "الخط بيوصف الاتجاه، ومش دليل إن x هو السبب." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
      ],
    },

    /* ================= 3:0:4 Nonparametric, multivariate, Bayesian ================= */
    {
      id: "stats-nonparametric",
      key: "3:0:4",
      mark: "ρ",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U1-L04 — Nonparametric, multivariate, Bayesian", ar: "G03-U1-L04 — اللامعلمية ومتعدد المتغيرات وبيز" },
      title: { en: "When the shape refuses the test", ar: "لما الشكل يرفض الاختبار" },
      subtitle: {
        en: "Skewed data goes to ranks, several columns go to a matrix, and a prior is a statement you must be able to defend.",
        ar: "البيانات الملتوية بتروح للرتب، والأعمدة الكتير بتروح لمصفوفة، والاحتمال السابق جملة لازم تقدر تدافع عنها.",
      },
      scenes: [
        {
          id: "ranks",
          diagram: "distributions",
          title: { en: "Ranks when the tail is long", ar: "الرتب لما الذيل يطول" },
          caption: {
            en: "A rank test uses the order of the values, so one extreme value moves a rank by one place, not the whole mean.",
            ar: "اختبار الرتب بيستخدم ترتيب القيم، فقيمة متطرفة واحدة بتحرّك رتبة مكان واحد، مش المتوسط كله.",
          },
          body: [
            { en: "Nonparametric tests drop the assumption of a normal shape; they still assume the samples are independent.", ar: "الاختبارات اللامعلمية بتسيب افتراض الشكل الطبيعي؛ لكن لسه بتفترض إن العينات مستقلة." },
            { en: "They answer a slightly different question: whether one group tends to be larger, not whether the means differ by a specific amount.", ar: "بترد على سؤال مختلف شوية: هل مجموعة بتميل تكون أكبر، مش هل المتوسطات بتفرق بمقدار معين." },
          ],
          keyline: { en: "Ranks trade a precise answer for a safer assumption.", ar: "الرتب بتقايض إجابة دقيقة بافتراض أأمن." },
          source: "SciPy — scipy.stats.mannwhitneyu, <span dir=\"ltr\">docs.scipy.org/doc/scipy/reference/generated/scipy.stats.mannwhitneyu.html</span>",
        },
        {
          id: "matrix",
          diagram: "vectors-matrices",
          title: { en: "Several columns at once", ar: "أكتر من عمود في نفس الوقت" },
          caption: {
            en: "A multivariate table is a matrix: rows are cases, columns are features, and the matrix transforms them together.",
            ar: "الجدول متعدد المتغيرات مصفوفة: الصفوف حالات، والأعمدة خصائص، والمصفوفة بتحوّلهم مع بعض.",
          },
          body: [
            { en: "With several features, the question changes from one mean to a direction: which combination separates the cases.", ar: "مع كذا خاصية، السؤال بيتحول من متوسط واحد لاتجاه: أنهي تركيبة بتفرّق الحالات." },
            { en: "A Bayesian model starts from a prior and updates it with the data; a flat prior is a choice, not neutrality.", ar: "الموديل البييزي بيبدأ من احتمال سابق ويحدّثه بالبيانات؛ والسابق المسطّح اختيار، مش حياد." },
          ],
          keyline: { en: "More columns mean a question about directions, not averages.", ar: "أعمدة أكتر معناها سؤال عن اتجاهات، مش متوسطات." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
      ],
    },

    /* ================= 3:0:5 Statistical case studies ================= */
    {
      id: "stats-cases",
      key: "3:0:5",
      mark: "CS",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U1-L05 — Statistical case studies", ar: "G03-U1-L05 — دراسات حالة للتحليل الإحصائي" },
      title: { en: "From a table to a claim you can defend", ar: "من جدول لادعاء تقدر تدافع عنه" },
      subtitle: {
        en: "A case study is a chain: where the data came from, what was measured, which test, and what the answer does not cover.",
        ar: "دراسة الحالة سلسلة: البيانات جت منين، واتقاس إيه، وأنهي اختبار، والإجابة مش بتغطي إيه.",
      },
      scenes: [
        {
          id: "chain",
          diagram: "data-flow",
          title: { en: "The chain behind every number", ar: "السلسلة اللي ورا كل رقم" },
          caption: {
            en: "Source, collection, cleaning, analysis, conclusion: break one link and the conclusion stops being supported.",
            ar: "المصدر، والجمع، والتنظيف، والتحليل، والاستنتاج: لو لينك واحد اتكسر، الاستنتاج بيبقى من غير سند.",
          },
          body: [
            { en: "Write the chain down before the test: it shows which link the claim depends on.", ar: "اكتب السلسلة قبل الاختبار: هي بتوضّح الادعاء متعلق بأنهي لينك." },
            { en: "The most common broken link is the second one: who was measured, and who was missing.", ar: "أكتر لينك بيتكسر هو التاني: مين اتقاس، ومين كان غايب." },
          ],
          keyline: { en: "A conclusion is only as strong as the weakest link in its chain.", ar: "الاستنتاج قوته على قد أضعف لينك في سلسلته." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
        {
          id: "decision",
          diagram: "hypothesis-test",
          title: { en: "The decision at the end", ar: "القرار في الآخر" },
          caption: {
            en: "The case ends with a stated alpha, a computed p, and a sentence that says what happens if you are wrong.",
            ar: "الحالة بتخلص بـalpha معلنة، وp محسوبة، وجملة بتقول إيه اللي يحصل لو غلطت.",
          },
          body: [
            { en: "Deciding alpha after seeing p is choosing the answer; the number has to be fixed first.", ar: "تحديد alpha بعد ما تشوف p هو اختيار للإجابة؛ الرقم لازم يتثبت الأول." },
            { en: "Every test has a cost when it is wrong: a false alarm wastes work, a missed effect keeps a bad decision alive.", ar: "كل اختبار ليه تكلفة لو غلط: إنذار كاذب بيضيّع شغل، وتأثير ضايع بيسيب قرار غلط عايش." },
          ],
          keyline: { en: "Say what you will do if the test is wrong, before you run it.", ar: "قول هتعمل إيه لو الاختبار غلط، قبل ما تشغّله." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, <span dir=\"ltr\">itl.nist.gov/div898/handbook/</span>",
        },
      ],
    },

    /* ================= 3:1:0 Data sourcing ================= */
    {
      id: "data-sourcing",
      key: "3:1:0",
      mark: "SR",
      domain: { en: "Data", ar: "البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L01 — Data sourcing", ar: "G03-U2-L01 — مصادر البيانات" },
      title: { en: "The frame decides the answer", ar: "الإطار هو اللي بيحدد الإجابة" },
      subtitle: {
        en: "Who could be sampled is decided before any analysis, and whoever the frame misses never enters the estimate.",
        ar: "مين ممكن يدخل العينة بيتحدد قبل أي تحليل، واللي الإطار سابه بره مش بيدخل التقدير.",
      },
      scenes: [
        {
          id: "frame",
          diagram: "sampling-bias",
          title: { en: "Who the sample missed", ar: "مين العينة سابته" },
          caption: {
            en: "Thirty dots sit inside the frame and answer 4.5 out of 5; the ten outside answer lower, and the whole set averages 3.8.",
            ar: "تلاتين نقطة جوه الإطار إجابتها <span dir=ltr>4.5</span> من <span dir=ltr>5</span>؛ والعشرة اللي بره إجابتهم أقل، والمجموع كله متوسطه <span dir=ltr>3.8</span>.",
          },
          body: [
            { en: "The sampling frame is the list you can actually draw from. It is almost never the whole population.", ar: "إطار المعاينة هو القائمة اللي تقدر تسحب منها فعلًا. وهو تقريبًا عمره ما بيكون المجتمع كله." },
            { en: "The gap between 4.5 and 3.8 is not noise: it is the size of the group the frame left out.", ar: "الفرق بين <span dir=ltr>4.5</span> و<span dir=ltr>3.8</span> مش تشويش: ده حجم المجموعة اللي الإطار سابها بره." },
          ],
          keyline: { en: "Ask who could not have been in the sample.", ar: "اسأل مين كان مستحيل يبقى في العينة." },
          source: "Pew Research Center — Methods, <span dir=\"ltr\">pewresearch.org/methods/</span>",
        },
        {
          id: "pipeline",
          diagram: "data-pipelines",
          title: { en: "Every stage logs what it lost", ar: "كل مرحلة بتسجّل اللي ضاع منها" },
          caption: {
            en: "Rows in, rows out, rows rejected: the three numbers are how a pipeline proves it did not quietly drop data.",
            ar: "كام صف دخل، وكام خرج، وكام اترفض: التلات أرقام هما إثبات الخط إنه مضيّعش بيانات في السكوت.",
          },
          body: [
            { en: "A stage that rejects 158 rows out of 10,000 is fine if it says so, and a problem if it does not.", ar: "مرحلة بترفض <span dir=ltr>158</span> صف من <span dir=ltr>10,000</span> عادي لو قالت كده، ومشكلة لو سكتت." },
            { en: "Record the source and the collection date with every table: a dataset without a date cannot be audited.", ar: "سجّل المصدر وتاريخ الجمع مع كل جدول: بيانات من غير تاريخ مش ممكن تتراجع." },
          ],
          keyline: { en: "A pipeline that hides its rejects hides its bias.", ar: "الخط اللي بيخبّي المرفوض بيخبّي تحيّزه." },
          source: "PostgreSQL Documentation — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
      ],
    }
  );
})();
