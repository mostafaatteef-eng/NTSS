/* EBDA Visual Lessons — the five reference lessons.
 *
 * Content rules applied here:
 *   - one idea per scene; the visual carries the idea, the text supports it
 *   - every number on screen is computed, never typed in twice
 *   - every scene names its source
 *   - the English text is written for the student, not translated word for word
 */
window.VL_LESSONS = {
  defaultLang: "en",
  lessons: [
    /* ================= 1. PROGRAMMING ================= */
    {
      id: "programming",
      mark: "{ }",

      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "Unit 1 — Foundations of programming and computer systems", ar: "الوحدة 1 — أساسيات البرمجة وأنظمة الحاسب" },
      title: { en: "Variables, conditions and loops", ar: "المتغيرات والشروط والحلقات" },
      subtitle: {
        en: "Watch one line at a time: what the name points at, which branch runs, and what the loop accumulates.",
        ar: "خطوة بخطوة: الاسم بيشاور على إيه، وأنهي مسار بيتنفّذ، والحلقة بتجمّع إيه.",
      },
      scenes: [
        {
          id: "memory",
          sim: "memory",
          title: { en: "A name is not a box", ar: "الاسم مش صندوق" },
          caption: {
            en: "x = 5 creates an object 5 and binds the name x to it.",
            ar: "x = 5 بينشئ كائن قيمته 5 ويربط الاسم x بيه.",
          },
          body: [
            { en: "In Python a variable is a name bound to an object. The name holds no value of its own.", ar: "في بايثون المتغير اسم مربوط بكائن. الاسم نفسه مش شايل قيمة." },
            { en: "y = x binds a second name to the same object. Nothing is copied.", ar: "y = x بيربط اسم تاني بنفس الكائن. مفيش أي نسخة بتتعمل." },
            { en: "x = x + 1 builds a new object 6 and moves the name x onto it. y still points at 5, so the output is 5.", ar: "x = x + 1 بينشئ كائن جديد 6 وينقل الاسم x عليه. y لسه على 5، عشان كده المخرجات 5." },
          ],
          keyline: {
            en: "The box picture is a teaching simplification. Names point at objects; assignment rebinds the name.",
            ar: "صورة الصندوق تبسيط تعليمي. الأسماء بتشاور على كائنات، والإسناد بينقل الاسم.",
          },
          source: "Python 3 Reference — Data model, <span dir=\"ltr\">docs.python.org/3/reference/datamodel.html</span>",
        },
        {
          id: "condition",
          sim: "flow",
          title: { en: "A condition picks exactly one path", ar: "الشرط بيختار مسار واحد بس" },
          caption: {
            en: "Move the value and watch which branch the program actually takes.",
            ar: "حرّك القيمة وشوف البرنامج بينفّذ أنهي مسار فعلًا.",
          },
          body: [
            { en: "The condition ⁦score >= 50⁩ is either true or false. There is no third option and no partial run of both branches.", ar: "الشرط ⁦score >= 50⁩ إما صح أو غلط. مفيش احتمال تالت ومفيش تنفيذ نصفي للفرعين." },
            { en: "Change the value: at 49 the fail branch runs, at 50 the pass branch runs. The boundary belongs to the true side.", ar: "غيّر القيمة: عند 49 بيتنفّذ مسار fail، وعند 50 بيتنفّذ مسار pass. الحد نفسه داخل في جانب الصح." },
          ],
          keyline: { en: "A boundary value is the most useful test case for any condition.", ar: "قيمة الحد هي أهم حالة اختبار لأي شرط." },
          source: "Python 3 Tutorial — More control flow tools, <span dir=\"ltr\">docs.python.org/3/tutorial/controlflow.html</span>",
        },
        {
          id: "loop",
          sim: "loops",
          title: { en: "A loop repeats, then exits", ar: "الحلقة بتكرّر وبعدين بتقفل" },
          caption: {
            en: "Four iterations of ⁦for i in range(1, 5)⁩, one at a time.",
            ar: "أربع دورات لـ ⁦for i in range(1, 5)⁩، واحدة واحدة.",
          },
          body: [
            { en: "⁦range(1, 5)⁩ produces 1, 2, 3, 4. The stop value 5 is never produced, so the loop runs four times.", ar: "⁦range(1, 5)⁩ بينتج 1، 2، 3، 4. قيمة التوقف 5 مش بتظهر، فالحلقة بتلف أربع مرات." },
            { en: "total starts at 0 and each iteration adds the current i: 1, then 3, then 6, then 10.", ar: "total بيبدأ من 0 وكل دورة بتضيف i الحالية: 1 ثم 3 ثم 6 ثم 10." },
            { en: "The loop stops when the range has no next item — not because a counter reached a magic number.", ar: "الحلقة بتقف لما الـ range يخلص عناصره، مش لما عدّاد يوصل لرقم سحري." },
          ],
          keyline: { en: "Trace the counter and the accumulator together; either one alone hides the bug.", ar: "تابع العدّاد والمُجمِّع مع بعض؛ واحد لوحده بيخفي الخطأ." },
          source: "Python 3 Tutorial — More control flow tools, <span dir=\"ltr\">docs.python.org/3/tutorial/controlflow.html</span>",
        },
        {
          id: "functions",
          diagram: "functions",
          title: { en: "A function is a machine you can test", ar: "الدالة آلة تقدر تختبرها" },
          caption: {
            en: "Inputs go in, one value comes out, and the same inputs always give the same output.",
            ar: "المدخلات بتدخل، قيمة واحدة بتخرج، ونفس المدخلات بتدي نفس المخرجات دايمًا.",
          },
          body: [
            { en: "⁦add(3, 4)⁩ returns 7 every time. That repeatability is what makes a function testable.", ar: "⁦add(3, 4)⁩ بترجع 7 في كل مرة. التكرار ده هو اللي بيخلي الدالة قابلة للاختبار." },
            { en: "A function that prints instead of returning is harder to test: the result is not a value you can check.", ar: "الدالة اللي بتطبع بدل ما ترجع أصعب في الاختبار: الناتج مش قيمة تقدر تتحقق منها." },
          ],
          keyline: { en: "Return a value, then test the value. Printing is for people, returning is for the program.", ar: "رجّع قيمة واختبر القيمة. الطباعة للناس، والإرجاع للبرنامج." },
          source: "Python 3 Tutorial — Defining functions, <span dir=\"ltr\">docs.python.org/3/tutorial/controlflow.html</span>",
        },
      ],
    },

    /* ================= 2. STATISTICS ================= */
    {
      id: "statistics",
      mark: "∑",

      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data analysis", ar: "الصف الثالث · تحليل البيانات" },
      curriculum: { en: "Descriptive statistics and hypothesis testing", ar: "الإحصاء الوصفي واختبار الفروض" },
      title: { en: "Shape, centre, and a decision", ar: "الشكل والمركز والقرار" },
      subtitle: {
        en: "See the distribution before you quote a number, then run a real z-test and read the p-value correctly.",
        ar: "شوف التوزيع قبل ما تقتبس رقم، وبعدين نفّذ اختبار z حقيقي واقرأ قيمة p صح.",
      },
      scenes: [
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "The shape decides the statistic", ar: "الشكل هو اللي بيحدد الإحصاء" },
          caption: {
            en: "Mean and standard deviation describe centre and spread — but only if the shape allows it.",
            ar: "المتوسط والانحراف المعياري بيوصفوا المركز والانتشار، لكن لو الشكل يسمح.",
          },
          body: [
            { en: "A symmetric, bell-shaped curve is summarised well by mean and standard deviation.", ar: "المنحنى المتماثل على شكل الجرس المتوسط والانحراف المعياري بيوصفوه كويس." },
            { en: "A skewed distribution has a long tail on one side, and the mean is dragged toward that tail while the median stays put.", ar: "التوزيع الملتوي ليه ذيل طويل ناحية واحدة، والمتوسط بيتسحب ناحية الذيل بينما الوسيط بيثبت." },
            { en: "Never draw a bar chart to explain a relationship that needs a curve, and never quote a mean for a shape that hides it.", ar: "متحوّلش علاقة محتاجة منحنى لمخطط أعمدة، ومتقتبسش متوسط لشكل بيخفيه." },
          ],
          keyline: { en: "Look at the distribution first. The summary number is a claim about the shape.", ar: "بص على التوزيع الأول. الرقم المختصر ادعاء عن الشكل." },
          source: "NIST/SEMATECH e-Handbook — Confidence limits for the mean, <span dir=\"ltr\">itl.nist.gov/div898/handbook/eda/section3/eda352.htm</span>",
        },
        {
          id: "mean",
          sim: "stats-mean",
          title: { en: "The mean is a balance point", ar: "المتوسط نقطة اتزان" },
          caption: {
            en: "Push one value up and watch the mean move while the median resists.",
            ar: "ارفع قيمة واحدة وشوف المتوسط بيتحرك بينما الوسيط بيقاوم.",
          },
          body: [
            { en: "With 2, 3, 3, 5, 7 the mean is 4 and the median is 3. The mean is the point where the distances balance.", ar: "مع 2، 3، 3، 5، 7 المتوسط 4 والوسيط 3. المتوسط هو النقطة اللي المسافات حوالينها بتتوازن." },
            { en: "Raise the largest value: the mean climbs steadily, the median barely moves. One outlier is enough to move a mean.", ar: "ارفع أكبر قيمة: المتوسط بيطلع بانتظام، والوسيط تقريبًا مش بيتحرك. قيمة شاذة واحدة كفاية تحرّك المتوسط." },
            { en: "The standard deviation here uses n − 1 (sample formula), which is why it is stated on the panel.", ar: "الانحراف المعياري هنا بيستخدم n − 1 (صيغة العينة)، عشان كده مكتوب في اللوحة." },
          ],
          keyline: { en: "Report the median when the shape is skewed, and always say which formula you used.", ar: "استخدم الوسيط لو الشكل ملتوي، وقول دايمًا استخدمت أنهي صيغة." },
          source: "NIST/SEMATECH e-Handbook — Measures of scale, <span dir=\"ltr\">itl.nist.gov/div898/handbook/eda/section3/eda35.htm</span>",
        },
        {
          id: "test",
          sim: "stats-test",
          title: { en: "Run the test, then read the p-value", ar: "نفّذ الاختبار وبعدين اقرأ قيمة p" },
          caption: {
            en: "One-sample z-test: H₀ says μ = 100, σ = 15, n = 25, α = 0.05.",
            ar: "اختبار z لعينة واحدة: H₀ بتقول μ = 100، وσ = 15، وn = 25، وα = 0.05.",
          },
          body: [
            { en: "The standard error is σ/√n = 15/5 = 3. The test statistic is z = (x̄ − 100) / 3.", ar: "الخطأ المعياري = σ/√n = 15/5 = 3. وإحصائية الاختبار z = (x̄ − 100) / 3." },
            { en: "The red tails are the rejection regions: beyond ±1.96 you reject H₀ at α = 0.05. The gold area is the evidence as extreme as what you observed.", ar: "الذيول الحمرا هي مناطق الرفض: أبعد من ±1.96 بترفض H₀ عند α = 0.05. والمنطقة الذهبية هي الدليل بنفس تطرف اللي شفته." },
            { en: "A p-value is not the probability that H₀ is true. It is the probability of data this extreme if H₀ were true.", ar: "قيمة p مش احتمال إن H₀ صح. هي احتمال إن تشوف بيانات بتطرف ده لو H₀ كانت صح." },
          ],
          keyline: { en: "Failing to reject H₀ is not proof that H₀ is true. It means the data did not clear the bar you set.", ar: "عدم رفض H₀ مش دليل إنها صح. معناه إن البيانات ماعدّتش الحد اللي انت حددته." },
          source: "Z-test (definition, two-tailed critical value 1.96 at α = 0.05), <span dir=\"ltr\">en.wikipedia.org/wiki/Z-test</span>",
        },
        {
          id: "decision",
          custom: "stats-decision",
          title: { en: "The same rule, written as a decision", ar: "نفس القاعدة مكتوبة كقرار" },
          caption: {
            en: "Three sample means, three honest conclusions at α = 0.05.",
            ar: "ثلاثة متوسطات عينة، وثلاث نتائج أمينة عند α = 0.05.",
          },
          body: [
            { en: "Every row below is computed with the same formula the visual uses: z = (x̄ − 100)/3, two-tailed p.", ar: "كل صف تحت محسوب بنفس الصيغة اللي الرسم بيستخدمها: z = (x̄ − 100)/3، وp من الطرفين." },
            { en: "The decision changes with the data, not with how much we want the result.", ar: "القرار بيتغير مع البيانات، مش مع قد إيه إحنا عايزين النتيجة." },
          ],
          keyline: { en: "State α before you look at the data. Choosing it afterwards turns a test into a story.", ar: "حدد α قبل ما تشوف البيانات. اختيارها بعد كده بيحوّل الاختبار لحكاية." },
          source: "Z-test, <span dir=\"ltr\">en.wikipedia.org/wiki/Z-test</span>",
        },
      ],
    },

    /* ================= 3. DATABASES ================= */
    {
      id: "databases",
      mark: "▤",

      domain: { en: "Databases", ar: "قواعد البيانات" },
      grade: { en: "Grade 2 · AI track", ar: "الصف الثاني · مسار الذكاء الاصطناعي" },
      curriculum: { en: "Relational model, keys and SQL", ar: "النموذج العلائقي والمفاتيح وSQL" },
      title: { en: "From a diagram to a real query", ar: "من الرسم لاستعلام حقيقي" },
      subtitle: {
        en: "Keys make relationships real. Then run each SQL clause and see the rows change.",
        ar: "المفاتيح هي اللي بتخلّي العلاقة حقيقية. وبعدها نفّذ كل بند في SQL وشوف الصفوف بتتغير.",
      },
      scenes: [
        {
          id: "relations",
          diagram: "database-relationships",
          title: { en: "A relationship is a key, not an arrow", ar: "العلاقة مفتاح مش سهم" },
          caption: {
            en: "STUDENTS.class_id points at CLASSES.class_id. That is what makes the link real.",
            ar: "STUDENTS.class_id بيشاور على CLASSES.class_id. ده اللي بيخلّي الرابط حقيقي.",
          },
          body: [
            { en: "A primary key uniquely identifies a row. A foreign key stores another table's primary key value.", ar: "المفتاح الأساسي بيميّز الصف بشكل فريد. والمفتاح الخارجي بيخزّن قيمة مفتاح أساسي من جدول تاني." },
            { en: "Drawing a line between two boxes is documentation. The foreign key is the constraint that the database enforces.", ar: "رسم خط بين صندوقين توثيق. المفتاح الخارجي هو القيد اللي قاعدة البيانات بتفرضه." },
          ],
          keyline: { en: "If the key is missing, the diagram is a wish.", ar: "لو المفتاح ناقص، الرسم أمنية." },
          source: "PostgreSQL — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
        {
          id: "keys",
          sim: "er",
          title: { en: "Three kinds of key, one many-to-many", ar: "تلات أنواع مفاتيح، وعلاقة متعدد-لمتعدد" },
          caption: {
            en: "Highlight the primary keys, the foreign keys, then the cardinality.",
            ar: "برّز المفاتيح الأساسية، وبعدها الخارجية، وبعدها نوع العلاقة.",
          },
          body: [
            { en: "ENROLLMENTS has a composite primary key: (student_id, class_id, term). No single column is unique on its own.", ar: "ENROLLMENTS عندها مفتاح أساسي مركّب: (student_id, class_id, term). مفيش عمود لوحده فريد." },
            { en: "Both of its columns are also foreign keys, which is how a many-to-many relationship becomes two one-to-many relationships.", ar: "العمودين كمان مفاتيح خارجية، وبكده علاقة متعدد-لمتعدد بتتحول لعلاقتين واحد-لمتعدد." },
          ],
          keyline: { en: "A junction table is not decoration: it is the only place the relationship can be stored.", ar: "جدول الربط مش زينة: هو المكان الوحيد اللي العلاقة بتتخزن فيه." },
          source: "PostgreSQL — Constraints, <span dir=\"ltr\">postgresql.org/docs/current/ddl-constraints.html</span>",
        },
        {
          id: "sql",
          sim: "sql",
          title: { en: "Every clause changes the rows", ar: "كل بند بيغيّر الصفوف" },
          caption: {
            en: "Five steps on two small tables, with the result computed at each step.",
            ar: "خمس خطوات على جدولين صغيرين، والنتيجة محسوبة في كل خطوة.",
          },
          body: [
            { en: "WHERE keeps rows, JOIN adds columns from another table, GROUP BY collapses rows into one per group, ORDER BY sorts.", ar: "WHERE بيسيب صفوف، وJOIN بيضيف أعمدة من جدول تاني، وGROUP BY بيجمّع الصفوف لصف لكل مجموعة، وORDER BY بيرتب." },
            { en: "The visual walks the clauses in reading order. SQL's logical order is different: FROM/JOIN, then WHERE, then GROUP BY, then ORDER BY.", ar: "الرسم بيمشي على البنود بترتيب القراءة. الترتيب المنطقي في SQL مختلف: FROM/JOIN ثم WHERE ثم GROUP BY ثم ORDER BY." },
            { en: "The result table is produced by running the clauses, so the row count you see is the real count.", ar: "جدول النتيجة بيطلع من تنفيذ البنود فعلًا، فعدد الصفوف اللي بتشوفه هو العدد الحقيقي." },
          ],
          keyline: { en: "Read a query as a pipeline of row sets, not as one sentence.", ar: "اقرأ الاستعلام كسلسلة مجموعات صفوف، مش كجملة واحدة." },
          source: "PostgreSQL — SELECT, <span dir=\"ltr\">postgresql.org/docs/current/sql-select.html</span>",
        },
        {
          id: "normal",
          custom: "db-normal",
          title: { en: "Normalisation removes the duplicate fact", ar: "التطبيع بيشيل الحقيقة المكرّرة" },
          caption: {
            en: "One teacher name stored once per student row is a transitive dependency.",
            ar: "اسم المدرس مخزّن مع كل صف طالب هو اعتماد متعدٍّ.",
          },
          body: [
            { en: "1NF: every cell holds one atomic value. 2NF: no non-key column depends on only part of a composite key. 3NF: no non-key column depends on another non-key column.", ar: "الصيغة الأولى: كل خانة قيمة واحدة. الثانية: مفيش عمود غير مفتاح بيعتمد على جزء من مفتاح مركّب. الثالثة: مفيش عمود غير مفتاح بيعتمد على عمود غير مفتاح تاني." },
            { en: "Splitting a table is not proof of normalisation. The test is which dependency each column depends on.", ar: "تقسيم الجدول مش دليل على التطبيع. الاختبار هو كل عمود بيعتمد على إيه." },
          ],
          keyline: { en: "Normalisation is about dependencies. If you cannot name the dependency, you have not normalised.", ar: "التطبيع عن الاعتماديات. لو مش قادر تسمّي الاعتمادية، فأنت ما طبّعتش." },
          source: "Database normalisation, <span dir=\"ltr\">en.wikipedia.org/wiki/Database_normalization</span>",
        },
      ],
    },

    /* ================= 4. MATHEMATICS ================= */
    {
      id: "mathematics",
      mark: "⍋",

      domain: { en: "Mathematics", ar: "الرياضيات" },
      grade: { en: "Grade 3 · Mathematics", ar: "الصف الثالث · الرياضيات" },
      curriculum: { en: "Vectors, and gradient descent as a curve", ar: "المتجهات، والنزول التدرّجي كمنحنى" },
      title: { en: "Direction, and the cost of a step", ar: "الاتجاه، وتكلفة الخطوة" },
      subtitle: {
        en: "Two vectors, then a loss curve where the learning rate decides whether you arrive.",
        ar: "متجهين، وبعدها منحنى خسارة معدل التعلّم هو اللي بيحدد توصل ولا لأ.",
      },
      scenes: [
        {
          id: "vector",
          diagram: "vectors-matrices",
          title: { en: "A vector is a direction with a length", ar: "المتجه اتجاه وطوله" },
          caption: {
            en: "a = (2, 1) and b = (−1, 2) are perpendicular because a·b = 0.",
            ar: "a = (2, 1) و b = (−1, 2) متعامدان لأن a·b = 0.",
          },
          body: [
            { en: "The dot product measures how much two vectors point the same way: positive, zero (perpendicular) or negative.", ar: "الضرب النقطي بيقيس قد إيه المتجهين بيشاوروا في نفس الاتجاه: موجب، أو صفر (متعامدان)، أو سالب." },
            { en: "A matrix is a transformation of the plane. Its determinant says how much area it scales.", ar: "المصفوفة تحويل للمستوى. ومحددها بيقول المساحة اتكبّرت قد إيه." },
          ],
          keyline: { en: "Zero dot product is the algebra of 'perpendicular'.", ar: "الضرب النقطي بصفر هو جبر كلمة «متعامد»." },
          source: "Dot product and determinants, <span dir=\"ltr\">en.wikipedia.org/wiki/Dot_product</span>",
        },
        {
          id: "vectors",
          sim: "vectors",
          title: { en: "Add them, project them, measure the angle", ar: "اجمعهم، اسقطهم، وقيس الزاوية" },
          caption: {
            en: "Change the components and the sum, the dot product and the angle all move together.",
            ar: "غيّر المركبات والمجموع والضرب النقطي والزاوية بيتحركوا كلهم مع بعض.",
          },
          body: [
            { en: "a + b is the diagonal of the parallelogram built on a and b.", ar: "a + b هو قطر متوازي الأضلاع المبني على a و b." },
            { en: "The projection of a on b has length (a·b)/|b|. That is exactly what the dot product measures.", ar: "مسقط a على b طوله ⁦(a·b)/|b|⁩. وده بالظبط اللي الضرب النقطي بيقيسه." },
            { en: "The angle comes from ⁦cos θ = (a·b)/(|a||b|)⁩. When either vector is zero the angle is undefined, and the panel says so instead of printing 0°.", ar: "الزاوية من ⁦cos θ = (a·b)/(|a||b|)⁩. لو أي متجه صفر فالزاوية غير معرّفة، واللوحة بتقول كده بدل ما تطبع ⁦0°⁩." },
          ],
          keyline: { en: "Keep the formula next to the drawing; the drawing alone can hide a sign error.", ar: "خلي الصيغة جنب الرسم؛ الرسم لوحده بيخفي غلطة إشارة." },
          source: "Dot product, <span dir=\"ltr\">en.wikipedia.org/wiki/Dot_product</span>",
        },
        {
          id: "gradient",
          sim: "gradient",
          title: { en: "The learning rate decides the ending", ar: "معدل التعلّم بيحدد النهاية" },
          caption: {
            en: "⁦f(w) = (w − 3)²⁩, gradient 2(w − 3), update w ← w − lr · gradient.",
            ar: "⁦f(w) = (w − 3)²⁩، والميل 2(w − 3)، والتحديث w ← w − lr × الميل.",
          },
          body: [
            { en: "Each step moves against the slope. The size of the move is the learning rate times the slope.", ar: "كل خطوة بتتحرك عكس الميل. وحجم الحركة = معدل التعلّم × الميل." },
            { en: "Small rates arrive slowly. A rate of 1.0 bounces between two points forever. Above 1.0 the steps grow and the method diverges.", ar: "المعدلات الصغيرة بتوصل ببطء. المعدل 1.0 بيتنطط بين نقطتين للأبد. وفوق 1.0 الخطوات بتكبر والطريقة بتباعد." },
            { en: "For this quadratic the exact rule is ⁦0 < lr < 1⁩, because the update multiplies the error by (1 − 2·lr).", ar: "بالنسبة للمنحنى التربيعي ده القاعدة بالظبط ⁦0 < lr < 1⁩، لأن التحديث بيضرب الخطأ في ⁦(1 − 2×lr)⁩." },
          ],
          keyline: { en: "Overshoot is not a bug in the code; it is the arithmetic of a rate that is too large.", ar: "التجاوز مش عطل في الكود؛ هو حساب معدل كبير زيادة." },
          source: "Gradient descent, <span dir=\"ltr\">en.wikipedia.org/wiki/Gradient_descent</span>",
        },
        {
          id: "rates",
          custom: "math-rates",
          title: { en: "The same curve, five rates", ar: "نفس المنحنى، خمس معدلات" },
          caption: {
            en: "After 24 steps on ⁦f(w) = (w − 3)²⁩, starting from w = −2.",
            ar: "بعد 24 خطوة على ⁦f(w) = (w − 3)²⁩، بداية من w = −2.",
          },
          body: [
            { en: "These numbers are the real output of the same update rule the visual runs, not a hand-written table.", ar: "الأرقام دي مخرجات حقيقية لنفس قاعدة التحديث اللي الرسم بيشغّلها، مش جدول مكتوب بإيد." },
            { en: "A rate can look fine for a few steps and still end in divergence; judge after enough steps.", ar: "المعدل ممكن يبان كويس في خطوات قليلة وينتهي بالتباعد؛ احكم بعد خطوات كفاية." },
          ],
          keyline: { en: "Tune the rate against the numbers, not against the first two steps.", ar: "اضبط المعدل بالأرقام، مش بأول خطوتين." },
          source: "Gradient descent, <span dir=\"ltr\">en.wikipedia.org/wiki/Gradient_descent</span>",
        },
      ],
    },

    /* ================= 5. INDUSTRIAL AI ================= */
    {
      id: "industrial-ai",
      mark: "⚙",

      domain: { en: "AI in industry", ar: "الذكاء الاصطناعي في الصناعة" },
      grade: { en: "Grade 3 · AI track", ar: "الصف الثالث · مسار الذكاء الاصطناعي" },
      curriculum: { en: "Sensors, data annotation and system monitoring", ar: "الحساسات ووسم البيانات ومراقبة الأنظمة" },
      title: { en: "Sensors, labels, and the difference between symptom and cause", ar: "الحساسات والوسوم والفرق بين العَرَض والسبب" },
      subtitle: {
        en: "How a factory turns readings into decisions, and why a slow system is not automatically a slow CPU.",
        ar: "إزاي المصنع بيحوّل القراءات لقرارات، وليه النظام البطيء مش بالضرورة معالجه بطيء.",
      },
      scenes: [
        {
          id: "sensors",
          diagram: "industrial-sensors",
          title: { en: "A reading is not a decision", ar: "القراءة مش قرار" },
          caption: {
            en: "Temperature, vibration and pressure on one line, each with a threshold.",
            ar: "حرارة واهتزاز وضغط على خط واحد، ولكل واحد عتبة.",
          },
          body: [
            { en: "A sensor reports a number. An alert needs a threshold, a time window, and a rule for what happens next.", ar: "الحساس بيبلّغ رقم. والتنبيه محتاج عتبة ونافذة زمنية وقاعدة للي بيحصل بعدها." },
            { en: "One odd reading is noise until it repeats. Predictive maintenance works on the trend, not on a single sample.", ar: "قراءة شاذة واحدة ضوضاء لحد ما تتكرر. الصيانة التنبؤية بتشتغل على الاتجاه مش على قراءة واحدة." },
          ],
          keyline: { en: "Write the threshold down. An alert nobody can explain is worse than no alert.", ar: "اكتب العتبة. التنبيه اللي محدش يقدر يفسّره أسوأ من مفيش تنبيه." },
          source: "Sensor-based condition monitoring (industrial practice), <span dir=\"ltr\">en.wikipedia.org/wiki/Condition_monitoring</span>",
        },
        {
          id: "annotation",
          diagram: "data-annotation",
          title: { en: "The label sets the ceiling", ar: "الوسم بيحدد السقف" },
          caption: {
            en: "A tight box teaches the shape; a loose box teaches the background.",
            ar: "الإطار الضيق بيعلّم الشكل؛ والإطار الواسع بيعلّم الخلفية.",
          },
          body: [
            { en: "Model accuracy cannot exceed the quality of its labels. A systematically loose box makes the model learn the wrong region.", ar: "دقة الموديل مبتعديش جودة الوسوم. الإطار الواسع بشكل منتظم بيخلّي الموديل يتعلم المنطقة الغلط." },
            { en: "Review by measuring agreement between annotators. If two people disagree on a box, the instruction is unclear.", ar: "المراجعة بقياس الاتفاق بين الموسّمين. لو اتنين اختلفوا على إطار، فالتعليمات مش واضحة." },
          ],
          keyline: { en: "Fix the annotation guide before you collect more data.", ar: "صلّح دليل الوسم قبل ما تجمع بيانات أكتر." },
          source: "Inter-annotator agreement, <span dir=\"ltr\">en.wikipedia.org/wiki/Inter-rater_reliability</span>",
        },
        {
          id: "monitor",
          sim: "factory",
          title: { en: "Load up, then look for the cause", ar: "ارفع الحمل، وبعدين دوّر على السبب" },
          caption: {
            en: "Move the load and add a memory leak, then compare the symptom with the cause.",
            ar: "حرّك الحمل وضيف تسريب ذاكرة، وقارن العَرَض بالسبب.",
          },
          body: [
            { en: "CPU, memory, latency and error rate are measured together. Latency alone cannot tell you why it rose.", ar: "المعالج والذاكرة وزمن الاستجابة ونسبة الأخطاء بيتقاسوا مع بعض. زمن الاستجابة لوحده مش هيقولك ليه طلع." },
            { en: "In this model, memory that grows while CPU stays moderate points at a leak; CPU pinned high points at load.", ar: "في النموذج ده، ذاكرة بتزيد والمعالج معتدل بتشاور على تسريب؛ ومعالج عالي جدًا بيشاور على حمل." },
            { en: "The formulas under the panel are the whole model. Nothing hidden, and nothing presented as a real cluster.", ar: "الصيغ تحت اللوحة هي النموذج كله. مفيش حاجة مخفية، ومفيش حاجة مقدّمة كإنها سيرفر حقيقي." },
          ],
          keyline: { en: "A symptom is a measurement. A cause is a claim you have to prove.", ar: "العَرَض قياس. والسبب ادعاء لازم تثبته." },
          source: "The monitoring model is a teaching model; its formulas are printed in the panel.",
        },
        {
          id: "symptom",
          diagram: "ai-monitoring",
          title: { en: "Symptom, then cause", ar: "العَرَض، وبعدين السبب" },
          caption: {
            en: "Latency up 3× is the symptom. The cause is whichever metric explains it.",
            ar: "زمن الاستجابة اتضاعف ٣ مرات هو العَرَض. والسبب هو المقياس اللي بيفسّره.",
          },
          body: [
            { en: "Monitoring needs three things to be useful: a metric with a threshold, an alert that reaches a person, and a review that closes the loop.", ar: "المراقبة محتاجة تلات حاجات عشان تفيد: مقياس ليه عتبة، وتنبيه يوصل لإنسان، ومراجعة تقفل الدايرة." },
            { en: "An AI system adds two metrics to the usual ones: input drift and prediction quality.", ar: "نظام الذكاء الاصطناعي بيضيف مقياسين للمعتاد: انحراف المدخلات وجودة التنبؤ." },
          ],
          keyline: { en: "Alert on the cause where you can, and always record what you changed.", ar: "نبّه على السبب لما تقدر، وسجّل دايمًا اللي غيّرته." },
          source: "AI system monitoring (concept), <span dir=\"ltr\">en.wikipedia.org/wiki/Concept_drift</span>",
        },
      ],
    },
  ],
};
