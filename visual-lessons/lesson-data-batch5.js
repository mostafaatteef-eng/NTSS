/* EBDA Visual Lessons — batch 5 of the 54-lesson generalisation.
 *
 * Grade 3, units 2 and 3: the whole data-annotation unit (3:1:1 to 3:1:5) and
 * the whole AI-operations unit (3:2:0 to 3:2:5). With this batch every one of
 * the 54 curriculum keys has its own real lesson; nothing is a placeholder.
 *
 * Content rules unchanged: one idea per scene, every number on screen comes
 * from the figure or the simulation itself, every scene names its source, and a
 * simulation is never described as a real run. Figures stay bilingual: Arabic
 * first in Arabic mode, English kept for code and exam terms.
 */
(function () {
  "use strict";
  if (!window.VL_LESSONS || !Array.isArray(window.VL_LESSONS.lessons)) return;

  window.VL_LESSONS.lessons.push(
    /* ================= 3:1:1 Data annotation basics ================= */
    {
      id: "ai-annotation",
      key: "3:1:1",
      mark: "BB",
      domain: { en: "Data annotation", ar: "توسيم البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L02 — Data annotation basics", ar: "G03-U2-L02 — أساسيات توسيم البيانات" },
      title: { en: "A box and a word make one example", ar: "مربع وكلمة بيعملوا مثال واحد" },
      subtitle: {
        en: "The box says where the thing is, the class says what it is, and the two together are one example the model learns from.",
        ar: "المربع بيقول الحاجة فين، والفئة بتقول هي إيه، والاتنين مع بعض بيعملوا المثال اللي الموديل بيتعلم منه.",
      },
      scenes: [
        {
          id: "kinds",
          diagram: "annotation-types",
          title: { en: "Three kinds of label", ar: "تلات أنواع من الوسم" },
          caption: {
            en: "Classification labels the whole image, detection puts a box around an object, and entity tagging marks a word inside a sentence.",
            ar: "التصنيف بيوسم الصورة كلها، والكشف بيحط مربع حوالين العنصر، وتوسيم الكيانات بيعلّم كلمة جوّه الجملة.",
          },
          body: [
            { en: "Pick the kind from the question you will ask later. A box is only useful if the model has to say where, not just what.", ar: "اختار النوع من السؤال اللي هتسأله بعدين. المربع مفيد بس لو الموديل لازم يقول فين، مش بس إيه." },
            { en: "A class list is a decision you write down once: every name in it is a name the model can learn, and every name missing is one it cannot.", ar: "قايمة الفئات قرار بتكتبه مرة: كل اسم فيها اسم الموديل يقدر يتعلمه، وكل اسم ناقص اسم مش هيتعلمه." },
          ],
          keyline: { en: "The label is a decision about the question, not a drawing about the picture.", ar: "الوسم قرار عن السؤال، مش رسمة عن الصورة." },
          source: "Label Studio — Labeling templates, <span dir=\"ltr\">labelstud.io/templates</span>",
        },
        {
          id: "quality",
          diagram: "data-annotation",
          title: { en: "The label sets the ceiling", ar: "الوسم هو اللي بيحدد السقف" },
          caption: {
            en: "A model trained on loose boxes learns the background as part of the object, and no amount of training removes that.",
            ar: "الموديل اللي اتدرب على مربعات واسعة بيتعلم الخلفية كأنها جزء من العنصر، ومفيش تدريب بيشيل الحكاية دي.",
          },
          body: [
            { en: "Annotation quality is a ceiling: a perfect model on weak labels still stops at the weak label.", ar: "جودة الوسم سقف: أحسن موديل على وسوم ضعيفة بيقف عند الوسم الضعيف." },
            { en: "Two annotators reading the same guideline differently is the usual cause, and a written rule with an example is the usual fix.", ar: "اتنين بيوسّموا نفس الحاجة وكل واحد فاهم الدليل بشكل مختلف هي السبب المعتاد، والحل المعتاد قاعدة مكتوبة مع مثال." },
          ],
          keyline: { en: "You cannot train your way out of a label you cannot define.", ar: "مش هتخرج بالتدريب من وسم مش قادر تعرّفه." },
          source: "Google People + AI Guidebook — Data Collection and Evaluation, <span dir=\"ltr\">pair.withgoogle.com/chapter/data-collection/</span>",
        },
      ],
    },

    /* ================= 3:1:2 The labeling tool ================= */
    {
      id: "ai-label-tool",
      key: "3:1:2",
      mark: "UI",
      domain: { en: "Data annotation", ar: "توسيم البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L03 — The labeling tool", ar: "G03-U2-L03 — أداة التوسيم" },
      title: { en: "The tool decides the mistakes you get", ar: "الأداة هي اللي بتحدد الأخطاء اللي هتجيبها" },
      subtitle: {
        en: "A fixed class list and one export format remove two whole families of error before anyone starts annotating.",
        ar: "قايمة فئات ثابتة وصيغة تصدير واحدة بيشيلوا عيلتين كاملتين من الأخطاء قبل ما حد يبدأ يوسّم.",
      },
      scenes: [
        {
          id: "inside",
          diagram: "annotation-tool",
          title: { en: "Box, class, export", ar: "مربع وفئة وتصدير" },
          caption: {
            en: "The box hugs the object, the class comes from a list you cannot mistype, and the export carries both as coordinates and a name.",
            ar: "المربع بيلف العنصر، والفئة بتيجي من قايمة مش ممكن تغلط في كتابتها، والتصدير شايل الاتنين: إحداثيات واسم.",
          },
          body: [
            { en: "A loose box teaches background as part of the object, and a tight box cuts the object itself. Both are errors the model inherits.", ar: "المربع الواسع بيدخّل الخلفية جوه العنصر، والمربع الضيق بيقص من العنصر نفسه. الاتنين أخطاء الموديل بيورثها." },
            { en: "Typing the class by hand splits one class into damaged, Damaged and dammaged, and the model then learns three classes with a handful of examples each.", ar: "كتابة الفئة بالإيد بتقسّم فئة واحدة لثلاثة: damaged و Damaged و dammaged، والموديل بعدها بيتعلم تلات فئات كل واحدة فيها شوية أمثلة." },
          ],
          keyline: { en: "Every field the tool lets you type freehand is a field that will drift.", ar: "كل خانة الأداة بتسيبك تكتبها بإيدك هي خانة هتختلف من واحد للتاني." },
          source: "Label Studio — Export annotations, <span dir=\"ltr\">labelstud.io/guide/export.html</span>",
        },
        {
          id: "pipeline",
          diagram: "data-flow",
          title: { en: "The label is one field in a pipeline", ar: "الوسم خانة واحدة في خط بيانات" },
          caption: {
            en: "Collect, clean, transform, store, analyse: the label enters at collect and has to survive every step after it.",
            ar: "جمع وتنظيف وتحويل وتخزين وتحليل: الوسم بيدخل عند الجمع ولازم يعدّي كل خطوة بعده سليم.",
          },
          body: [
            { en: "A resize or a crop that happens after labelling silently moves the box off the object unless the coordinates move with it.", ar: "أي تحجيم أو قص بيحصل بعد التوسيم بيزحزح المربع عن العنصر في صمت، إلا لو الإحداثيات اتحركت معاه." },
            { en: "Keep the image and the label file named by the same id, so a mismatch shows up as a missing file instead of a wrong box.", ar: "خلّي الصورة وملف الوسم بنفس المعرّف، كده أي عدم تطابق يظهر كملف ناقص مش كمربع غلط." },
          ],
          keyline: { en: "A label that survives the pipeline is worth more than a label that was perfect once.", ar: "وسم بيعيش في خط البيانات أنفع من وسم كان مثالي مرة واحدة." },
          source: "Albumentations — Bounding box augmentation, <span dir=\"ltr\">albumentations.ai/docs/getting_started/bounding_boxes_augmentation/</span>",
        },
      ],
    },

    /* ================= 3:1:3 Agreement between annotators ================= */
    {
      id: "ai-agreement",
      key: "3:1:3",
      mark: "IoU",
      domain: { en: "Data annotation", ar: "توسيم البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L04 — Agreement between annotators", ar: "G03-U2-L04 — اتفاق المراجعين" },
      title: { en: "Agreement is a number you can check", ar: "الاتفاق رقم تقدر تقيسه" },
      subtitle: {
        en: "IoU divides the shared area by the total area: 0.84 means the two boxes agree on most of the object, not all of it.",
        ar: "الـ<span dir=ltr>IoU</span> بيقسم المساحة المشتركة على المساحة الكلية: 0.84 يعني المربعين متفقين على أغلب العنصر مش كله.",
      },
      scenes: [
        {
          id: "iou",
          diagram: "annotation-agreement",
          title: { en: "Two boxes, one number", ar: "مربعين ورقم واحد" },
          caption: {
            en: "The overlap is 0.84 of the union here. Set the floor before you look at the data, not after.",
            ar: "التقاطع هنا 0.84 من الاتحاد. حدد الحد الأدنى قبل ما تبص على البيانات، مش بعدها.",
          },
          body: [
            { en: "IoU is intersection over union: shared area divided by the area either box covers. Two identical boxes give 1.00.", ar: "الـ<span dir=ltr>IoU</span> هو التقاطع على الاتحاد: المساحة المشتركة مقسومة على المساحة اللي أي مربع فيهم بيغطيها. مربعين متطابقين بيدّوا 1.00." },
            { en: "The threshold is your call: 0.80 accepts a small difference, and 0.95 rejects honest disagreement too.", ar: "الحد اللي تختاره انت: 0.80 بيقبل اختلاف بسيط، و0.95 بيرفض اختلاف أمين كمان." },
          ],
          keyline: { en: "Low agreement means the guideline is unclear, not that the annotators are careless.", ar: "الاتفاق الضعيف معناه الدليل مش واضح، مش إن المراجعين مهملين." },
          source: "Wikipedia — Jaccard index, <span dir=\"ltr\">en.wikipedia.org/wiki/Jaccard_index</span>",
        },
        {
          id: "sample",
          sim: "stats-mean",
          title: { en: "Check a sample, not one pair", ar: "افحص عينة مش زوج واحد" },
          caption: {
            en: "Agreement is an average over a sample of images: one hard image moves it, and one easy image hides it.",
            ar: "الاتفاق متوسط على عينة من الصور: صورة صعبة واحدة بتحرّكه، وصورة سهلة واحدة بتخبّيه.",
          },
          body: [
            { en: "Score the same sample twice, before and after a guideline change, so the comparison is between two readings of the same images.", ar: "قيّم نفس العينة مرتين، قبل تغيير الدليل وبعده، كده المقارنة بين قراءتين لنفس الصور." },
            { en: "Report the count next to the average. An average over five images is a hint; over two hundred it is a measurement.", ar: "اذكر العدد جنب المتوسط. متوسط على خمس صور مجرد مؤشر، وعلى ميتين صورة بقى قياس." },
          ],
          keyline: { en: "An average without its sample size is a rumour.", ar: "متوسط من غير عدد العينة مجرد كلام." },
          source: "Google People + AI Guidebook — Data Collection and Evaluation, <span dir=\"ltr\">pair.withgoogle.com/chapter/data-collection/</span>",
        },
      ],
    },

    /* ================= 3:1:4 Transformation and consistency ================= */
    {
      id: "ai-transform",
      key: "3:1:4",
      mark: "×",
      domain: { en: "Data annotation", ar: "توسيم البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L05 — Transformation and consistency", ar: "G03-U2-L05 — التحويل واتساق الوسوم" },
      title: { en: "Move the image, move the box", ar: "غيّر الصورة وغيّر المربع معاها" },
      subtitle: {
        en: "Resize halves both sides, so every coordinate halves with them. Skip that and the box lands somewhere else.",
        ar: "التحجيم بيقصّر الضلعين للنص، فكل إحداثي بيقصر معاهم. لو سبتهم، المربع بيروح مكان تاني.",
      },
      scenes: [
        {
          id: "resize",
          diagram: "annotation-transform",
          title: { en: "Half the size, half the coordinates", ar: "نص الحجم ونص الإحداثيات" },
          caption: {
            en: "⁦640×480⁩ becomes ⁦320×240⁩, so a box at 120,80 with size 160,120 becomes 60,40 with size 80,60.",
            ar: "من ⁦640×480⁩ لـ ⁦320×240⁩، فمربع عند 120,80 بحجم 160,120 بيبقى 60,40 بحجم 80,60.",
          },
          body: [
            { en: "Resize multiplies both coordinates and size by the same ratio, and the box keeps its place on the object.", ar: "التحجيم بيضرب الإحداثيات والحجم في نفس النسبة، والمربع بيفضل في مكانه على العنصر." },
            { en: "Then check the edges: a box that was inside the frame can leave it after a crop, and a box outside the frame is a label nobody can use.", ar: "وبعدها اتأكد من الحدود: مربع كان جوّه الإطار ممكن يطلع بره بعد القص، والمربع اللي بره الإطار وسم مش نافع." },
          ],
          keyline: { en: "Every geometric change to the image is a change to the label too.", ar: "أي تغيير هندسي في الصورة هو تغيير في الوسم كمان." },
          source: "PyTorch Vision — Transforming images and boxes, <span dir=\"ltr\">pytorch.org/vision/stable/transforms.html</span>",
        },
        {
          id: "rotate",
          sim: "vectors",
          diagram: "rotation-box-growth",
          title: { en: "Rotation is not a resize", ar: "الدوران مش تحجيم" },
          caption: {
            en: "A rotation moves each corner around the centre, and an axis-aligned box around a tilted object has to grow to still contain it.",
            ar: "الدوران بيحرّك كل ركنة حوالين المركز، والمربع الموازي للمحاور حوالين عنصر مايل لازم يكبر عشان يفضل شايله.",
          },
          body: [
            { en: "A corner at (x, y) becomes (x cos θ − y sin θ, x sin θ + y cos θ) around the centre, so both coordinates change together.", ar: "الركنة عند (x, y) بتبقى (x cos θ − y sin θ, x sin θ + y cos θ) حوالين المركز، فالإحداثيين بيتغيروا مع بعض." },
            { en: "Crop and rotation each need their own rule. Applying the resize rule to a rotation gives a box that looks plausible and is wrong.", ar: "القص والدوران كل واحد محتاج قاعدة لوحده. تطبيق قاعدة التحجيم على الدوران بيدّي مربع شكله معقول وهو غلط." },
          ],
          keyline: { en: "Same picture, different geometry, different rule.", ar: "نفس الصورة، هندسة مختلفة، قاعدة مختلفة." },
          source: "PyTorch Vision — Transforming images and boxes, <span dir=\"ltr\">pytorch.org/vision/stable/transforms.html</span>",
        },
      ],
    },

    /* ================= 3:1:5 Annotation projects ================= */
    {
      id: "ai-projects",
      key: "3:1:5",
      mark: "QA",
      domain: { en: "Data annotation", ar: "توسيم البيانات" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U2-L06 — Annotation projects", ar: "G03-U2-L06 — مشروعات التوسيم" },
      title: { en: "Define, annotate, review, deliver", ar: "حدد، وسّم، راجع، سلّم" },
      subtitle: {
        en: "A pilot of a hundred images settles the ambiguous cases before you pay for twelve hundred.",
        ar: "مشروع تجريبي على مية صورة بيحسم الحالات الملتبسة قبل ما تدفع تمن ألف وميتين.",
      },
      scenes: [
        {
          id: "flow",
          diagram: "annotation-project",
          title: { en: "Four steps, one gate", ar: "أربع خطوات وبوابة واحدة" },
          caption: {
            en: "1,200 images, a 10% review sample of 120, and a delivery that waits for the review.",
            ar: "1,200 صورة، وعينة مراجعة 10% يعني 120 صورة، وتسليم مستني المراجعة.",
          },
          body: [
            { en: "Write the classes, the output format and the acceptance rule first; without them the review has nothing to measure against.", ar: "اكتب الفئات وصيغة المخرجات وقاعدة القبول الأول؛ من غيرهم المراجعة ملهاش حاجة تقيس عليها." },
            { en: "Review a sample that looks like the whole set, not the easiest hundred images, and log every error with the fix.", ar: "راجع عينة شبه المجموعة كلها، مش أسهل مية صورة، وسجّل كل خطأ مع إصلاحه." },
          ],
          keyline: { en: "The pilot is where you discover the rule you forgot to write.", ar: "المشروع التجريبي هو المكان اللي تكتشف فيه القاعدة اللي نسيت تكتبها." },
          source: "Google People + AI Guidebook — Data Collection and Evaluation, <span dir=\"ltr\">pair.withgoogle.com/chapter/data-collection/</span>",
        },
        {
          id: "sample",
          diagram: "sampling-bias",
          title: { en: "The sample has to look like the set", ar: "العينة لازم تشبه المجموعة" },
          caption: {
            en: "The sample scored 4.5 out of 5 and the whole set 3.8, because what is not online is outside the frame to begin with.",
            ar: "العينة جابت 4.5 من 5 والكل 3.8، لأن اللي مش أونلاين مش جوّه الإطار أصلًا.",
          },
          body: [
            { en: "Split the sample across the conditions in the data, then weight the error rate by how much of each condition exists.", ar: "وزّع العينة على الظروف اللي في البيانات، وبعدها وزن نسبة الخطأ بحسب حجم كل ظرف." },
            { en: "Keep an evaluation set out of training from the start, so the final number is a test and not a memory.", ar: "سيب مجموعة تقييم بره التدريب من أول يوم، كده الرقم الأخير اختبار مش ذاكرة." },
          ],
          keyline: { en: "A sample you chose to look good is not a sample.", ar: "عينة اخترتها عشان تبان حلوة مش عينة." },
          source: "Google People + AI Guidebook — Data Collection and Evaluation, <span dir=\"ltr\">pair.withgoogle.com/chapter/data-collection/</span>",
        },
      ],
    },

    /* ================= 3:2:0 AI system metrics ================= */
    {
      id: "ai-metrics",
      key: "3:2:0",
      mark: "p95",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L01 — AI system metrics", ar: "G03-U3-L01 — مؤشرات أنظمة الذكاء الاصطناعي" },
      title: { en: "Accuracy is not health", ar: "الدقة مش صحة النظام" },
      subtitle: {
        en: "Latency, error rate and resources describe the system. Model accuracy describes one part of one answer.",
        ar: "زمن الاستجابة ونسبة الأخطاء والموارد بيوصفوا النظام. دقة الموديل بتوصف جزء من إجابة واحدة.",
      },
      scenes: [
        {
          id: "signals",
          diagram: "ai-metrics",
          title: { en: "Three numbers to watch", ar: "تلات أرقام تراقبهم" },
          caption: {
            en: "p95 latency 320 ms, error rate 1.8% and CPU 62%: each one answers a different question about the same request.",
            ar: "زمن الاستجابة p95 عند 320 ms، ونسبة الأخطاء 1.8%، والمعالج 62%: كل رقم بيجاوب سؤال مختلف عن نفس الطلب.",
          },
          body: [
            { en: "p95 means 95% of requests were faster than that number, so it describes the slow tail better than an average does.", ar: "p95 معناه إن 95% من الطلبات كانت أسرع من الرقم ده، فهو بيوصف الذيل البطيء أحسن من المتوسط." },
            { en: "Compare each metric to a baseline you measured when the system was healthy, not to a number you liked.", ar: "قارن كل مؤشر بخط أساس قسته والنظام كويس، مش برقم عجبك." },
          ],
          keyline: { en: "A threshold without a baseline is a guess with a colour.", ar: "حد من غير خط أساس تخمين ملون." },
          source: "Google SRE Book — Monitoring Distributed Systems, <span dir=\"ltr\">sre.google/sre-book/monitoring-distributed-systems/</span>",
        },
        {
          id: "monitoring",
          diagram: "ai-monitoring",
          title: { en: "Watch the system around the model", ar: "راقب النظام حوالين الموديل" },
          caption: {
            en: "The numbers above show the symptom, and the line below separates symptom from cause: memory is leaking.",
            ar: "الأرقام فوق بتوريك العَرَض، والسطر اللي تحت بيفرّق بين العَرَض والسبب: الذاكرة بتتسرب.",
          },
          body: [
            { en: "Alert on what a user feels, like a slow page or a failed request, and keep the model's own score as a second signal.", ar: "اعمل إنذار على اللي المستخدم بيحسه، زي صفحة بطيئة أو طلب فاشل، وسيب تقييم الموديل إشارة تانية." },
            { en: "An alert says a threshold was crossed. It does not say why, and treating it as a diagnosis is how the wrong thing gets fixed.", ar: "الإنذار بيقول إن حد اتعدّى. مش بيقول ليه، والتعامل معاه كتشخيص هو الطريق لإنك تصلّح الحاجة الغلط." },
          ],
          keyline: { en: "Monitor the promise the user was given, not only the model.", ar: "راقب الوعد اللي المستخدم اتدّى، مش الموديل بس." },
          source: "Google SRE Book — Monitoring Distributed Systems, <span dir=\"ltr\">sre.google/sre-book/monitoring-distributed-systems/</span>",
        },
      ],
    },

    /* ================= 3:2:1 Monitoring tools ================= */
    {
      id: "ai-monitor-tools",
      key: "3:2:1",
      mark: "OTel",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L02 — Performance monitoring tools", ar: "G03-U3-L02 — أدوات مراقبة الأداء" },
      title: { en: "Metrics detect, logs explain, traces locate", ar: "المقياس يكشف، السجل يفسر، التتبع يحدد المسار" },
      subtitle: {
        en: "Three signals answer three different questions, and one of them alone always leaves you guessing.",
        ar: "تلات إشارات بتجاوب تلات أسئلة مختلفة، وواحدة لوحدها دايمًا بتسيبك تخمّن.",
      },
      scenes: [
        {
          id: "signals",
          diagram: "ai-monitoring-tools",
          title: { en: "Three signals, one request", ar: "تلات إشارات وطلب واحد" },
          caption: {
            en: "A metric says the response is slow, a log says the database timed out, and a trace says which step in checkout took the 820 ms.",
            ar: "المقياس بيقول الرد بطيء، والسجل بيقول قاعدة البيانات عملت timeout، والتتبع بيقول أنهي خطوة في checkout أخدت الـ 820 ms.",
          },
          body: [
            { en: "A trace is the path of a request through the application, and a metric is a measurement captured at runtime.", ar: "التتبع مسار طلب واحد جوّه التطبيق، والمقياس قياس بيتاخد وقت التشغيل." },
            { en: "Read them in order: metric to notice, trace to locate the step, log to see what that step said.", ar: "اقراهم بالترتيب: المقياس تلاحظ بيه، والتتبع تحدد بيه الخطوة، والسجل تشوف الخطوة قالت إيه." },
          ],
          keyline: { en: "An alert is evidence of a symptom, not of a cause.", ar: "الإنذار دليل على عَرَض، مش على سبب." },
          source: "OpenTelemetry — Signals, <span dir=\"ltr\">opentelemetry.io/docs/concepts/signals/</span>",
        },
        {
          id: "database",
          diagram: "db-health",
          title: { en: "The database is usually the slow part", ar: "قاعدة البيانات عادة هي الجزء البطيء" },
          caption: {
            en: "Latency crossed the 300 ms threshold at one point, and that number shows up before the page slows for people.",
            ar: "زمن الاستجابة عدّى العتبة 300 ms عند نقطة واحدة، والرقم ده بيظهر قبل ما الصفحة تبطأ للناس.",
          },
          body: [
            { en: "A query that scans a table gets slower as the table grows, so a latency that creeps up weekly is a data-size signal.", ar: "الاستعلام اللي بيمسح الجدول كله بيبطأ كل ما الجدول يكبر، فزمن استجابة بيزيد أسبوعيًا إشارة على حجم البيانات." },
            { en: "Read the query plan before adding an index: the plan shows which step is expensive and the index may not touch it.", ar: "اقرا خطة الاستعلام قبل ما تضيف فهرس: الخطة بتوضح أنهي خطوة غالية، والفهرس ممكن ميكونش لامسها." },
          ],
          keyline: { en: "Measure first, index second.", ar: "قيس الأول، وبعدها اعمل فهرس." },
          source: "PostgreSQL — Using EXPLAIN, <span dir=\"ltr\">postgresql.org/docs/current/using-explain.html</span>",
        },
      ],
    },

    /* ================= 3:2:2 User activity and database health ================= */
    {
      id: "ai-activity",
      key: "3:2:2",
      mark: "24h",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L03 — User activity and database health", ar: "G03-U3-L03 — نشاط المستخدم وصحة قاعدة البيانات" },
      title: { en: "Usage has a shape", ar: "الاستخدام له شكل" },
      subtitle: {
        en: "Requests per hour show a peak at 21:00. The latency rises with it, and the two facts together are a question, not an answer.",
        ar: "الطلبات في الساعة بتوضح ذروة عند 21:00. وزمن الاستجابة بيزيد معاها، والاتنين مع بعض سؤال مش إجابة.",
      },
      scenes: [
        {
          id: "peak",
          diagram: "user-activity",
          title: { en: "Find the peak, then look beside it", ar: "لاقي الذروة وبعدها بص جنبها" },
          caption: {
            en: "2,400 requests at 21:00 against 120 at midnight, and latency at 480 ms in the peak against 260 ms when it is quiet.",
            ar: "2,400 طلب الساعة 21:00 مقابل 120 عند نص الليل، وزمن الاستجابة 480 ms في الذروة مقابل 260 ms في الهدوء.",
          },
          body: [
            { en: "Rising together is a correlation: it tells you where to look, not what caused what.", ar: "الارتفاع المتزامن ارتباط: بيقولك تبص فين، مش إيه اللي سبب إيه." },
            { en: "Look for the mechanism next: connections, queue length or CPU at the same hour. A mechanism is what turns a correlation into a cause.", ar: "دوّر على الميكانيزم بعدها: الاتصالات أو طول الطابور أو المعالج في نفس الساعة. الميكانيزم هو اللي بيحوّل الارتباط لسبب." },
          ],
          keyline: { en: "Two lines rising together are a lead, not a verdict.", ar: "خطين بيطلعوا مع بعض خيط، مش حكم." },
          source: "PostgreSQL — Monitoring Database Activity, <span dir=\"ltr\">postgresql.org/docs/current/monitoring.html</span>",
        },
        {
          id: "query",
          sim: "sql",
          title: { en: "Count per hour, then join the timing", ar: "عدّ في الساعة، وبعدها وصّل بالتوقيت" },
          caption: {
            en: "Group the requests by hour first, then compare that table with the latency table for the same hours.",
            ar: "جمّع الطلبات بالساعة الأول، وبعدها قارن الجدول ده بجدول زمن الاستجابة لنفس الساعات.",
          },
          body: [
            { en: "The clauses run on the sample tables in the browser, so the counts you see are the counts those rows produce.", ar: "الجمل بتتنفذ على جداول العينة جوه المتصفح، فالعدّ اللي بتشوفه هو اللي الصفوف دي بتنتجه فعلًا." },
            { en: "Never log the content of a request or a password: log an id and a duration, and keep the private data out of the table.", ar: "متسجّلش محتوى الطلب ولا كلمة السر: سجّل معرّف ومدة، وسيب البيانات الخاصة بره الجدول." },
          ],
          keyline: { en: "Aggregate to see the shape, keep ids to investigate the case.", ar: "جمّع عشان تشوف الشكل، واحتفظ بالمعرّفات عشان تحقق في الحالة." },
          source: "PostgreSQL — Monitoring Database Activity, <span dir=\"ltr\">postgresql.org/docs/current/monitoring.html</span>",
        },
      ],
    },

    /* ================= 3:2:3 Backup, restore, optimisation ================= */
    {
      id: "ai-backup",
      key: "3:2:3",
      mark: "BK",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L04 — Backup, restore and optimisation", ar: "G03-U3-L04 — النسخ الاحتياطي والاستعادة والتحسين" },
      title: { en: "A backup is a promise you test", ar: "النسخة الاحتياطية وعد بتختبره" },
      subtitle: {
        en: "48,120 rows in the backup and 48,120 after the restore is the only proof that the backup works.",
        ar: "48,120 صف في النسخة و48,120 بعد الاستعادة هو الدليل الوحيد إن النسخة شغالة.",
      },
      scenes: [
        {
          id: "restore",
          diagram: "backup-restore",
          title: { en: "Backup, restore, verify", ar: "نسخة واستعادة وتحقق" },
          caption: {
            en: "The restore took 18 minutes in a separate environment, and the row count came back identical.",
            ar: "الاستعادة أخدت 18 دقيقة في بيئة منفصلة، وعدد الصفوف رجع مطابق.",
          },
          body: [
            { en: "A backup you never restored is a file with an unknown content, and the day you need it is the worst day to find out.", ar: "النسخة اللي عمرك ما استعدتها ملف محتواه مجهول، واليوم اللي هتحتاجها هو أسوأ يوم تكتشف فيه." },
            { en: "Restore somewhere separate, count what came back, and write the time it took: that number is your real recovery window.", ar: "استعد في مكان منفصل، وعُدّ اللي رجع، واكتب الوقت اللي أخده: الرقم ده هو نافذة الاستعادة الحقيقية." },
          ],
          keyline: { en: "Creating a backup does not prove it can be restored.", ar: "عمل النسخة مش دليل إنها تترجع." },
          source: "PostgreSQL — Backup and Restore, <span dir=\"ltr\">postgresql.org/docs/current/backup.html</span>",
        },
        {
          id: "tuning",
          diagram: "backup-recovery",
          title: { en: "Optimise only what you measured", ar: "حسّن اللي قسته بس" },
          caption: {
            en: "Measure the query, change one thing, measure again: the second number is the only evidence the change helped.",
            ar: "قيس الاستعلام، غيّر حاجة واحدة، وقيس تاني: الرقم التاني هو الدليل الوحيد إن التغيير نفع.",
          },
          body: [
            { en: "Change one thing per run. Two changes and a faster query still leave you not knowing which one did it.", ar: "غيّر حاجة واحدة في كل تجربة. تغييرين واستعلام أسرع بيسيبوك مش عارف مين فيهم اللي عمل الفرق." },
            { en: "Keep the restore test on a schedule, because a backup that stopped running three weeks ago looks exactly like one that worked.", ar: "خلّي اختبار الاستعادة على جدول، لأن نسخة وقفت من تلات أسابيع بتبان زي نسخة شغالة بالظبط." },
          ],
          keyline: { en: "Before and after, measured the same way.", ar: "قبل وبعد، بنفس طريقة القياس." },
          source: "PostgreSQL — Backup and Restore, <span dir=\"ltr\">postgresql.org/docs/current/backup.html</span>",
        },
      ],
    },

    /* ================= 3:2:4 System updates and testing ================= */
    {
      id: "ai-updates",
      key: "3:2:4",
      mark: "v2.4",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L05 — System updates and testing", ar: "G03-U3-L05 — تحديث الأنظمة والاختبار" },
      title: { en: "Ship small, keep a way back", ar: "انشر شوية شوية، وسيب طريق رجوع" },
      subtitle: {
        en: "Staging, regression tests, a canary of 10%, and a rollback to v2.3 that you have actually run once.",
        ar: "بيئة تجريبية، واختبارات انحدار، ونشر تدريجي 10%، وخطة رجوع لـ v2.3 جربتها مرة فعلًا.",
      },
      scenes: [
        {
          id: "release",
          diagram: "update-testing",
          title: { en: "Four steps before users see it", ar: "أربع خطوات قبل ما المستخدم يشوفه" },
          caption: {
            en: "42 of 42 regression tests pass in staging, then 10% of traffic meets v2.4 while v2.3 is still one command away.",
            ar: "42 من 42 اختبار انحدار ناجح في البيئة التجريبية، وبعدها 10% من الترافيك بيشوف v2.4 وv2.3 لسه على بعد أمر واحد.",
          },
          body: [
            { en: "A regression test is a test that already passed: it is there to catch the old behaviour breaking, not the new feature working.", ar: "اختبار الانحدار اختبار كان ناجح قبل كده: موجود عشان يمسك الوظيفة القديمة لما تتعطل، مش عشان الميزة الجديدة تشتغل." },
            { en: "A canary is a small share of real traffic. If the metrics stay flat on 10%, the change gets the rest.", ar: "النشر التدريجي حصة صغيرة من الترافيك الحقيقي. لو المؤشرات فضلت ثابتة على 10%، التغيير بياخد الباقي." },
          ],
          keyline: { en: "A rollback you have never run is a plan, not a way back.", ar: "خطة رجوع عمرك ما جربتها خطة، مش طريق رجوع." },
          source: "Google SRE Workbook — Canarying Releases, <span dir=\"ltr\">sre.google/workbook/canarying-releases/</span>",
        },
        {
          id: "staging",
          diagram: "data-pipelines",
          title: { en: "The same pipeline, twice", ar: "نفس خط البيانات مرتين" },
          caption: {
            en: "The update runs on a copy of the data first, and the row counts in and out tell you whether it lost anything.",
            ar: "التحديث بيشتغل على نسخة من البيانات الأول، وعدد الصفوف داخل وخارج بيقولك ضيّع حاجة ولا لأ.",
          },
          body: [
            { en: "Test against data that looks like production. A staging database with ten rows passes tests that fail on a million.", ar: "اختبر على بيانات شبه الإنتاج. قاعدة تجريبية فيها عشرة صفوف بتنجح في اختبارات بتفشل على مليون." },
            { en: "Check the database side of a rollback too: a schema change that the old version cannot read turns the rollback into a second outage.", ar: "اختبر ناحية قاعدة البيانات في الرجوع كمان: تغيير في الشكل الإصدار القديم مش قادر يقراه بيحوّل الرجوع لعطل تاني." },
          ],
          keyline: { en: "Staging with fake data tests the code, not the change.", ar: "البيئة التجريبية ببيانات وهمية بتختبر الكود، مش التغيير." },
          source: "Martin Fowler — Parallel Change, <span dir=\"ltr\">martinfowler.com/bliki/ParallelChange.html</span>",
        },
      ],
    },

    /* ================= 3:2:5 User feedback ================= */
    {
      id: "ai-feedback",
      key: "3:2:5",
      mark: "FB",
      domain: { en: "AI operations", ar: "تشغيل أنظمة الذكاء الاصطناعي" },
      grade: { en: "Grade 3 · Data track", ar: "الصف التالت · مسار البيانات" },
      curriculum: { en: "G03-U3-L06 — User feedback", ar: "G03-U3-L06 — ملاحظات المستخدمين" },
      title: { en: "Frequency is not priority", ar: "التكرار مش أولوية" },
      subtitle: {
        en: "240 notes split into 96 crashes, 84 design notes and 60 slow pages. The crash goes first because of its impact, not its count.",
        ar: "240 ملاحظة: 96 تعطل، و84 عن التصميم، و60 عن بطء. التعطل بياخد الأول لأن أثره، مش لأن عدده.",
      },
      scenes: [
        {
          id: "sort",
          diagram: "feedback-loop",
          title: { en: "Collect, classify, rank", ar: "اجمع وصنّف ورتّب" },
          caption: {
            en: "96 crashes, 84 design notes, 60 slow pages: the ranking is impact times frequency, and the crash wins on impact.",
            ar: "96 تعطل، و84 ملاحظة تصميم، و60 بطء: الترتيب أثر في تكرار، والتعطل بيكسب بالأثر.",
          },
          body: [
            { en: "Classify by severity, impact, frequency and risk. A crash that blocks the task outranks a colour that annoys a thousand people.", ar: "صنّف بالخطورة والأثر والتكرار والمخاطرة. تعطل بيوقف المهمة أهم من لون مضيّق ألف واحد." },
            { en: "Collect without collecting secrets: an id and what happened is enough, the message content usually is not.", ar: "اجمع من غير ما تجمع أسرار: معرّف واللي حصل يكفي، ومحتوى الرسالة غالبًا مش لازم." },
          ],
          keyline: { en: "Frequency alone does not set priority.", ar: "التكرار لوحده مش بيحدد الأولوية." },
          source: "Nielsen Norman Group — Severity Ratings for Usability Problems, <span dir=\"ltr\">nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/</span>",
        },
        {
          id: "verify",
          sim: "stats-mean",
          title: { en: "Then check that the fix worked", ar: "وبعدها اتأكد إن الإصلاح نفع" },
          caption: {
            en: "Average the rating before and after the change over the same sample, so the comparison is between two readings.",
            ar: "خد متوسط التقييم قبل التغيير وبعده على نفس العينة، كده المقارنة بين قراءتين.",
          },
          body: [
            { en: "A fix that moves the average by less than the spread of the ratings has not shown anything yet.", ar: "إصلاح حرّك المتوسط أقل من انتشار التقييمات لسه مبيّنش حاجة." },
            { en: "Ask the people who reported it. A number that improved while the complaint repeats is a measurement of the wrong thing.", ar: "اسأل اللي بلّغوا. رقم اتحسن والشكوى لسه بتتكرر بيقيس الحاجة الغلط." },
          ],
          keyline: { en: "Close the loop with the person who reported it.", ar: "اقفل الدايرة مع اللي بلّغ." },
          source: "Nielsen Norman Group — Severity Ratings for Usability Problems, <span dir=\"ltr\">nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/</span>",
        },
      ],
    }
  );
})();
