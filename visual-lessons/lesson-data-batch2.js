/* EBDA Visual Lessons — batch 2 of the 54-lesson generalisation.
 *
 * Curriculum order, continuing from batch 1. `1:0:1` is not here because the reference lesson
 * `programming` already teaches it scene by scene (variables, conditions, loops), and re-authoring
 * the same three scenes would be duplication, not coverage.
 *
 * Content rules unchanged: one idea per scene, every number comes from the figure itself,
 * every scene names its source, and a simulation is never described as a real run.
 */
(function () {
  "use strict";
  if (!window.VL_LESSONS || !Array.isArray(window.VL_LESSONS.lessons)) return;

  window.VL_LESSONS.lessons.push(
    /* ================= 1:0:2 Functions and debugging ================= */
    {
      id: "functions-debug",
      key: "1:0:2",
      mark: "ƒ",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L02 — Functions and debugging", ar: "G01-U1-L02 — الدوال وتصحيح الأخطاء" },
      title: { en: "Small functions you can test", ar: "دوال صغيرة تقدر تختبرها" },
      subtitle: {
        en: "A function with one job is a function you can check in one line.",
        ar: "الدالة اللي ليها شغلة واحدة هي دالة تقدر تتأكد منها بسطر واحد.",
      },
      scenes: [
        {
          id: "call",
          diagram: "functions",
          title: { en: "Inputs in, one value out", ar: "مدخلات تدخل، قيمة واحدة تخرج" },
          caption: {
            en: "⁦add(3, 4)⁩ returns 7 every time — the same inputs always give the same output.",
            ar: "⁦add(3, 4)⁩ بترجع 7 في كل مرة — نفس المدخلات بتدي نفس المخرجات دايمًا.",
          },
          body: [
            { en: "The parameters a and b are names bound inside the call. The caller's variables are not changed by the function.", ar: "المعاملات a و b أسماء مربوطة جوه النداء. متغيرات اللي بينادي مش بتتغير بسبب الدالة." },
            { en: "A function that returns a value can be tested; a function that prints can only be watched.", ar: "الدالة اللي بترجع قيمة تقدر تختبرها، واللي بتطبع تقدر بس تتفرج عليها." },
          ],
          keyline: { en: "Return the value, then assert on the value.", ar: "رجّع القيمة، وبعدين اتأكد من القيمة." },
          source: "Python 3 Tutorial — Defining functions, <span dir=\"ltr\">docs.python.org/3/tutorial/controlflow.html</span>",
        },
        {
          id: "narrow",
          diagram: "data-flow",
          title: { en: "Debug by narrowing the chain", ar: "صحّح بتضييق السلسلة" },
          caption: {
            en: "A wrong result at the end means the fault is in one of the steps before it.",
            ar: "نتيجة غلط في الآخر معناها إن العطل في خطوة من اللي قبلها.",
          },
          body: [
            { en: "Print or assert the value between steps. The first step where the value is wrong is the step that broke.", ar: "اطبع أو اتأكد من القيمة بين الخطوات. أول خطوة القيمة فيها غلط هي الخطوة اللي باظت." },
            { en: "Changing two things at once destroys the evidence: you no longer know which change fixed it.", ar: "تغيير حاجتين مع بعض بيضيّع الدليل: مش هتعرف أي تغيير هو اللي صلّح." },
          ],
          keyline: { en: "One change, one run, one observation.", ar: "تغيير واحد، تشغيل واحد، ملاحظة واحدة." },
          source: "Python 3 Tutorial — Errors and exceptions, <span dir=\"ltr\">docs.python.org/3/tutorial/errors.html</span>",
        },
      ],
    },

    /* ================= 1:0:3 Python libraries and modules ================= */
    {
      id: "modules",
      key: "1:0:3",
      mark: "¶",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L03 — Python libraries and modules", ar: "G01-U1-L03 — مكتبات ووحدات بايثون" },
      title: { en: "Borrow a function, not a copy", ar: "استعير دالة، مش نسخة" },
      subtitle: {
        en: "A module is a file of names. Import brings the names in; it does not paste the code.",
        ar: "الموديول ملف فيه أسماء. الاستيراد بيجيب الأسماء، مش بيلزق الكود.",
      },
      scenes: [
        {
          id: "names",
          diagram: "functions",
          title: { en: "A library is a set of tested functions", ar: "المكتبة مجموعة دوال متجرّبة" },
          caption: {
            en: "⁦math.sqrt(9)⁩ is a function someone else wrote, tested and documented.",
            ar: "⁦math.sqrt(9)⁩ دالة حد تاني كتبها واختبرها ووثّقها.",
          },
          body: [
            { en: "Using a library means trusting its contract, not its source. Read what it promises for edge cases before you rely on it.", ar: "استخدام مكتبة معناه إنك تثق في عقدها مش في كودها. اقرا هي بتوعد بإيه في الحالات الطرفية قبل ما تعتمد عليها." },
            { en: "import math brings one module name; from math import sqrt brings one function name. The second hides where the function came from.", ar: "import math بيجيب اسم موديول واحد، وfrom math import sqrt بيجيب اسم دالة واحد. التاني بيخفي الدالة جاية منين." },
          ],
          keyline: { en: "Know which name came from which module when you read the code a month later.", ar: "اعرف كل اسم جاي من أنهي موديول لما تقرا الكود بعد شهر." },
          source: "Python 3 Tutorial — Modules, <span dir=\"ltr\">docs.python.org/3/tutorial/modules.html</span>",
        },
        {
          id: "deps",
          diagram: "data-pipelines",
          title: { en: "Every dependency is a stage you do not control", ar: "كل اعتمادية مرحلة مش تحت إيدك" },
          caption: {
            en: "One stage failing stops the chain, and the counts tell you which stage it was.",
            ar: "فشل مرحلة واحدة بيوقف السلسلة، والأرقام بتقولك المرحلة كانت إيه.",
          },
          body: [
            { en: "Pin the version. An unpinned library updates under you and the failure appears in your code, not theirs.", ar: "ثبّت النسخة. المكتبة غير المثبتة بتتحدّث من غير علمك، والعطل بيظهر في كودك مش في كودها." },
            { en: "A module you cannot replace has become part of your program's contract.", ar: "الموديول اللي مش قادر تستبدله بقى جزء من عقد برنامجك." },
          ],
          keyline: { en: "Log the version you actually ran with.", ar: "سجّل النسخة اللي اشتغلت بيها فعلًا." },
          source: "Python 3 Tutorial — Modules, <span dir=\"ltr\">docs.python.org/3/tutorial/modules.html</span>",
        },
      ],
    },

    /* ================= 1:0:5 Managing data and risks ================= */
    {
      id: "data-risk",
      key: "1:0:5",
      mark: "⛁",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L05 — Managing data and risks", ar: "G01-U1-L05 — إدارة البيانات والمخاطر" },
      title: { en: "Two numbers that define the risk", ar: "رقمين بيحددوا المخاطرة" },
      subtitle: {
        en: "RPO is how much data you may lose. RTO is how long you may be down. Both are decisions, not features.",
        ar: "RPO هو قد إيه بيانات مسموح تخسرها. RTO هو قد إيه وقت مسموح توقف. الاتنين قرارات، مش خصائص.",
      },
      scenes: [
        {
          id: "rpo",
          diagram: "backup-recovery",
          title: { en: "Backup frequency sets the loss", ar: "تكرار النسخ هو اللي بيحدد الخسارة" },
          caption: {
            en: "A full backup plus daily changes gives a restore point; the gap to the incident is the data you lose.",
            ar: "نسخة كاملة مع تغييرات يومية بتدي نقطة استرجاع، والمسافة للحادثة هي البيانات اللي هتخسرها.",
          },
          body: [
            { en: "Daily backups mean up to 24 hours of work can vanish. If that is unacceptable, the backup schedule is wrong, not the recovery.", ar: "نسخة كل يوم معناها إن شغل 24 ساعة ممكن يضيع. لو ده مش مقبول، فجدول النسخ هو الغلط مش الاسترجاع." },
            { en: "A backup nobody restored is a hope. Restore it on a schedule and time the restore, or RTO is a guess.", ar: "نسخة محدش جرّب يسترجعها أمل. استرجعها بجدول وقيس الوقت، وإلا الـRTO تخمين." },
          ],
          keyline: { en: "RPO is chosen by the backup schedule; RTO is proven by a timed restore.", ar: "الـRPO بيتحدد بجدول النسخ، والـRTO بيتثبت باسترجاع موقوت." },
          source: "NIST SP 800-34 Rev. 1 — Contingency planning guide",
        },
        {
          id: "counts",
          diagram: "data-pipelines",
          title: { en: "Log the counts, not the feeling", ar: "سجّل الأرقام، مش الإحساس" },
          caption: {
            en: "Rows in, rows out, rows rejected: the three numbers are the whole health check.",
            ar: "صفوف داخلة، خارجة، ومرفوضة: التلات أرقام هما فحص الصحة كله.",
          },
          body: [
            { en: "When the counts stop adding up, the pipeline is losing data even if it reports success.", ar: "لما الأرقام توقف تتساوى، الخط بيفقد بيانات حتى لو قال إنه نجح." },
            { en: "Keep the rejected rows with their reason. They are the cheapest way to find a bad source.", ar: "احتفظ بالصفوف المرفوضة مع سببها. دي أرخص طريقة تكتشف مصدر بيانات وحش." },
          ],
          keyline: { en: "Silence is not success. A count is.", ar: "السكوت مش نجاح. الرقم هو النجاح." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 10",
        },
      ],
    },

    /* ================= 1:0:8 Project development ================= */
    {
      id: "projects",
      key: "1:0:8",
      mark: "▦",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L08 — Project development", ar: "G01-U1-L08 — تطوير المشروعات" },
      title: { en: "Ship in stages you can verify", ar: "سلّم على مراحل تقدر تتحقق منها" },
      subtitle: {
        en: "A project is a chain of small stages, each with a check that says it is done.",
        ar: "المشروع سلسلة مراحل صغيرة، كل واحدة ليها فحص بيقول إنها خلصت.",
      },
      scenes: [
        {
          id: "stages",
          diagram: "data-flow",
          title: { en: "Each stage removes noise", ar: "كل مرحلة بتشيل فوضى" },
          caption: {
            en: "Collect, clean, transform, store, analyse: a failure in one stage travels to the end.",
            ar: "اجمع، نظّف، حوّل، خزّن، حلّل: فشل مرحلة بيكمل لآخر السلسلة.",
          },
          body: [
            { en: "Do not start the next stage until the previous one has a check you can run in one command.", ar: "متبدأش المرحلة اللي بعدها قبل ما اللي قبلها يبقى ليها فحص تشغله بأمر واحد." },
            { en: "A demo is a stage too: it proves the path works end to end, not that the numbers are right.", ar: "العرض التجريبي مرحلة كمان: بيثبت إن الطريق شغال من أوله لآخره، مش إن الأرقام صح." },
          ],
          keyline: { en: "Define done as a check, not as a feeling.", ar: "عرّف \"خلص\" كفحص، مش كإحساس." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 1",
        },
        {
          id: "where",
          diagram: "server-infrastructure",
          title: { en: "Know where it runs and what can fail", ar: "اعرف بيشتغل فين وإيه اللي ممكن يفشل" },
          caption: {
            en: "Every layer has at least one single point of failure: the balancer, a server, the database, the backup.",
            ar: "كل طبقة فيها نقطة فشل واحدة على الأقل: الموزّع، سيرفر، قاعدة البيانات، النسخة الاحتياطية.",
          },
          body: [
            { en: "A project that only runs on your laptop is not deployed. Name the machine, the account and the database it uses.", ar: "المشروع اللي بيشتغل على لابتوبك بس مش منشور. سمّي الجهاز والحساب وقاعدة البيانات اللي بيستخدمها." },
            { en: "One server with no backup means the failure is not a question of if.", ar: "سيرفر واحد من غير نسخة احتياطية معناه إن الفشل مسألة وقت مش احتمال." },
          ],
          keyline: { en: "Write down the single point of failure before someone finds it for you.", ar: "اكتب نقطة الفشل الواحدة قبل ما حد يكتشفها لك." },
          source: "NIST SP 800-34 Rev. 1 — Contingency planning guide",
        },
      ],
    },

    /* ================= 1:1:0 Probability and statistics ================= */
    {
      id: "probability-intro",
      key: "1:1:0",
      mark: "P",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L01 — Probability and statistics", ar: "G01-U2-L01 — الاحتمال والإحصاء" },
      title: { en: "Count the outcomes before you guess", ar: "عدّ النواتج قبل ما تخمّن" },
      subtitle: {
        en: "Probability is a ratio of counts; statistics runs the other way, from a sample back to the whole.",
        ar: "الاحتمال نسبة بين عددين، والإحصاء بيمشي في العكس: من العينة للكل.",
      },
      scenes: [
        {
          id: "dice",
          diagram: "probability",
          title: { en: "36 outcomes, 6 of them make 7", ar: "36 نتيجة، 6 منهم بيعملوا 7" },
          caption: {
            en: "P(sum = 7) = 6/36 = 1/6 ≈ 0.167, because the 36 outcomes are equally likely.",
            ar: "⁦P(المجموع = 7) = 6/36 = 1/6 ≈ 0.167⁩، لأن الـ36 نتيجة متساوية الاحتمال.",
          },
          body: [
            { en: "The counting argument only works when the outcomes are equally likely. Loaded dice break the ratio, not the arithmetic.", ar: "حساب الاحتمال بالعدّ بيشتغل بس لما النواتج متساوية. الزهر المحمّل بيكسر النسبة مش الحساب." },
            { en: "Probability of an event plus the probability of its complement is 1. That is the fastest check on any answer.", ar: "احتمال الحدث + احتمال عكسه = 1. ده أسرع فحص لأي إجابة." },
          ],
          keyline: { en: "If your probability is above 1 or below 0, the set was counted wrong.", ar: "لو الاحتمال طلع أكبر من 1 أو أصغر من 0، المجموعة اتعدّت غلط." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 3 (Probability topics)",
        },
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "A distribution is the whole picture", ar: "التوزيع هو الصورة الكاملة" },
          caption: {
            en: "The shape decides which summary is honest: mean and SD for a symmetric curve, median and quartiles for a skewed one.",
            ar: "الشكل هو اللي بيحدد الملخص الأمين: المتوسط والانحراف للمنحنى المتماثل، والوسيط والربيعات للملتوي.",
          },
          body: [
            { en: "A probability distribution assigns a probability to every possible value; a histogram estimates it from data.", ar: "توزيع الاحتمال بيدي احتمال لكل قيمة ممكنة، والمدرّج التكراري بيقدّره من البيانات." },
            { en: "Two data sets can share a mean and differ completely in spread and shape.", ar: "مجموعتين بيانات ممكن يتفقوا في المتوسط ويختلفوا تمامًا في الانتشار والشكل." },
          ],
          keyline: { en: "Report the shape with the number, or the number lies by omission.", ar: "قول الشكل مع الرقم، وإلا الرقم بيكذب بالحذف." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2 and ch. 5",
        },
      ],
    },

    /* ================= 1:1:1 Excel basics ================= */
    {
      id: "spreadsheets",
      key: "1:1:1",
      mark: "▩",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L05 — Excel basics", ar: "G01-U2-L05 — أساسيات إكسل" },
      title: { en: "A cell is a formula, not a value", ar: "الخلية معادلة، مش قيمة" },
      subtitle: {
        en: "A spreadsheet stores relations. Change one input and every dependent cell recomputes.",
        ar: "الشيت بيخزّن علاقات. غيّر مدخل واحد وكل خلية معتمدة عليه بتتحسب من جديد.",
      },
      scenes: [
        {
          id: "formula",
          diagram: "math-operations",
          title: { en: "The relation is the content", ar: "العلاقة هي المحتوى" },
          caption: {
            en: "⁦=2*A1+1⁩ is a relation, not the number 7: the cell shows the result of the relation.",
            ar: "⁦=2*A1+1⁩ علاقة مش الرقم 7: الخلية بتعرض نتيجة العلاقة.",
          },
          body: [
            { en: "Typing 7 destroys the relation. The next time the input changes, the cell stays wrong silently.", ar: "كتابة 7 بتمسح العلاقة. أول ما المدخل يتغير، الخلية تفضل غلط في صمت." },
            { en: "Absolute and relative references decide what moves when you copy a formula down a column.", ar: "المراجع المطلقة والنسبية هي اللي بتحدد إيه اللي بيتحرك لما تنسخ معادلة لتحت في العمود." },
          ],
          keyline: { en: "If you typed a number where a formula belongs, the sheet is now a picture.", ar: "لو كتبت رقم مكان معادلة، الشيت بقى صورة." },
          source: "Microsoft Support — Overview of formulas in Excel",
        },
        {
          id: "column",
          diagram: "data-flow",
          title: { en: "A sheet is a small pipeline", ar: "الشيت خط صغير" },
          caption: {
            en: "Raw column, then a calculated column, then a summary: each step should be visible, not hidden in one giant cell.",
            ar: "عمود خام، وبعده عمود محسوب، وبعده ملخص: كل خطوة تبان، مش مخفية في خلية عملاقة.",
          },
          body: [
            { en: "Keep one row per record and one meaning per column, or every later calculation has to guess.", ar: "صف واحد لكل سجل ومعنى واحد لكل عمود، وإلا كل حساب بعدها بيخمّن." },
            { en: "A merged cell breaks sorting and filtering: the value lives in one place but looks like it covers several.", ar: "الخلية المدمجة بتكسر الترتيب والفلترة: القيمة في مكان واحد بس شكلها مغطية كذا خلية." },
          ],
          keyline: { en: "Tidy data first; every chart after that gets easier.", ar: "رتّب البيانات الأول، وكل رسم بعدها بيبقى أسهل." },
          source: "Microsoft Support — Overview of formulas in Excel",
        },
      ],
    },

    /* ================= 1:1:5 Gradient descent ================= */
    {
      id: "gradient-descent",
      key: "1:1:5",
      mark: "∇",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L06 — Gradient descent", ar: "G01-U2-L06 — الانحدار بالتدرّج" },
      title: { en: "Walk downhill, one step at a time", ar: "امشي نازل، خطوة خطوة" },
      subtitle: {
        en: "The gradient gives the direction; the learning rate gives the step. Too big and you bounce, too small and you crawl.",
        ar: "التدرّج بيدي الاتجاه، ومعدل التعلّم بيدي الخطوة. كبير أوي فبتتنطط، وصغير أوي فبتزحف.",
      },
      scenes: [
        {
          id: "slope",
          diagram: "derivative-tangent",
          title: { en: "The slope points uphill", ar: "الميل بيشاور ناحية الطلوع" },
          caption: {
            en: "At x = 3 the curve ⁦f(x) = x²/4⁩ has slope 1.5, so the way down is the negative direction.",
            ar: "عند x = 3 المنحنى ⁦f(x) = x²/4⁩ ميله 1.5، فالطريق لتحت هو الاتجاه السالب.",
          },
          body: [
            { en: "Each step moves the weight against the slope: w ← w − lr · f'(w). The sign is the whole algorithm.", ar: "كل خطوة بتتحرك عكس الميل: w ← w − lr · f'(w). الإشارة هي الخوارزمية كلها." },
            { en: "Near the minimum the slope shrinks, so the steps shrink with it: no separate rule is needed to stop.", ar: "قرب أقل نقطة الميل بيصغر، فالخطوات بتصغر معاه: مش محتاج قاعدة تانية للوقوف." },
          ],
          keyline: { en: "Gradient descent follows the slope, it does not jump to the answer.", ar: "الانحدار بالتدرّج بيمشي ورا الميل، مش بينط للحل." },
          source: "Goodfellow, Bengio &amp; Courville, <i>Deep Learning</i>, §4.3",
        },
        {
          id: "many",
          diagram: "vectors-matrices",
          title: { en: "Many weights, one direction", ar: "أوزان كتير، اتجاه واحد" },
          caption: {
            en: "With two or more weights the slope becomes a vector: one partial derivative per weight.",
            ar: "مع وزن أو أكتر، الميل بيبقى متجه: مشتقة جزئية لكل وزن.",
          },
          body: [
            { en: "The step is applied to all weights at once using the gradient measured before the step. Updating one weight and re-measuring inside the same step changes the algorithm.", ar: "الخطوة بتتطبق على كل الأوزان مرة واحدة بالتدرّج المقيس قبل الخطوة. تحديث وزن وإعادة القياس في نفس الخطوة بيغيّر الخوارزمية." },
            { en: "A dot product of zero between two gradients means the two directions are independent, not that learning stopped.", ar: "الضرب النقطي صفر بين تدرّجين معناه إن الاتجاهين مستقلين، مش إن التعلّم وقف." },
          ],
          keyline: { en: "One gradient, one step, then measure again.", ar: "تدرّج واحد، خطوة واحدة، وبعدها قيس تاني." },
          source: "Goodfellow, Bengio &amp; Courville, <i>Deep Learning</i>, §4.3",
        },
      ],
    },

    /* ================= 1:2:0 Excel visualization ================= */
    {
      id: "excel-charts",
      key: "1:2:0",
      mark: "▥",
      domain: { en: "Data analysis", ar: "تحليل البيانات" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U3-L01 — Excel visualization", ar: "G01-U3-L01 — تصوير البيانات بإكسل" },
      title: { en: "The chart type is a claim", ar: "نوع الرسم ادعاء" },
      subtitle: {
        en: "A bar chart compares categories; a line claims continuity; a histogram shows a distribution.",
        ar: "الأعمدة بتقارن فئات، والخط بيدّعي استمرارية، والمدرّج بيوضّح توزيع.",
      },
      scenes: [
        {
          id: "type",
          diagram: "math-operations",
          title: { en: "Draw the relation you mean", ar: "ارسم العلاقة اللي تقصدها" },
          caption: {
            en: "A relation between two numbers is a curve or a line; categories have no in-between values.",
            ar: "العلاقة بين رقمين منحنى أو خط، والفئات مفيش بينها قيم.",
          },
          body: [
            { en: "A line between unordered categories invents a trend the data does not contain.", ar: "خط بين فئات غير مرتبة بيختلق اتجاه مش موجود في البيانات." },
            { en: "Cutting the y-axis above zero makes small differences look enormous. State the axis range when you do it.", ar: "قطع محور الصادي فوق الصفر بيخلي فروق صغيرة تبان ضخمة. اكتب مدى المحور لو عملتها." },
          ],
          keyline: { en: "Choose the chart by the question, not by what looks impressive.", ar: "اختار الرسم حسب السؤال، مش حسب اللي شكله حلو." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2 (Presenting data)",
        },
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "The histogram shows the shape", ar: "المدرّج بيوضّح الشكل" },
          caption: {
            en: "Bin width decides what you see: too wide hides the peak, too narrow shows noise as structure.",
            ar: "عرض الفئة هو اللي بيحدد اللي تشوفه: عريض بيخفي القمة، وضيق بيحوّل الضوضاء لشكل.",
          },
          body: [
            { en: "A histogram of a symmetric curve is roughly bell-shaped; a skewed one leans to its tail.", ar: "مدرّج المنحنى المتماثل قريب من الجرس، والملتوي بيميل ناحية ذيله." },
            { en: "A bar chart with gaps is not a histogram: gaps say the categories are separate.", ar: "مخطط الأعمدة اللي فيه فراغات مش مدرّج: الفراغات بتقول إن الفئات منفصلة." },
          ],
          keyline: { en: "Look at the distribution before you quote a mean.", ar: "بص على التوزيع قبل ما تقتبس متوسط." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2 (Histograms)",
        },
      ],
    },

    /* ================= 1:2:1 Advanced visualization ================= */
    {
      id: "viz-advanced",
      key: "1:2:1",
      mark: "◔",
      domain: { en: "Data analysis", ar: "تحليل البيانات" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U3-L02 — Advanced visualization", ar: "G01-U3-L02 — التصوير المتقدم للبيانات" },
      title: { en: "A dashboard is the end of a pipeline", ar: "لوحة المتابعة آخر خط الأنابيب" },
      subtitle: {
        en: "Every number on a dashboard was filtered, joined and aggregated before it got there.",
        ar: "كل رقم على لوحة المتابعة اتفلتر واتربط واتجمّع قبل ما يوصل هناك.",
      },
      scenes: [
        {
          id: "chain",
          diagram: "data-pipelines",
          title: { en: "The dashboard is stage five", ar: "اللوحة هي المرحلة الخامسة" },
          caption: {
            en: "Source, validate, transform, warehouse, dashboard: the chart inherits every earlier decision.",
            ar: "المصدر، التحقق، التحويل، المستودع، اللوحة: الرسم بيورث كل قرار قبله.",
          },
          body: [
            { en: "A dashboard that disagrees with the source is usually a filter, a time zone or a join, not a chart bug.", ar: "لوحة بتخالف المصدر غالبًا السبب فلتر أو توقيت أو ربط، مش عيب في الرسم." },
            { en: "Row counts at each stage let you prove the number on the chart came from the rows you think.", ar: "أعداد الصفوف في كل مرحلة بتخليك تثبت إن رقم الرسم جاي من الصفوف اللي تقصدها." },
          ],
          keyline: { en: "Trace the number back to the row before you defend the chart.", ar: "تتبّع الرقم لحد الصف قبل ما تدافع عن الرسم." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 10",
        },
        {
          id: "honesty",
          diagram: "distributions",
          title: { en: "Aggregates hide the shape", ar: "المتوسطات بتخفي الشكل" },
          caption: {
            en: "One average can describe two completely different distributions.",
            ar: "متوسط واحد ممكن يوصف توزيعين مختلفين تمامًا.",
          },
          body: [
            { en: "Show the distribution behind a headline number: a chart of the mean alone cannot be checked.", ar: "اعرض التوزيع اللي ورا الرقم الرئيسي: رسم للمتوسط لوحده مش قابل للتحقق." },
            { en: "When a dashboard number moves, the question is which stage changed: the source, the filter or the code.", ar: "لما رقم اللوحة يتحرك، السؤال هو أنهي مرحلة اتغيرت: المصدر ولا الفلتر ولا الكود." },
          ],
          keyline: { en: "A single number is a summary; a summary you cannot audit is decoration.", ar: "الرقم الواحد ملخص، والملخص اللي مش قابل للمراجعة ديكور." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2",
        },
      ],
    },

    /* ================= 1:2:2 Python data storytelling ================= */
    {
      id: "storytelling",
      key: "1:2:2",
      mark: "✎",
      domain: { en: "Data analysis", ar: "تحليل البيانات" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U3-L03 — Python data storytelling", ar: "G01-U3-L03 — سرد القصص بالبيانات" },
      title: { en: "A story with a number in it", ar: "حكاية فيها رقم" },
      subtitle: {
        en: "The claim comes first, then the evidence, then the caveat. The chart serves the claim, not the reverse.",
        ar: "الادعاء الأول، وبعده الدليل، وبعده التحفّظ. الرسم بيخدم الادعاء، مش العكس.",
      },
      scenes: [
        {
          id: "claim",
          diagram: "data-pipelines",
          title: { en: "Trace the claim to a stage", ar: "وصّل الادعاء بمرحلة" },
          caption: {
            en: "Each stage keeps its counts, so a claim about the data can be checked stage by stage.",
            ar: "كل مرحلة بتحتفظ بأرقامها، فالادعاء عن البيانات بيتفحص مرحلة مرحلة.",
          },
          body: [
            { en: "State the comparison you are making: against last month, against another group, or against a target. Without a baseline a number means nothing.", ar: "قول بتقارن بمين: بالشهر اللي فات، بمجموعة تانية، ولا بهدف. من غير أساس للمقارنة الرقم مالوش معنى." },
            { en: "Rejections are part of the story: 158 dropped rows change how the remaining 9,842 should be read.", ar: "المرفوض جزء من الحكاية: 158 صف مستبعد بيغيّر طريقة قراءة الـ9,842 الباقيين." },
          ],
          keyline: { en: "Name the baseline before you name the change.", ar: "سمّي أساس المقارنة قبل ما تسمّي التغيّر." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 10",
        },
        {
          id: "honest",
          diagram: "math-operations",
          title: { en: "One chart, one message", ar: "رسم واحد، رسالة واحدة" },
          caption: {
            en: "A chart that needs three sentences to explain is carrying three claims, not one.",
            ar: "الرسم اللي محتاج تلات جمل يتفسّر شايل تلات ادعاءات مش واحد.",
          },
          body: [
            { en: "Show the calculation that produced the number, not only the number: readers who can check it trust it.", ar: "اعرض الحساب اللي طلّع الرقم، مش الرقم بس: اللي يقدر يتحقق بيثق." },
            { en: "State what the data cannot say. A correlation in a sample of 30 is not a law about the population.", ar: "قول البيانات مش قادرة تقوله. ارتباط في عينة 30 مش قانون على المجتمع كله." },
          ],
          keyline: { en: "The caveat belongs in the same slide as the claim.", ar: "التحفّظ مكانه نفس الشريحة اللي فيها الادعاء." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 1 (Sampling and data)",
        },
      ],
    }
  );
})();
