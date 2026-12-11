/* EBDA Visual Lessons — batch 1 of the 54-lesson generalisation.
 *
 * Ten lessons from the curriculum, each scene tied to a figure that actually shows the idea.
 * Curriculum keys follow the lesson table in ai-explain.js (grade:unit:lesson).
 * Content rules: one idea per scene, every number on screen is computed by the figure itself,
 * every scene names its source, and nothing here claims a real run that did not happen.
 */
(function () {
  "use strict";
  if (!window.VL_LESSONS || !Array.isArray(window.VL_LESSONS.lessons)) return;

  window.VL_LESSONS.lessons.push(
    /* ================= 1:0:0 Computer systems ================= */
    {
      id: "computer-systems",
      key: "1:0:0",
      mark: "⌘",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L01 — Computer systems", ar: "G01-U1-L01 — أنظمة الحاسب" },
      title: { en: "What a computer actually does", ar: "الحاسب بيعمل إيه فعلًا" },
      subtitle: {
        en: "Four stages, one byte, and the difference between a name and the thing it points at.",
        ar: "أربع مراحل، وبايت واحد، والفرق بين الاسم والحاجة اللي بيشاور عليها.",
      },
      scenes: [
        {
          id: "stages",
          diagram: "computer-systems",
          title: { en: "Input, processing, storage, output", ar: "إدخال، معالجة، تخزين، إخراج" },
          caption: {
            en: "Every task runs through the same four stages, and each stage costs time.",
            ar: "أي مهمة بتمر بنفس الأربع مراحل، وكل مرحلة بتاخد وقت.",
          },
          body: [
            { en: "The CPU does the arithmetic and the decisions, using RAM as a fast workspace that empties when the power goes off.", ar: "المعالج بيعمل الحساب والقرارات، والرام مساحة شغل سريعة بتفضى لما الكهربا تقطع." },
            { en: "Anything that must survive a restart is written to storage. The result reaches a person only through an output stage.", ar: "أي حاجة لازم تفضل بعد إعادة التشغيل بتتكتب على التخزين. والنتيجة بتوصل للناس من خلال مرحلة إخراج." },
          ],
          keyline: { en: "If the screen is blank, the fault may be the output stage alone. The processing may have finished.", ar: "لو الشاشة فاضية، العطل ممكن يكون في الإخراج بس. المعالجة ممكن تكون خلصت." },
          source: "Patterson &amp; Hennessy, <i>Computer Organization and Design</i>, ch. 1",
        },
        {
          id: "bits",
          diagram: "binary-representation",
          title: { en: "One byte, 256 values", ar: "بايت واحد، 256 قيمة" },
          caption: {
            en: "Eight switches hold ⁦2⁸ = 256⁩ different patterns, from 0 to 255.",
            ar: "تمانية مفاتيح بتشيل ⁦2⁸ = 256⁩ شكل مختلف، من 0 لـ255.",
          },
          body: [
            { en: "10110100 is ⁦128 + 32 + 16 + 4 = 180⁩. The position of each 1 is what carries the value, not the number of ones.", ar: "10110100 بتساوي ⁦128 + 32 + 16 + 4 = 180⁩. مكان كل 1 هو اللي شايل القيمة، مش عدد الوحدات." },
            { en: "Text is stored as numbers through a table: a capital A is 65 in ASCII. A colour, a pixel and a sound sample are all numbers in the same way.", ar: "النص بيتخزن أرقام من خلال جدول: حرف A الكبير 65 في ASCII. ولون البكسل وعينة الصوت أرقام بنفس الطريقة." },
          ],
          keyline: { en: "A byte cannot hold 256 and 0 at the same time. Overflow is a real limit, not a bug in the language.", ar: "البايت مش بيشيل 256 و0 في نفس الوقت. الحد الأقصى حقيقي، مش عيب في اللغة." },
          source: "Bryant &amp; O'Hallaron, <i>Computer Systems: A Programmer's Perspective</i>, ch. 2",
        },
        {
          id: "names",
          diagram: "variables-memory",
          title: { en: "A name is a label, not a box", ar: "الاسم ليبل، مش صندوق" },
          caption: {
            en: "The name x points at an object. ⁦x = x + 1⁩ builds a new object and moves the name onto it.",
            ar: "الاسم x بيشاور على كائن. ⁦x = x + 1⁩ بينشئ كائن جديد وينقل الاسم عليه.",
          },
          body: [
            { en: "RAM holds the objects; the program holds names that refer to them. Two names can refer to the same object.", ar: "الرام فيها الكائنات، والبرنامج فيه أسماء بتشاور عليها. ممكن اسمين يشاوروا على نفس الكائن." },
            { en: "This is why y = x does not copy: it adds a second name. Changing x afterwards leaves y on the old object.", ar: "عشان كده y = x مش بتعمل نسخة: بتضيف اسم تاني. ولو غيّرت x بعدها، y بيفضل على الكائن القديم." },
          ],
          keyline: { en: "Draw names and objects, not boxes with values inside them.", ar: "ارسم أسماء وكائنات، مش صناديق جواها قيم." },
          source: "Python 3 Reference — Data model, <span dir=\"ltr\">docs.python.org/3/reference/datamodel.html</span>",
        },
      ],
    },

    /* ================= 1:0:4 Data building blocks ================= */
    {
      id: "data-blocks",
      key: "1:0:4",
      mark: "[ ]",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L04 — Data building blocks", ar: "G01-U1-L04 — لبنات البيانات الأساسية" },
      title: { en: "Pick the structure for the question", ar: "اختار التركيب حسب السؤال" },
      subtitle: {
        en: "A list, a stack, a queue and a tree hold the same data and answer different questions.",
        ar: "الليست والستاك والطابور والشجرة بيشيلوا نفس البيانات وبيردّوا على أسئلة مختلفة.",
      },
      scenes: [
        {
          id: "structures",
          diagram: "data-structures",
          title: { en: "Four shapes, four costs", ar: "أربع أشكال، أربع تكاليف" },
          caption: {
            en: "Position in an array is direct; order in a stack and a queue is a rule; a tree makes search cheap.",
            ar: "المكان في المصفوفة مباشر، والترتيب في الستاك والطابور قاعدة، والشجرة بتخلي البحث رخيص.",
          },
          body: [
            { en: "An array gives a value by index in one step: data[2] is the third element, whatever the size.", ar: "المصفوفة بتدي القيمة بالاندكس في خطوة واحدة: data[2] هو العنصر التالت، مهما كان الحجم." },
            { en: "A stack returns the last thing added (undo, back button) and a queue returns the first (print jobs, message queues). A balanced tree finds one item among a million in about 20 comparisons.", ar: "الستاك بيرجّع آخر حاجة اتضافت (undo، زرار الرجوع)، والطابور بيرجّع أول حاجة (مهام الطباعة، طوابير الرسائل). والشجرة المتوازنة بتلاقي عنصر من مليون في حوالي 20 مقارنة." },
          ],
          keyline: { en: "The structure is a promise about which operation is cheap. Nothing is cheap everywhere.", ar: "التركيب وعد بأنهي عملية رخيصة. مفيش حاجة رخيصة في كل حاجة." },
          source: "Python 3 Tutorial — Data structures, <span dir=\"ltr\">docs.python.org/3/tutorial/datastructures.html</span>",
        },
        {
          id: "references",
          diagram: "variables-memory",
          title: { en: "A list holds references", ar: "الليست بتشيل مراجع" },
          caption: {
            en: "The list is one object; its cells point at other objects.",
            ar: "الليست كائن واحد، وخلاياها بتشاور على كائنات تانية.",
          },
          body: [
            { en: "b = a does not copy a list. Both names point at the same object, so appending through b shows up in a.", ar: "b = a مش بتعمل نسخة من الليست. الاسمين على نفس الكائن، فأي إضافة من b بتظهر في a." },
            { en: "A shallow copy makes a new list whose cells point at the same inner objects; a deep copy is needed when the inner objects are also changed.", ar: "النسخة السطحية بتعمل ليست جديدة خلاياها بتشاور على نفس الكائنات الداخلية، والنسخة العميقة لازمة لما الكائنات الداخلية كمان بتتغيّر." },
          ],
          keyline: { en: "Before you copy a structure, ask what the copy must protect you from.", ar: "قبل ما تنسخ تركيب، اسأل: النسخة بتحميك من إيه؟" },
          source: "Python 3 Tutorial — Data structures, <span dir=\"ltr\">docs.python.org/3/tutorial/datastructures.html</span>",
        },
      ],
    },

    /* ================= 1:0:6 OOP fundamentals ================= */
    {
      id: "oop-basics",
      key: "1:0:6",
      mark: "{}",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L06 — OOP fundamentals", ar: "G01-U1-L06 — أساسيات البرمجة الكائنية" },
      title: { en: "A class is a description, an object is a thing", ar: "الكلاس وصف، والكائن حاجة موجودة" },
      subtitle: {
        en: "The class is written once; every object made from it carries its own values.",
        ar: "الكلاس بيتكتب مرة، وكل كائن بيتعمل منه شايل قيمه الخاصة.",
      },
      scenes: [
        {
          id: "blueprint",
          diagram: "oop",
          title: { en: "One class, many objects", ar: "كلاس واحد، كائنات كتير" },
          caption: {
            en: "⁦Student()⁩ is the description. mona and ali are two separate objects with their own name and grade.",
            ar: "⁦Student()⁩ هو الوصف. mona و ali كائنين منفصلين، كل واحد ليه اسمه ودرجته.",
          },
          body: [
            { en: "The class holds the attributes and the methods; it holds no student data of its own.", ar: "الكلاس فيه الخصائص والدوال، ومفيهوش بيانات طالب معين." },
            { en: "Changing mona.grade leaves ali.grade untouched, because each object owns its attribute values.", ar: "تغيير mona.grade مش بيأثر على ali.grade، لأن كل كائن مالك قيم خصائصه." },
          ],
          keyline: { en: "If a value belongs to one student, it belongs on the object, not on the class.", ar: "لو القيمة بتاعة طالب واحد، مكانها على الكائن مش على الكلاس." },
          source: "Python 3 Tutorial — Classes, <span dir=\"ltr\">docs.python.org/3/tutorial/classes.html</span>",
        },
        {
          id: "state",
          diagram: "data-structures",
          title: { en: "Objects are the elements of a collection", ar: "الكائنات هي عناصر المجموعة" },
          caption: {
            en: "A list of students is a list of objects, and each object keeps its own state.",
            ar: "ليست الطلبة هي ليست كائنات، وكل كائن بيحتفظ بحالته.",
          },
          body: [
            { en: "The list gives order and lookup by position; the object gives meaning to each field.", ar: "الليست بتدي ترتيب ووصول بالمكان، والكائن بيدي معنى لكل حقل." },
            { en: "Sorting the list moves references, not the objects themselves.", ar: "ترتيب الليست بيحرّك مراجع، مش الكائنات نفسها." },
          ],
          keyline: { en: "A collection of objects separates \"where it is in the list\" from \"what it is\".", ar: "مجموعة كائنات بتفصل \"مكانه في الليست\" عن \"هو إيه\"." },
          source: "Python 3 Tutorial — Data structures, <span dir=\"ltr\">docs.python.org/3/tutorial/datastructures.html</span>",
        },
      ],
    },

    /* ================= 1:0:7 OOP principles ================= */
    {
      id: "oop-principles",
      key: "1:0:7",
      mark: "◧",
      domain: { en: "Programming", ar: "البرمجة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U1-L07 — OOP principles", ar: "G01-U1-L07 — مبادئ البرمجة الكائنية" },
      title: { en: "Inheritance and one dispatch decision", ar: "الوراثة وقرار واحد عند النداء" },
      subtitle: {
        en: "A subclass reuses the parent's fields and replaces one behaviour; the call site picks exactly one version.",
        ar: "الكلاس الوارث بيعيد استخدام حقول الأب ويستبدل سلوك واحد، ومكان النداء بيختار نسخة واحدة بس.",
      },
      scenes: [
        {
          id: "inherit",
          diagram: "oop",
          title: { en: "Reuse the shape, replace the behaviour", ar: "ورّث الشكل، واستبدل السلوك" },
          caption: {
            en: "A subclass keeps the parent's attributes and can override a method with its own version.",
            ar: "الكلاس الوارث بياخد خصائص الأب ويقدر يستبدل دالة بنسخته.",
          },
          body: [
            { en: "Inheritance is for an \"is a\" relation: a GraduateStudent is a Student and adds a thesis field.", ar: "الوراثة لعلاقة \"هو نوع من\": طالب دراسات هو طالب، وبيزيد حقل الرسالة." },
            { en: "If the relation is \"has a\", use a field holding another object instead. Inheritance that only saves typing couples the two classes forever.", ar: "لو العلاقة \"عنده\"، استخدم حقل شايل كائن تاني. الوراثة اللي بتوفر كتابة بس بتربط الكلاسين للأبد." },
          ],
          keyline: { en: "Inherit only when the child really is a kind of the parent.", ar: "ورّث بس لما الابن فعلًا نوع من الأب." },
          source: "Python 3 Tutorial — Inheritance, <span dir=\"ltr\">docs.python.org/3/tutorial/classes.html</span>",
        },
        {
          id: "dispatch",
          diagram: "conditionals",
          title: { en: "The call picks one method", ar: "النداء بيختار دالة واحدة" },
          caption: {
            en: "⁦student.promote()⁩ runs one version of promote, decided by the object's class — never both.",
            ar: "⁦student.promote()⁩ بينفّذ نسخة واحدة من promote، بيحددها كلاس الكائن، ومش الاتنين.",
          },
          body: [
            { en: "The same call text does different work depending on the object. That is polymorphism: the caller does not name the class.", ar: "نفس النداء بيعمل شغل مختلف حسب الكائن. ده تعدد الأشكال: اللي بينادي مش بيسمّي الكلاس." },
            { en: "One path runs, as in any branch. A subclass that forgets to override simply inherits the parent's version, which is sometimes the bug.", ar: "مسار واحد بيتنفّذ زي أي شرط. الكلاس اللي نسي يستبدل بيرث نسخة الأب، وساعات ده هو العيب نفسه." },
          ],
          keyline: { en: "Print the object's class when the wrong method runs.", ar: "اطبع كلاس الكائن لما الدالة الغلط هي اللي بتشتغل." },
          source: "Python 3 Tutorial — Inheritance, <span dir=\"ltr\">docs.python.org/3/tutorial/classes.html</span>",
        },
      ],
    },

    /* ================= 1:1:2 Logic and set theory ================= */
    {
      id: "logic-sets",
      key: "1:1:2",
      mark: "∧",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L02 — Logic and set theory", ar: "G01-U2-L02 — المنطق ونظرية المجموعات" },
      title: { en: "Truth, and the set of things that satisfy it", ar: "الصدق، ومجموعة الحاجات اللي بتحققه" },
      subtitle: {
        en: "A condition is a test; a set is the collection of everything that passes it.",
        ar: "الشرط اختبار، والمجموعة هي كل حاجة بتنجح في الاختبار.",
      },
      scenes: [
        {
          id: "truth",
          diagram: "conditionals",
          title: { en: "A test has two answers", ar: "الاختبار ليه إجابتين" },
          caption: {
            en: "⁦score &gt;= 50⁩ is true or false. A boundary value like 50 decides which side it lands on.",
            ar: "⁦score &gt;= 50⁩ إما صح أو غلط. وقيمة الحد زي 50 هي اللي بتحدد ناحية إيه.",
          },
          body: [
            { en: "AND is true only when both sides are true; OR is true when at least one is; NOT reverses a single answer.", ar: "AND صح لما الاتنين صح، OR صح لما واحد على الأقل صح، وNOT بتقلب إجابة واحدة." },
            { en: "P implies Q is false in exactly one case: P true and Q false. That single case is what a counterexample is.", ar: "P بتستلزم Q غلط في حالة واحدة بس: P صح وQ غلط. الحالة دي هي معنى المثال المضاد." },
          ],
          keyline: { en: "Test the boundary, then test the two sides of it.", ar: "اختبر الحد، وبعدين اختبر الناحيتين." },
          source: "Lehman, Leighton &amp; Meyer, <i>Mathematics for Computer Science</i>, ch. 3",
        },
        {
          id: "sets",
          diagram: "probability",
          title: { en: "A set is the list of outcomes", ar: "المجموعة هي قائمة النواتج" },
          caption: {
            en: "The 36 outcomes of two dice are a set; the outcomes that sum to 7 are a subset of it.",
            ar: "الـ36 نتيجة لزهرين مجموعة، والنتايج اللي مجموعها 7 مجموعة جزئية منها.",
          },
          body: [
            { en: "Probability is the size of the subset divided by the size of the whole set, and only when every outcome is equally likely.", ar: "الاحتمال هو حجم المجموعة الجزئية على حجم المجموعة الكلية، وبس لما كل النواتج متساوية الاحتمال." },
            { en: "\"A or B\" is the union, \"A and B\" is the intersection, and the two sets are disjoint when the intersection is empty.", ar: "\"أ أو ب\" اتحاد، و\"أ و ب\" تقاطع، والمجموعتين منفصلتين لما التقاطع فاضي." },
          ],
          keyline: { en: "Count the whole set before you count the part.", ar: "عدّ المجموعة الكلية قبل ما تعدّ الجزء." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 3 (Probability topics)",
        },
      ],
    },

    /* ================= 1:1:3 Linear algebra ================= */
    {
      id: "linear-algebra",
      key: "1:1:3",
      mark: "v",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L03 — Linear algebra", ar: "G01-U2-L03 — الجبر الخطي" },
      title: { en: "Vectors point, matrices transform", ar: "المتجهات بتشاور، والمصفوفات بتحوّل" },
      subtitle: {
        en: "A dot product measures agreement, a determinant measures how much area a matrix scales.",
        ar: "الضرب النقطي بيقيس التوافق، والمحدد بيقيس المساحة اتكبّرت قد إيه.",
      },
      scenes: [
        {
          id: "dot",
          diagram: "vectors-matrices",
          title: { en: "Zero dot product means perpendicular", ar: "حاصل الضرب صفر يعني عمودي" },
          caption: {
            en: "⁦a·b = 2·(−1) + 1·2 = 0⁩, so the two vectors meet at a right angle.",
            ar: "⁦a·b = 2·(−1) + 1·2 = 0⁩، فالمتجهين بيتقابلوا بزاوية قائمة.",
          },
          body: [
            { en: "The dot product multiplies matching components and adds them: it is large and positive when the vectors agree in direction.", ar: "الضرب النقطي بيضرب المكوّنات المتقابلة ويجمعها: بيكون كبير وموجب لما المتجهين متوافقين في الاتجاه." },
            { en: "In AI this is a similarity score: embeddings with a high dot product are treated as related.", ar: "في الذكاء الاصطناعي ده درجة تشابه: التمثيلات اللي ضربها النقطي عالي بتُعامَل كإنها قريبة." },
          ],
          keyline: { en: "A dot product of zero is information, not a failure.", ar: "الضرب النقطي اللي بيساوي صفر معلومة، مش فشل." },
          source: "Strang, <i>Linear Algebra</i> (MIT 18.06), Lecture 1",
        },
        {
          id: "det",
          diagram: "math-operations",
          title: { en: "The calculation fixes the value", ar: "الحساب هو اللي بيحدد القيمة" },
          caption: {
            en: "A drawing shows a relation; only the calculation gives the exact number.",
            ar: "الرسم بيوضّح العلاقة، والحساب بس هو اللي بيدي الرقم بالظبط.",
          },
          body: [
            { en: "⁦det(A) = 2·3 − 1·0 = 6⁩, so the transformation multiplies every area by 6 and never collapses it to a line.", ar: "⁦det(A) = 2·3 − 1·0 = 6⁩، فالتحويل بيضرب كل مساحة في 6 ومش بيطبقها على خط." },
            { en: "A determinant of zero means the matrix loses a dimension: two different inputs land on the same output, so it cannot be inverted.", ar: "المحدد اللي بيساوي صفر معناه إن المصفوفة بتفقد بعد: مدخلين مختلفين بيوصلوا لنفس المخرج، فمفيش معكوس." },
          ],
          keyline: { en: "Read the determinant as a scale factor on area.", ar: "اقرأ المحدد كمعامل تكبير للمساحة." },
          source: "Strang, <i>Linear Algebra</i> (MIT 18.06), Lecture 1",
        },
      ],
    },

    /* ================= 1:1:4 Calculus for AI ================= */
    {
      id: "calculus-ai",
      key: "1:1:4",
      mark: "∂",
      domain: { en: "Mathematics", ar: "الرياضة" },
      grade: { en: "Grade 1 · AI track", ar: "الصف الأول · مسار الذكاء الاصطناعي" },
      curriculum: { en: "G01-U2-L04 — Calculus for AI", ar: "G01-U2-L04 — التفاضل والتكامل للذكاء الاصطناعي" },
      title: { en: "The derivative is a direction", ar: "المشتقة اتجاه" },
      subtitle: {
        en: "A slope tells you which way is up, and how steep it is. Training walks the other way.",
        ar: "الميل بيقولك فوق فين، وهو حاد قد إيه. والتدريب بيمشي في الاتجاه العكسي.",
      },
      scenes: [
        {
          id: "slope",
          diagram: "derivative-tangent",
          title: { en: "The tangent gives the slope at one point", ar: "المماس بيدي الميل عند نقطة" },
          caption: {
            en: "At x = 3 the curve ⁦f(x) = x²/4⁩ has slope 1.5: one step right, 1.5 steps up.",
            ar: "عند x = 3 المنحنى ⁦f(x) = x²/4⁩ ميله 1.5: خطوة لليمين تقابلها 1.5 خطوة لفوق.",
          },
          body: [
            { en: "The tangent touches the curve at exactly one point, so its slope is the rate of change right there — not an average over an interval.", ar: "المماس بيلمس المنحنى في نقطة واحدة بس، فميله هو معدل التغيّر عند النقطة دي، مش متوسط على فترة." },
            { en: "The same slope can be read from the triangle: rise ÷ run ⁦= 1.5 ÷ 1 = 1.5⁩, which matches ⁦f'(x) = x/2⁩ at x = 3.", ar: "نفس الميل بيتقرأ من المثلث: الطلوع ÷ المسافة ⁦= 1.5 ÷ 1 = 1.5⁩، وده نفس ⁦f'(x) = x/2⁩ عند x = 3." },
          ],
          keyline: { en: "The sign of the slope says which way to move; the size says how far it is worth moving.", ar: "إشارة الميل بتقول تتحرك فين، وحجمه بيقول يستاهل تتحرك قد إيه." },
          source: "OpenStax <i>Calculus Volume 1</i>, §3.1 (Defining the derivative)",
        },
        {
          id: "gradient",
          diagram: "vectors-matrices",
          title: { en: "Many inputs, one gradient", ar: "مدخلات كتير، تدرّج واحد" },
          caption: {
            en: "With several weights, the slope becomes a vector: one partial derivative per weight.",
            ar: "مع أوزان كتير، الميل بيبقى متجه: مشتقة جزئية لكل وزن.",
          },
          body: [
            { en: "The gradient points toward the fastest increase. Training takes a step in the opposite direction.", ar: "التدرّج بيشاور ناحية أسرع زيادة. والتدريب بياخد خطوة في الاتجاه العكسي." },
            { en: "Each component says how much the loss changes when that one weight moves, with the others held still.", ar: "كل مكوّن بيقول الخطأ بيتغيّر قد إيه لما الوزن ده يتحرك، والباقي ثابت." },
          ],
          keyline: { en: "A gradient is a list of slopes, not a single number.", ar: "التدرّج قائمة ميلات، مش رقم واحد." },
          source: "Goodfellow, Bengio &amp; Courville, <i>Deep Learning</i>, §4.3",
        },
      ],
    },

    /* ================= 2:0:1 File manipulation ================= */
    {
      id: "files",
      key: "2:0:1",
      mark: "▤",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L01 — File manipulation", ar: "G02-U1-L01 — معالجة الملفات" },
      title: { en: "A file is a stream with a position", ar: "الملف تيار وليه مكان" },
      subtitle: {
        en: "Open, read, write, close: the order matters, and the encoding decides what the bytes mean.",
        ar: "افتح، اقرا، اكتب، اقفل: الترتيب مهم، والترميز هو اللي بيحدد معنى البايتات.",
      },
      scenes: [
        {
          id: "stream",
          diagram: "data-flow",
          title: { en: "Read, transform, write", ar: "اقرا، حوّل، اكتب" },
          caption: {
            en: "Data moves in one direction through the steps, and an error in one step travels to the end.",
            ar: "البيانات بتتحرك في اتجاه واحد بين الخطوات، والخطأ في خطوة بيكمل لآخر السلسلة.",
          },
          body: [
            { en: "⁦with open(path, encoding=\"utf-8\") as f:⁩ closes the file even if the block raises, which is why the with form is the default.", ar: "⁦with open(path, encoding=\"utf-8\") as f:⁩ بيقفل الملف حتى لو حصل خطأ جوه البلوك، وعشان كده صيغة with هي الأصل." },
            { en: "Writing to a file you also read from without closing loses data: the buffer has not reached the disk yet.", ar: "الكتابة في ملف بتقرا منه قبل ما تقفله بتضيّع بيانات، لأن الـbuffer لسه موصلش للقرص." },
          ],
          keyline: { en: "Read the whole file once, then work in memory; or stream it line by line when it is larger than RAM.", ar: "اقرا الملف كله مرة واشتغل في الذاكرة، أو اقراه سطر سطر لو أكبر من الرام." },
          source: "Python 3 Tutorial — Reading and writing files, <span dir=\"ltr\">docs.python.org/3/tutorial/inputoutput.html</span>",
        },
        {
          id: "pipeline",
          diagram: "data-pipelines",
          title: { en: "Every stage reports its counts", ar: "كل مرحلة بتقول أرقامها" },
          caption: {
            en: "Rows in, rows out, rows rejected: if the three do not add up, a step is losing data.",
            ar: "صفوف داخلة، صفوف خارجة، صفوف مرفوضة: لو التلاتة مش متساويين، فيه خطوة بتضيّع بيانات.",
          },
          body: [
            { en: "10,000 rows in, 9,842 out and 158 rejected adds up exactly. A pipeline that reports only \"done\" hides the loss.", ar: "10,000 صف داخل، 9,842 خارج و158 مرفوض: المجموع مظبوط. أي خط أنابيب بيقول \"خلص\" بس بيخفي الفقد." },
            { en: "Rejections must be written somewhere with the reason, or the same bad rows come back next run.", ar: "المرفوض لازم يتكتب في مكان مع السبب، وإلا نفس الصفوف الوحشة هترجع في التشغيل اللي بعده." },
          ],
          keyline: { en: "A count you did not log is a count you cannot defend.", ar: "الرقم اللي مش مسجّله هو رقم مش هتعرف تدافع عنه." },
          source: "Kleppmann, <i>Designing Data-Intensive Applications</i>, ch. 10",
        },
      ],
    },

    /* ================= 2:0:5 Error handling ================= */
    {
      id: "errors",
      key: "2:0:5",
      mark: "!",
      domain: { en: "Data engineering", ar: "هندسة البيانات" },
      grade: { en: "Grade 2 · Data track", ar: "الصف التاني · مسار البيانات" },
      curriculum: { en: "G02-U1-L06 — Error handling", ar: "G02-U1-L06 — معالجة الأخطاء" },
      title: { en: "Catch what you can fix", ar: "امسك اللي تقدر تصلّحه" },
      subtitle: {
        en: "An exception is a value with a type. Catch the type you can handle, and let the rest travel.",
        ar: "الاستثناء قيمة وليه نوع. امسك النوع اللي تعرف تتعامل معاه، وسيب الباقي يكمل.",
      },
      scenes: [
        {
          id: "branch",
          diagram: "conditionals",
          title: { en: "One path, chosen by the failure", ar: "مسار واحد بيختاره نوع الخطأ" },
          caption: {
            en: "try runs the block; except runs only when that exception type is raised.",
            ar: "try بينفّذ البلوك، وexcept بيتنفّذ بس لما نوع الاستثناء ده يحصل.",
          },
          body: [
            { en: "A bare except catches everything, including the typos and the interrupts you wanted to see. It hides bugs instead of handling them.", ar: "except من غير نوع بتمسك كل حاجة، حتى الأخطاء المطبعية والمقاطعات اللي كنت عايز تشوفها. بتخفي العيوب بدل ما تعالجها." },
            { en: "except ValueError as e: keeps the type and the message, so the log says what actually happened.", ar: "except ValueError as e: بيحتفظ بالنوع والرسالة، فاللوج يقول اللي حصل فعلًا." },
          ],
          keyline: { en: "If you cannot say what you will do after catching it, do not catch it.", ar: "لو مش قادر تقول هتعمل إيه بعد ما تمسكه، متمسكوش." },
          source: "Python 3 Tutorial — Errors and exceptions, <span dir=\"ltr\">docs.python.org/3/tutorial/errors.html</span>",
        },
        {
          id: "propagate",
          diagram: "data-flow",
          title: { en: "An uncaught error travels", ar: "الخطأ غير الممسوك بيكمل" },
          caption: {
            en: "An exception that is not handled moves up the chain until something handles it or the program stops.",
            ar: "الاستثناء اللي محدش مسكه بيطلع لفوق لحد ما حاجة تمسكه أو البرنامج يقف.",
          },
          body: [
            { en: "The traceback is the path the error took. Reading it from the last line backwards names the exact call that failed.", ar: "الـtraceback هو الطريق اللي الخطأ مشاه. اقراه من آخر سطر لورا هيوصلك للنداء اللي فشل بالظبط." },
            { en: "Cleanup belongs in finally, or in a with block: it runs whether the block succeeded or raised.", ar: "التنظيف مكانه finally أو بلوك with: بيتنفّذ سواء البلوك نجح أو حصل خطأ." },
          ],
          keyline: { en: "Let the error reach the layer that knows what to do about it.", ar: "سيب الخطأ يوصل للطبقة اللي عارفة تعمل إيه." },
          source: "Python 3 Tutorial — Errors and exceptions, <span dir=\"ltr\">docs.python.org/3/tutorial/errors.html</span>",
        },
      ],
    },

    /* ================= 3:0:0 Descriptive and inferential statistics ================= */
    {
      id: "stats-intro",
      key: "3:0:0",
      mark: "x̄",
      domain: { en: "Statistics", ar: "الإحصاء" },
      grade: { en: "Grade 3 · Data analysis", ar: "الصف التالت · تحليل البيانات" },
      curriculum: { en: "G03-DA-U1-L01 — Descriptive and inferential statistics", ar: "G03-DA-U1-L01 — الإحصاء الوصفي والاستدلالي" },
      title: { en: "Describe the sample, then judge the claim", ar: "وصف العينة، وبعدين احكم على الادعاء" },
      subtitle: {
        en: "Descriptive statistics summarise what you measured; inference says how far it can travel.",
        ar: "الإحصاء الوصفي بيلخّص اللي قسته، والاستدلال بيقول الكلام ده يمشي لحد فين.",
      },
      scenes: [
        {
          id: "shape",
          diagram: "distributions",
          title: { en: "The shape decides the summary", ar: "الشكل هو اللي بيحدد الملخص" },
          caption: {
            en: "Mean and standard deviation describe centre and spread for a symmetric curve, not for every shape.",
            ar: "المتوسط والانحراف المعياري بيوصفوا المركز والانتشار للمنحنى المتماثل، مش لأي شكل.",
          },
          body: [
            { en: "In a skewed distribution the mean is pulled toward the long tail while the median stays near the bulk of the data.", ar: "في التوزيع الملتوي المتوسط بيتسحب ناحية الذيل الطويل بينما الوسيط بيفضل جنب كتلة البيانات." },
            { en: "Report the median and the quartiles for income, house prices and waiting times; report the mean when the shape supports it.", ar: "قول الوسيط والربيعات للدخل وأسعار البيوت وأوقات الانتظار، وقول المتوسط لما الشكل يسمح." },
          ],
          keyline: { en: "A summary number is a claim about the shape. Check the shape first.", ar: "الرقم الملخّص ادعاء عن الشكل. شوف الشكل الأول." },
          source: "OpenStax <i>Introductory Statistics 2e</i>, ch. 2 (Descriptive statistics)",
        },
        {
          id: "infer",
          diagram: "probability",
          title: { en: "From a sample to a claim", ar: "من العينة للادعاء" },
          caption: {
            en: "Inference asks how often a result this far from the expectation would appear by chance.",
            ar: "الاستدلال بيسأل: نتيجة بعيدة عن التوقع بالمسافة دي بتحصل بالصدفة قد إيه؟",
          },
          body: [
            { en: "A sample statistic varies from sample to sample. The standard error is the size of that variation, and it shrinks with the square root of n.", ar: "إحصاء العينة بيتغيّر من عينة لعينة. الخطأ المعياري هو حجم التغيّر ده، وبيقل بجذر n." },
            { en: "Inference never proves the claim. It reports how surprising the data would be if the claim were true.", ar: "الاستدلال عمره ما بيثبت الادعاء. هو بيقول البيانات تكون مفاجئة قد إيه لو الادعاء صح." },
          ],
          keyline: { en: "Description is about your rows. Inference is about the rows you did not see.", ar: "الوصف عن صفوفك. والاستدلال عن الصفوف اللي مشوفتهاش." },
          source: "NIST/SEMATECH e-Handbook of Statistical Methods, §1.1 (What is statistics?)",
        },
      ],
    }
  );
})();
