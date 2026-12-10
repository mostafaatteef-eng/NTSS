/* EBDA Visual Lessons — batch 3 of the 54-lesson generalisation.
 *
 * Curriculum order, continuing from batch 2. `2:1:2` (database schemas) and `2:1:5` (practical SQL)
 * are not here because the reference lesson `databases` already teaches both scene by scene
 * (relationships diagram, ER simulation, real SQL query, normalisation).
 *
 * Content rules unchanged: one idea per scene, every number comes from the figure itself,
 * every scene names its source, and a simulation is never described as a real run.
 */
(function () {
  "use strict";
  if (!window.VL_LESSONS || !Array.isArray(window.VL_LESSONS.lessons)) return;

  window.VL_LESSONS.lessons.push(
    /* ================= 2:0:0 Python scripting ================= */
    {
      id: "scripting",
      key: "2:0:0",
      mark: "$",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L02 — Python scripting", ar: "G02-U1-L02 — البرمجة النصية ببايثون" },
      title: { en: "A script is a pipeline you can rerun", ar: "السكربت خط تقدر تشغله تاني" },
      subtitle: {
        en: "Read the input, do one job, write the output, report the counts.",
        ar: "اقرا المدخل، اعمل شغلة واحدة، اكتب المخرج، وبلّغ بالأرقام.",
      },
      scenes: [
        {
          id: "stages",
          diagram: "data-flow",
          title: { en: "Four steps, one direction", ar: "أربع خطوات في اتجاه واحد" },
          caption: {
            en: "A script that reads, transforms and writes is a chain: an error in one link reaches the end.",
            ar: "السكربت اللي بيقرا ويحوّل ويكتب سلسلة: خطأ في حلقة بيوصل للآخر.",
          },
          body: [
            { en: "Make the script take the input path and the output path as arguments, so the same code runs on a new file without editing.", ar: "خلي السكربت ياخد مسار الدخل ومسار الخرج كوسائط، فيشتغل على ملف جديد من غير تعديل." },
            { en: "A script that prints a report but writes nothing leaves no evidence that it ran.", ar: "سكربت بيطبع تقرير ومش بيكتب حاجة بيسيب دليل إنه اشتغل." },
          ],
          keyline: { en: "Rerunnable beats clever: the second run should give the same output.", ar: "اللي تشغله تاني أحسن من اللي شكله ذكي: التشغيل التاني يدّي نفس المخرج." },
          source: "Python 3 Tutorial — Reading and writing files, <span dir=\"ltr\">docs.python.org/3/tutorial/inputoutput.html</span>",
        },
        {
          id: "counts",
          diagram: "data-pipelines",
          title: { en: "Report what went in and what came out", ar: "بلّغ الداخل والخارج" },
          caption: {
            en: "Rows in, rows out, rows rejected: a script that logs these three can be trusted at 3 a.m.",
            ar: "صفوف داخلة، خارجة، مرفوضة: السكربت اللي بيسجّل التلاتة دول ينفع تتوثق فيه الساعة 3 الفجر.",
          },
          body: [
            { en: "Log to a file, not only to the screen: the screen is gone when the terminal closes.", ar: "سجّل في ملف مش على الشاشة بس: الشاشة بتضيع لما الترمنال يتقفل." },
            { en: "Exit with a non-zero status on failure, so the scheduler knows the run failed instead of guessing.", ar: "اخرج بحالة غير صفرية عند الفشل، فيعرف المجدول إن التشغيل فشل بدل ما يخمّن." },
          ],
          keyline: { en: "A run without counts is a run you cannot audit.", ar: "التشغيل اللي من غير أرقام تشغيل مش قابل للمراجعة." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 10",
        },
      ],
    },

    /* ================= 2:0:2 Regular expressions ================= */
    {
      id: "regex",
      key: "2:0:2",
      mark: ".*",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L03 — Regular expressions", ar: "G02-U1-L03 — التعبيرات النمطية" },
      title: { en: "A pattern is a filter, not a parser", ar: "النمط فلتر، مش محلّل" },
      subtitle: {
        en: "A regular expression answers one question: does this text match? Keep it to that.",
        ar: "التعبير النمطي بيرد على سؤال واحد: النص ده مطابق؟ خليه في الحد ده.",
      },
      scenes: [
        {
          id: "match",
          diagram: "conditionals",
          title: { en: "Match or no match, one path", ar: "مطابق أو مش مطابق، مسار واحد" },
          caption: {
            en: "A pattern is a condition on text: it runs one branch and never half of both.",
            ar: "النمط شرط على النص: بينفّذ مسار واحد ومش نص الاتنين.",
          },
          body: [
            { en: "^ and $ anchor the whole string. Without them a pattern matches a substring and passes a value you meant to reject.", ar: "^ و$ بيثبّتوا النص كله. من غيرهم النمط بيطابق جزء من النص وبيعدّي قيمة كنت عايز ترفضها." },
            { en: "Test the pattern on a value that should fail, not only on the one you had in mind.", ar: "اختبر النمط على قيمة المفروض تفشل، مش على اللي في دماغك بس." },
          ],
          keyline: { en: "Anchor it, then test the rejection case.", ar: "ثبّت البداية والنهاية، وبعدين اختبر حالة الرفض." },
          source: "Python 3 — re module, <span dir=\"ltr\">docs.python.org/3/library/re.html</span>",
        },
        {
          id: "validate",
          diagram: "data-pipelines",
          title: { en: "The pattern is the validate stage", ar: "النمط هو مرحلة التحقق" },
          caption: {
            en: "Values that do not match are rejected at the door, with the reason written down.",
            ar: "القيم غير المطابقة بتترفض من الباب، والسبب مكتوب.",
          },
          body: [
            { en: "A pattern that accepts 99.9% of rows is a filter; one that accepts everything is decoration.", ar: "النمط اللي بيقبل 99.9% من الصفوف فلتر، واللي بيقبل كل حاجة ديكور." },
            { en: "For nested structures such as JSON or HTML, use a parser. A pattern will match most cases and fail quietly on the rest.", ar: "للتراكيب المتداخلة زي JSON أو HTML استخدم محلّل. النمط هيطابق معظم الحالات ويفشل في الباقي بصمت." },
          ],
          keyline: { en: "Count the rejections: zero rejections usually means the pattern is too loose.", ar: "عدّ المرفوض: صفر مرفوض غالبًا معناه إن النمط واسع أوي." },
          source: "Python 3 — re module, <span dir=\"ltr\">docs.python.org/3/library/re.html</span>",
        },
      ],
    },

    /* ================= 2:0:3 Data preprocessing ================= */
    {
      id: "preprocessing",
      key: "2:0:3",
      mark: "⛃",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L04 — Data preprocessing", ar: "G02-U1-L04 — المعالجة المسبقة للبيانات" },
      title: { en: "Clean is a decision, not a step", ar: "التنظيف قرار، مش خطوة" },
      subtitle: {
        en: "Every missing value and every duplicate is a choice: drop it, fill it, or flag it.",
        ar: "كل قيمة ناقصة وكل تكرار قرار: تشيله، تعوّضه، ولا تعلّمه.",
      },
      scenes: [
        {
          id: "pipeline",
          diagram: "data-pipelines",
          title: { en: "Each stage keeps its own counts", ar: "كل مرحلة بتحتفظ بأرقامها" },
          caption: {
            en: "Rows in, rows out, rows rejected at every stage — 10,000 in and 9,842 out is a fact, not a rounding.",
            ar: "صفوف داخلة وخارجة ومرفوضة في كل مرحلة — 10,000 داخل و9,842 خارج رقم حقيقي مش تقريب.",
          },
          body: [
            { en: "Decide the rule before you see the data: dropping the rows that would change the answer is the classic mistake.", ar: "حدد القاعدة قبل ما تشوف البيانات: حذف الصفوف اللي هتغيّر الإجابة هو الغلط الكلاسيكي." },
            { en: "Write the rule in the code and in the report. A cleaning step nobody can read is a hidden filter.", ar: "اكتب القاعدة في الكود وفي التقرير. خطوة تنظيف محدش يقدر يقراها فلتر مخفي." },
          ],
          keyline: { en: "If the count changed, say why and by how much.", ar: "لو العدد اتغير، قول ليه وقد إيه." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 2",
        },
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "Cleaning changes the shape", ar: "التنظيف بيغيّر الشكل" },
          caption: {
            en: "Removing the extreme values moves the mean much more than the median: check which one you report.",
            ar: "شيل القيم المتطرفة بيحرّك المتوسط أكتر بكتير من الوسيط: شوف بتقول أنهي واحد.",
          },
          body: [
            { en: "Outliers can be errors or the most important rows in the file. Inspect them before deleting them.", ar: "القيم الشاذة ممكن تكون أخطاء أو أهم صفوف في الملف. افحصها قبل ما تحذفها." },
            { en: "Filling missing values with the mean shrinks the spread and makes the data look more certain than it is.", ar: "تعويض الناقص بالمتوسط بيقلل الانتشار وبيخلي البيانات تبان أوثق مما هي." },
          ],
          keyline: { en: "Report the shape before and after cleaning, not only after.", ar: "اعرض الشكل قبل التنظيف وبعده، مش بعده بس." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2",
        },
      ],
    },

    /* ================= 2:0:4 Modularization recursion sorting ================= */
    {
      id: "algorithms",
      key: "2:0:4",
      mark: "↻",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L05 — Modularization, recursion, sorting", ar: "G02-U1-L05 — التقسيم والاستدعاء الذاتي والترتيب" },
      title: { en: "Small parts, and a base case", ar: "أجزاء صغيرة، وحالة توقف" },
      subtitle: {
        en: "A recursive function must shrink the problem and stop. A sort must be able to prove it is ordered.",
        ar: "الدالة اللي بتنادي نفسها لازم تصغّر المشكلة وتقف. والترتيب لازم تقدر تثبت إنه مرتب.",
      },
      scenes: [
        {
          id: "base",
          diagram: "functions",
          title: { en: "One job per function", ar: "شغلة واحدة لكل دالة" },
          caption: {
            en: "A function with one job can be tested alone; a function that also prints, saves and sorts cannot.",
            ar: "الدالة اللي ليها شغلة واحدة تتختبر لوحدها، واللي بتطبع وتحفظ وترتب مش ممكن.",
          },
          body: [
            { en: "Recursion needs a base case that returns without calling itself again, or the stack fills and the program stops.", ar: "الاستدعاء الذاتي محتاج حالة توقف بترجع من غير ما تنادي نفسها، وإلا الستاك يتملى والبرنامج يقف." },
            { en: "Each recursive call must work on a strictly smaller input; otherwise the base case is never reached.", ar: "كل نداء لازم يشتغل على مدخل أصغر فعلًا، وإلا حالة التوقف مش هتوصل." },
          ],
          keyline: { en: "Write the base case first, then the step.", ar: "اكتب حالة التوقف الأول، وبعدها الخطوة." },
          source: "Python 3 Tutorial — Defining functions, <span dir=\"ltr\">docs.python.org/3/tutorial/controlflow.html</span>",
        },
        {
          id: "structure",
          diagram: "data-structures",
          title: { en: "The structure sets the cost", ar: "التركيب هو اللي بيحدد التكلفة" },
          caption: {
            en: "Sorting a list and searching a tree solve different problems at different costs.",
            ar: "ترتيب ليست والبحث في شجرة بيحلوا مشاكل مختلفة بتكاليف مختلفة.",
          },
          body: [
            { en: "A comparison sort needs about n log n comparisons; a balanced tree finds one item in about log n steps.", ar: "ترتيب بالمقارنة محتاج حوالي n log n مقارنة، والشجرة المتوازنة بتلاقي عنصر في حوالي log n خطوة." },
            { en: "Sorting once and searching many times beats re-scanning the list for every query.", ar: "ترتيب مرة والبحث مرات كتير أحسن من إعادة مسح الليست مع كل استعلام." },
          ],
          keyline: { en: "Ask how many times you will search before you choose the structure.", ar: "اسأل هتبحث كام مرة قبل ما تختار التركيب." },
          source: "Python 3 Tutorial — Data structures, <span dir=\"ltr\">docs.python.org/3/tutorial/datastructures.html</span>",
        },
      ],
    },

    /* ================= 2:1:0 Data modeling ================= */
    {
      id: "data-modeling",
      key: "2:1:0",
      mark: "◇",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U2-L01 — Data modeling", ar: "G02-U2-L01 — نمذجة البيانات" },
      title: { en: "Model the thing, not the screen", ar: "انمذج الحاجة، مش الشاشة" },
      subtitle: {
        en: "Entities, attributes and relationships come from the domain; the form comes later.",
        ar: "الكيانات والخصائص والعلاقات بتيجي من المجال، والفورم بيجي بعد كده.",
      },
      scenes: [
        {
          id: "entities",
          diagram: "database-relationships",
          title: { en: "One table per kind of thing", ar: "جدول لكل نوع حاجة" },
          caption: {
            en: "Students and courses are two kinds of thing; the enrolment is the relationship between them.",
            ar: "الطلبة والمواد نوعين من الحاجات، والتسجيل هو العلاقة بينهم.",
          },
          body: [
            { en: "An attribute belongs to exactly one entity. A column that describes two things at once is the first sign the model is wrong.", ar: "الخاصية بتخص كيان واحد. العمود اللي بيوصف حاجتين مع بعض أول علامة إن النموذج غلط." },
            { en: "A many-to-many relationship needs its own table; putting a list of courses inside the student row breaks every query later.", ar: "علاقة متعدد لمتعدد محتاجة جدول لوحدها، وحشر ليست مواد جوه صف الطالب بيكسر كل استعلام بعدها." },
          ],
          keyline: { en: "If you cannot name the entity, you cannot name its table.", ar: "لو مش قادر تسمّي الكيان، مش هتقدر تسمّي جدوله." },
          source: "PostgreSQL Documentation — Data definition, <span dir=\"ltr\">postgresql.org/docs/current/ddl.html</span>",
        },
        {
          id: "keys",
          diagram: "database-relationships",
          title: { en: "The key is what makes a row a fact", ar: "المفتاح هو اللي بيخلي الصف حقيقة" },
          caption: {
            en: "Without a key, two identical rows are indistinguishable and one of them is a duplicate you cannot prove.",
            ar: "من غير مفتاح، صفين متطابقين مش قابلين للتمييز، وواحد منهم تكرار مش قادر تثبته.",
          },
          body: [
            { en: "A primary key must be unique and never null. A natural key such as an email can change; a surrogate id does not.", ar: "المفتاح الأساسي لازم يكون فريد ومش null. المفتاح الطبيعي زي الإيميل ممكن يتغير، والـid المصطنع لأ." },
            { en: "A foreign key is a promise that the referenced row exists; without it the database holds orphan rows happily.", ar: "المفتاح الأجنبي وعد إن الصف المشار إليه موجود، ومن غيره قاعدة البيانات بتشيل صفوف يتيمة بكل راحة." },
          ],
          keyline: { en: "Draw the keys on the diagram, or the diagram is a sketch.", ar: "ارسم المفاتيح على المخطط، وإلا المخطط يبقى رسمة." },
          source: "PostgreSQL Documentation — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
      ],
    },

    /* ================= 2:1:1 Normalization ================= */
    {
      id: "normalization",
      key: "2:1:1",
      mark: "⇶",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U2-L03 — Normalization", ar: "G02-U2-L03 — تطبيع قواعد البيانات" },
      title: { en: "Say each fact once", ar: "قول كل حقيقة مرة واحدة" },
      subtitle: {
        en: "Normalisation removes the places where the same fact can be written twice and disagree.",
        ar: "التطبيع بيشيل الأماكن اللي الحقيقة الواحدة تتكتب فيها مرتين وتتناقض.",
      },
      scenes: [
        {
          id: "repeat",
          diagram: "database-relationships",
          title: { en: "Repeated facts drift", ar: "الحقائق المكررة بتختلف" },
          caption: {
            en: "A course name stored in every enrolment row will eventually disagree with itself.",
            ar: "اسم المادة المخزّن في كل صف تسجيل هيختلف مع نفسه في الآخر.",
          },
          body: [
            { en: "First normal form: one value per cell, no lists inside a column.", ar: "الصورة الطبيعية الأولى: قيمة واحدة في الخلية، ومفيش ليست جوه عمود." },
            { en: "Second normal form: every non-key column depends on the whole key, not part of it.", ar: "الصورة التانية: كل عمود مش مفتاح بيعتمد على المفتاح كله مش على جزء منه." },
          ],
          keyline: { en: "If a fact can be updated in two places, it will be updated in one.", ar: "لو حقيقة تتحدث في مكانين، هتتحدث في مكان واحد." },
          source: "Wikipedia — Database normalization, <span dir=\"ltr\">en.wikipedia.org/wiki/Database_normalization</span>",
        },
        {
          id: "query",
          diagram: "sql-query",
          title: { en: "Normalised costs a join", ar: "المطبّع بيكلّف ربط" },
          caption: {
            en: "Splitting the table means a join to read it back; that cost is the price of one source of truth.",
            ar: "تقسيم الجدول معناه ربط علشان تقراه، والتكلفة دي هي تمن مصدر واحد للحقيقة.",
          },
          body: [
            { en: "The join is predictable and the database plans it; duplicated data drifts in ways you find months later.", ar: "الربط متوقع وقاعدة البيانات بتخطط له، والبيانات المكررة بتختلف بطرق تكتشفها بعد شهور." },
            { en: "Normalise until the anomalies are gone, then measure. Denormalising without a measured reason is guessing.", ar: "طبّع لحد ما الشذوذ يختفي، وبعدين قيس. إلغاء التطبيع من غير سبب مقيس تخمين." },
          ],
          keyline: { en: "Write the query you need before you split the table.", ar: "اكتب الاستعلام اللي محتاجه قبل ما تقسّم الجدول." },
          source: "PostgreSQL Documentation — SELECT, <span dir=\"ltr\">postgresql.org/docs/current/sql-select.html</span>",
        },
      ],
    },

    /* ================= 2:1:4 Advanced normalization ================= */
    {
      id: "normalization-3nf",
      key: "2:1:4",
      mark: "⇛",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U2-L04 — Advanced normalization", ar: "G02-U2-L04 — التطبيع المتقدم" },
      title: { en: "Third form: no shortcuts between columns", ar: "الصورة التالتة: مفيش طرق مختصرة بين الأعمدة" },
      subtitle: {
        en: "A non-key column may not depend on another non-key column.",
        ar: "عمود مش مفتاح مينفعش يعتمد على عمود تاني مش مفتاح.",
      },
      scenes: [
        {
          id: "transitive",
          diagram: "database-relationships",
          title: { en: "Zip code carries the city", ar: "الكود البريدي بيشيل المدينة" },
          caption: {
            en: "If the zip code determines the city, storing both in the student row creates a second source of truth.",
            ar: "لو الكود البريدي بيحدد المدينة، تخزين الاتنين في صف الطالب بيعمل مصدر تاني للحقيقة.",
          },
          body: [
            { en: "Move the dependent pair to its own table keyed by the zip code, and keep only the zip in the student row.", ar: "انقل الزوج التابع لجدول لوحده مفتاحه الكود البريدي، وسيب الكود بس في صف الطالب." },
            { en: "The test is a question: does changing this column force a change in another non-key column? If yes, split.", ar: "الاختبار سؤال: تغيير العمود ده بيفرض تغيير في عمود تاني مش مفتاح؟ لو أيوه، افصل." },
          ],
          keyline: { en: "Every dependency that is not on the key belongs in another table.", ar: "كل اعتمادية مش على المفتاح مكانها جدول تاني." },
          source: "Wikipedia — Database normalization, <span dir=\"ltr\">en.wikipedia.org/wiki/Database_normalization</span>",
        },
        {
          id: "cost",
          diagram: "sql-query",
          title: { en: "Check the query still answers", ar: "اتأكد إن الاستعلام لسه بيرد" },
          caption: {
            en: "After the split, the same question needs a join; the row count proves nothing was lost.",
            ar: "بعد التقسيم نفس السؤال محتاج ربط، وعدد الصفوف بيثبت إن مفيش حاجة ضاعت.",
          },
          body: [
            { en: "Count the rows before and after the change. A normalisation that loses rows is a bug, not a design.", ar: "عدّ الصفوف قبل التغيير وبعده. تطبيع بيضيّع صفوف عيب مش تصميم." },
            { en: "Write the question as a query first, then design the tables that answer it. The other order produces tables nobody queries.", ar: "اكتب السؤال كاستعلام الأول، وبعدين صمّم الجداول اللي بترد عليه. الترتيب العكسي بيطلّع جداول محدش بيستعلمها." },
          ],
          keyline: { en: "Prove the split kept the rows, then trust the design.", ar: "اثبت إن التقسيم حافظ على الصفوف، وبعدها وثق في التصميم." },
          source: "PostgreSQL Documentation — SELECT, <span dir=\"ltr\">postgresql.org/docs/current/sql-select.html</span>",
        },
      ],
    },

    /* ================= 2:2:0 Advanced database design ================= */
    {
      id: "db-design",
      key: "2:2:0",
      mark: "⛃",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L01 — Advanced database design", ar: "G02-U3-L01 — تصميم قواعد بيانات متقدم" },
      title: { en: "Design for the questions you will ask", ar: "صمّم للأسئلة اللي هتسألها" },
      subtitle: {
        en: "A schema is judged by the queries it makes easy and the anomalies it makes impossible.",
        ar: "المخطط بيتحكم عليه بالاستعلامات اللي بيسهّلها والشذوذ اللي بيمنعه.",
      },
      scenes: [
        {
          id: "relations",
          diagram: "database-relationships",
          title: { en: "Cardinality decides the shape", ar: "العلاقة هي اللي بتحدد الشكل" },
          caption: {
            en: "One-to-many puts the key on the many side; many-to-many needs a table in between.",
            ar: "واحد لمتعدد بيحط المفتاح في جانب المتعدد، ومتعدد لمتعدد محتاج جدول في النص.",
          },
          body: [
            { en: "Write the cardinality on both directions before creating any table: one student has many enrolments, each enrolment one student.", ar: "اكتب العلاقة في الاتجاهين قبل ما تعمل أي جدول: طالب عنده تسجيلات كتير، وكل تسجيل لطالب واحد." },
            { en: "A nullable foreign key is a design smell: it says the relationship exists sometimes, which is a different entity.", ar: "المفتاح الأجنبي اللي بيقبل null علامة تصميم: معناه العلاقة موجودة ساعات، وده كيان تاني." },
          ],
          keyline: { en: "Say the relationship out loud in both directions before you draw it.", ar: "قول العلاقة بصوت عالي في الاتجاهين قبل ما ترسمها." },
          source: "PostgreSQL Documentation — Data definition, <span dir=\"ltr\">postgresql.org/docs/current/ddl.html</span>",
        },
        {
          id: "constraints",
          diagram: "sql-query",
          title: { en: "Let the database refuse bad rows", ar: "خلي قاعدة البيانات ترفض الصفوف الغلط" },
          caption: {
            en: "A unique constraint rejects the second duplicate row, whatever program wrote it.",
            ar: "قيد التفرد بيرفض الصف المكرر التاني، أي برنامج كتبه.",
          },
          body: [
            { en: "Constraints are the only rule every writer obeys: the script, the manual edit and the future service.", ar: "القيود هي القاعدة الوحيدة اللي كل كاتب بيطيعها: السكربت والتعديل اليدوي والخدمة الجديدة." },
            { en: "Check the constraint fires: insert a duplicate on purpose and watch it fail.", ar: "اتأكد إن القيد بيشتغل: أدخل تكرار بالقصد وشوفه بيفشل." },
          ],
          keyline: { en: "A rule that lives only in code is a rule with exceptions.", ar: "القاعدة اللي عايشة في الكود بس قاعدة فيها استثناءات." },
          source: "PostgreSQL Documentation — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
      ],
    },

    /* ================= 2:2:1 Indexing and denormalization ================= */
    {
      id: "indexing",
      key: "2:2:1",
      mark: "⌗",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L02 — Indexing and denormalization", ar: "G02-U3-L02 — الفهارس وإلغاء التطبيع" },
      title: { en: "An index buys reads with writes", ar: "الفهرس بيشتري القراءة بالكتابة" },
      subtitle: {
        en: "An index is a second copy of one column, sorted, that must be updated on every write.",
        ar: "الفهرس نسخة تانية من عمود واحد مرتبة، ولازم تتحدث مع كل كتابة.",
      },
      scenes: [
        {
          id: "lookup",
          diagram: "data-structures",
          title: { en: "Sorted means fewer steps", ar: "المرتّب معناه خطوات أقل" },
          caption: {
            en: "A sorted structure finds one row in about log n comparisons instead of scanning all n.",
            ar: "التركيب المرتّب بيلاقي صف في حوالي log n مقارنة بدل مسح كل الصفوف.",
          },
          body: [
            { en: "An index on the column you filter by changes the plan; an index on a column you never filter by only slows writes.", ar: "الفهرس على العمود اللي بتفلتر بيه بيغيّر الخطة، والفهرس على عمود مش بتفلتر بيه بيبطّأ الكتابة بس." },
            { en: "Read the query plan before and after adding the index. Without the plan, the index is a guess.", ar: "اقرا خطة الاستعلام قبل وبعد إضافة الفهرس. من غير الخطة الفهرس تخمين." },
          ],
          keyline: { en: "Index the columns in your WHERE clause, and count the writes you pay for it.", ar: "افهرس أعمدة الـWHERE، واحسب الكتابات اللي بتدفع تمنها." },
          source: "PostgreSQL Documentation — Indexes, <span dir=\"ltr\">postgresql.org/docs/current/indexes.html</span>",
        },
        {
          id: "denorm",
          diagram: "sql-query",
          title: { en: "Denormalise only with a measurement", ar: "الغي التطبيع بقياس بس" },
          caption: {
            en: "Keeping a total on the parent row saves a join and creates a value that can disagree.",
            ar: "الاحتفاظ بمجموع على صف الأب بيوفر ربط وبيعمل قيمة ممكن تتناقض.",
          },
          body: [
            { en: "If you store a derived total, you must also decide when it is recalculated and what happens when the two disagree.", ar: "لو خزّنت مجموع مشتق، لازم تحدد امتى بيتحسب من جديد وإيه اللي يحصل لو الاتنين اختلفوا." },
            { en: "Measure first: a join over an indexed key is often fast enough that the copy is not worth its risk.", ar: "قيس الأول: الربط على مفتاح مفهرس غالبًا سريع كفاية إن النسخة مش مستاهلة خطرها." },
          ],
          keyline: { en: "A duplicated value is a decision you must maintain forever.", ar: "القيمة المكررة قرار لازم تصونه للأبد." },
          source: "PostgreSQL Documentation — Indexes, <span dir=\"ltr\">postgresql.org/docs/current/indexes.html</span>",
        },
      ],
    },

    /* ================= 2:2:2 Advanced SQL ================= */
    {
      id: "advanced-sql",
      key: "2:2:2",
      mark: "⌘",
      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U3-L03 — Advanced SQL", ar: "G02-U3-L03 — SQL متقدم" },
      title: { en: "Group, then filter the groups", ar: "جمّع، وبعدين فلتر المجموعات" },
      subtitle: {
        en: "WHERE filters rows before grouping; HAVING filters groups after. Mixing them changes the answer.",
        ar: "WHERE بيفلتر الصفوف قبل التجميع، وHAVING بيفلتر المجموعات بعده. الخلط بينهم بيغيّر الإجابة.",
      },
      scenes: [
        {
          id: "query",
          diagram: "sql-query",
          title: { en: "One query, one question", ar: "استعلام واحد، سؤال واحد" },
          caption: {
            en: "SELECT reads the columns, WHERE picks the rows, GROUP BY builds the groups, ORDER BY sorts the result.",
            ar: "SELECT بيقرا الأعمدة، وWHERE بيختار الصفوف، وGROUP BY بيبني المجموعات، وORDER BY بيرتب النتيجة.",
          },
          body: [
            { en: "The result of a grouped query has one row per group; any column in SELECT must be in GROUP BY or inside an aggregate.", ar: "نتيجة الاستعلام المجمّع فيها صف لكل مجموعة، وأي عمود في SELECT لازم يكون في GROUP BY أو جوه دالة تجميع." },
            { en: "Count rows with ⁦COUNT(*)⁩ and distinct values with ⁦COUNT(DISTINCT col)⁩: they answer different questions.", ar: "عدّ الصفوف بـ⁦COUNT(*)⁩ والقيم المختلفة بـ⁦COUNT(DISTINCT col)⁩: بترد على سؤالين مختلفين." },
          ],
          keyline: { en: "Say whether you are counting rows or counting values.", ar: "قول بتعدّ صفوف ولا بتعدّ قيم." },
          source: "PostgreSQL Documentation — SELECT, <span dir=\"ltr\">postgresql.org/docs/current/sql-select.html</span>",
        },
        {
          id: "order",
          diagram: "data-pipelines",
          title: { en: "The order of clauses is the order of thought", ar: "ترتيب الجمل هو ترتيب التفكير" },
          caption: {
            en: "Rows are filtered, then grouped, then filtered again, then sorted — the pipeline explains the result.",
            ar: "الصفوف بتتفلتر، وبعدها بتتجمّع، وبعدها بتتفلتر تاني، وبعدها بتترتب — الخط بيفسّر النتيجة.",
          },
          body: [
            { en: "A row rejected by WHERE never reaches a group, so an aggregate cannot see it.", ar: "الصف اللي WHERE رفضه مش بيوصل لمجموعة، فدالة التجميع مش هتشوفه." },
            { en: "LIMIT without ORDER BY returns an arbitrary set: the database owes you no order.", ar: "LIMIT من غير ORDER BY بيرجّع مجموعة مش مضمون ترتيبها: قاعدة البيانات مش ملزمة بترتيب." },
          ],
          keyline: { en: "If the answer changes between runs, you are missing an ORDER BY.", ar: "لو الإجابة بتتغير بين تشغيل وتشغيل، ناقصك ORDER BY." },
          source: "PostgreSQL Documentation — SELECT, <span dir=\"ltr\">postgresql.org/docs/current/sql-select.html</span>",
        },
      ],
    }
  );
})();
