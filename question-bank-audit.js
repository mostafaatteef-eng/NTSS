/* EBDA question bank quality audit. Static structural checks are not scientific validation.
   Teacher feedback is local until explicitly exported and reviewed in GitHub. */
window.NTSS_BANK_AUDIT=(function(){
 const engines={da:"EBDAA_DATA_ANALYSIS_PRACTICE",ai:"EBDAA_QUESTION_FACTORY",math:"EBDAA_MATH_PRACTICE",en:"EBDAA_ENGLISH_PRACTICE",ar:"EBDAA_ARABIC_PRACTICE",de:"EBDAA_GERMAN_PRACTICE",physics:"EBDAA_PHYSICS_PRACTICE",business:"EBDAA_BUSINESS_PRACTICE",economics:"EBDAA_ECONOMICS_PRACTICE",civics:"EBDAA_CIVICS_PRACTICE",social:"EBDAA_SOCIAL_STUDIES_PRACTICE"};
 const curriculumReferences=[
   {lessonKey:"social:3:0:0",lesson:"التوزيع الجغرافي للمعادن في مصر",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 5 · الدرس 1",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["الصحراء الشرقية","إحدى مناطق تركز بعض خامات التعدين بمصر"],["الصحراء الغربية","إحدى مناطق وجود خامات وموارد معدنية"],["التعدين","نشاط استخراج الخامات المعدنية"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:0:1",lesson:"الحديد الخام في مصر",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 5 · الدرس 2",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["الحديد الخام","مادة أولية لصناعة الحديد والصلب"],["الواحات البحرية","من مناطق وجود خام الحديد في مصر"],["أسوان","من مناطق خام الحديد التي يناقشها الدرس"],["الصلب","منتج صناعي يعتمد على الحديد"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:0:4",lesson:"مصادر الطاقة المتعددة في مصر",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 5 · الدرس 5",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["الطاقة المتجددة","طاقة من مصادر تتجدد طبيعيًا"],["الشمس","مصدر للطاقة الشمسية"],["الرياح","مصدر لتوليد الطاقة باستخدام التوربينات"],["الوقود الأحفوري","يشمل الفحم والبترول والغاز الطبيعي"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:0:8",lesson:"النقل البري والمائي في مصر",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 5 · الدرس 9",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["النقل البري","انتقال الأشخاص والبضائع عبر الطرق والسكك الحديدية"],["السكك الحديدية","وسيلة نقل بري تعتمد على القطارات"],["النقل المائي","نقل باستخدام الأنهار والبحار والقنوات"],["قناة السويس","ممر ملاحي مهم للتجارة الدولية"],["الموانئ","مراكز لاستقبال السفن والبضائع"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:1:0",lesson:"التنمية البشرية والأمن الغذائي",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 6 · الدرس 1",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["التنمية البشرية","توسيع قدرات الناس وفرصهم"],["التعليم","من مقومات التنمية البشرية"],["الصحة","من مقومات تحسين حياة الإنسان"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:1:3",lesson:"الميزان التجاري لمصر",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 6 · الدرس 4",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["الصادرات","سلع وخدمات تباع إلى الخارج"],["الواردات","سلع وخدمات تشترى من الخارج"],["الميزان التجاري","الفرق بين قيمة الصادرات والواردات"],["الفائض التجاري","حالة زيادة قيمة الصادرات على الواردات"],["العجز التجاري","حالة زيادة قيمة الواردات على الصادرات"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:1:4",lesson:"قناة السويس وأهميتها التجارية",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 6 · الدرس 5",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["قناة السويس","ممر ملاحي يصل البحر المتوسط بالبحر الأحمر"],["التجارة العالمية","تستفيد من اختصار المسافات البحرية"],["السفن","تستخدم القناة في العبور التجاري"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:3:1:7",lesson:"مصادر التلوث وأنواعه",section:"بنك أسئلة الدراسات الاجتماعية · الوحدة 6 · الدرس 8",url:"https://drive.google.com/file/d/1L8tFSy70bou91mwLsOm0WA_Wc5TdjT0u/view",
     matches:q=>[["تلوث الهواء","وجود ملوثات ضارة في الغلاف الجوي"],["تلوث المياه","تدهور نوعية المياه بفعل الملوثات"],["تلوث التربة","تراكم مواد ضارة في الأرض"],["الضوضاء","شكل من أشكال التلوث السمعي"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:0:0",lesson:"مدخل إلى علم الاقتصاد",section:"بنك أسئلة الاقتصاد · الوحدة 1 · الدرس 1",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["علم الاقتصاد","دراسة استخدام الموارد المحدودة لإشباع الحاجات المتعددة"],["الاقتصاد الجزئي","يدرس سلوك الأفراد والمنشآت والأسواق المحددة"],["الاقتصاد الكلي","يدرس الاقتصاد ككل مثل التضخم والبطالة والنمو"],["عوامل الإنتاج","العمل والأرض ورأس المال والتنظيم"],["المشكلة الاقتصادية","ندرة الموارد مقارنة بالحاجات الإنسانية المتعددة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:0:1",lesson:"النظم الاقتصادية",section:"بنك أسئلة الاقتصاد · الوحدة 1 · الدرس 2",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["النظام الاقتصادي","مجموعة القوانين والمؤسسات التي تنظم الإنتاج والتوزيع والاستهلاك"],["الاقتصاد التقليدي","يعتمد بدرجة كبيرة على العادات والتقاليد"],["الاقتصاد الموجه","تعتمد فيه القرارات الاقتصادية بدرجة كبيرة على التخطيط المركزي"],["اقتصاد السوق","تعتمد فيه القرارات الاقتصادية بدرجة كبيرة على آلية الأسعار"],["الاقتصاد المختلط","يجمع بين دور السوق وتدخل الدولة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:0:2",lesson:"النظام الرأسمالي",section:"بنك أسئلة الاقتصاد · الوحدة 1 · الدرس 3",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["الملكية الخاصة","من أهم خصائص النظام الرأسمالي"],["حافز الربح","أحد دوافع المنتجين في النظام الرأسمالي"],["اقتصاد السوق","اسم يرتبط بالنظام الرأسمالي في دليل الطالب"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:0:4",lesson:"مفاهيم الندرة وتكلفة الفرصة البديلة وأهميتها",section:"بنك أسئلة الاقتصاد · الوحدة 1 · الدرس 5",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["الندرة","عدم كفاية الموارد المتاحة لإشباع كل الحاجات"],["تكلفة الفرصة البديلة","قيمة أفضل بديل يتم التخلي عنه عند اتخاذ قرار"],["الموارد المحدودة","سبب أساسي لوجود مشكلة الندرة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:1:1",lesson:"الطلب",section:"بنك أسئلة الاقتصاد · الوحدة 2 · الدرس 2",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["الطلب","الكميات التي يرغب المستهلكون ويقدرون على شرائها عند أسعار مختلفة"],["قانون الطلب","علاقة عكسية عادة بين السعر والكمية المطلوبة مع ثبات العوامل الأخرى"],["السلع البديلة","يمكن أن يحل أحدها محل الآخر"],["دخل المستهلك","من العوامل المؤثرة في الطلب"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:1:2",lesson:"العرض",section:"بنك أسئلة الاقتصاد · الوحدة 2 · الدرس 3",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["العرض","الكميات التي يرغب المنتجون ويقدرون على بيعها عند أسعار مختلفة"],["قانون العرض","علاقة طردية عادة بين السعر والكمية المعروضة مع ثبات العوامل الأخرى"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:1:3",lesson:"العلاقة بين العرض والطلب والثمن",section:"بنك أسئلة الاقتصاد · الوحدة 2 · الدرس 4",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["سعر التوازن","السعر الذي تتساوى عنده الكمية المطلوبة والمعروضة"],["الكمية التوازنية","الكمية المتبادلة عند سعر التوازن"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:1:4",lesson:"المنافسة الكاملة والاحتكار",section:"بنك أسئلة الاقتصاد · الوحدة 2 · الدرس 5",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["المنافسة الكاملة","نموذج سوق يضم عددًا كبيرًا من البائعين والمشترين"],["الاحتكار","وجود منتج أو بائع واحد مهيمن على عرض سلعة دون بدائل قريبة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:2:0",lesson:"دراسة الجدوى الاقتصادية وإعداد دراسات الجدوى الاقتصادية للمشروعات الصغيرة",section:"بنك أسئلة الاقتصاد · الوحدة 3 · الدرس 1",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["دراسة الجدوى","فحص إمكانية نجاح المشروع قبل تنفيذه"],["دراسة الجدوى المبدئية","تقدير أولي لمدى ملاءمة فكرة المشروع"],["دراسة الجدوى التفصيلية","تحليل موسع لجوانب المشروع المختلفة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:3:0",lesson:"أهمية المالية العامة وتأثير النظام الاقتصادي عليها",section:"بنك أسئلة الاقتصاد · الوحدة 4 · الدرس 1",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["المالية العامة","دراسة إيرادات الدولة ونفقاتها وكيفية إدارتها"],["الموازنة العامة","تقدير الإيرادات والنفقات العامة لفترة محددة"],["النفقات العامة","أموال تنفقها الدولة لإشباع الحاجات العامة"],["الإيرادات العامة","موارد مالية تحصل عليها الدولة"],["السياسة المالية","استخدام الإنفاق والضرائب للتأثير في الاقتصاد"],["دور الدولة","يختلف في النشاط الاقتصادي باختلاف النظم الاقتصادية"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"economics:3:3:1",lesson:"النفقات العامة",section:"بنك أسئلة الاقتصاد · الوحدة 4 · الدرس 2",url:"https://drive.google.com/file/d/1xzx5zkte7k0WH0xjfJJopD2oqvjWG9IG/view",
     matches:q=>[["النفقات العامة","مبالغ مالية تنفقها الدولة لتحقيق منفعة عامة"],["التقسيم الوظيفي","تصنيف الإنفاق العام بحسب القطاعات والأغراض"],["التقسيم الجغرافي","تصنيف الإنفاق بحسب المناطق المستفيدة"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"math:2:0:0",lesson:"Linear Inequalities",section:"Unit 5 · Lesson 1",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Solve 2x")},
   {lessonKey:"math:2:0:1",lesson:"Solving Systems of Linear Inequalities Graphically",section:"Unit 5 · Lesson 2",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Does the point")},
   {lessonKey:"math:2:0:2",lesson:"Linear Programming and Optimization",section:"Unit 5 · Lesson 3",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Maximize z=")},
   {lessonKey:"math:2:0:3",lesson:"Inverse Function",section:"Unit 5 · Lesson 4",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("If f(x)=")},
   {lessonKey:"math:2:0:4",lesson:"Solving Exponential Equations",section:"Unit 5 · Lesson 5",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Solve 2^x")},
   {lessonKey:"math:2:0:5",lesson:"The Logarithmic Function",section:"Unit 5 · Lesson 6",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Evaluate log₂")},
   {lessonKey:"math:2:1:0",lesson:"Trigonometric Identities",section:"Unit 6 · Lesson 1",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("If sin²θ=")},
   {lessonKey:"math:2:1:6",lesson:"Trigonometric Functions of Double an Angle",section:"Unit 6 · Lesson 7",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith("Given sin θ =")},
   {lessonKey:"math:2:2:0",lesson:"Rate of Change of a Function",section:"Unit 7 · Lesson 1",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("For f(x)=x²")},
   {lessonKey:"math:2:2:1",lesson:"Differentiation",section:"Unit 7 · Lesson 2",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("For f(x)=")},
   {lessonKey:"math:2:2:5",lesson:"Parametric Differentiation",section:"Unit 7 · Lesson 6",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("If x=t")},
   {lessonKey:"math:2:2:6",lesson:"Implicit Differentiation",section:"Unit 7 · Lesson 7",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("If x²+y²=")},
   {lessonKey:"math:2:3:0",lesson:"Similarity of Polygons",section:"Unit 8 · Lesson 1",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("Two similar shapes")},
   {lessonKey:"math:2:3:1",lesson:"Vectors",section:"Unit 8 · Lesson 2",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("Find the magnitude")},
   {lessonKey:"math:2:3:2",lesson:"Vector Product and Scalar Product of Two Vectors",section:"Unit 8 · Lesson 3",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("Find the dot product")},
   {lessonKey:"math:2:3:3",lesson:"Equation of a Straight Line",section:"Unit 8 · Lesson 4",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.question?.startsWith("For line")},
   {lessonKey:"physics:1:0:1",lesson:"Basic and Derived Quantities",section:"Unit 1 · Lesson 2",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="units"&&typeof q.value==="number"},
   {lessonKey:"physics:1:0:3",lesson:"Mass and Weight Measurements",section:"Unit 1 · Lesson 4",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="weight"&&typeof q.value==="number"},
   {lessonKey:"physics:1:0:4",lesson:"Accuracy and Error",section:"Unit 1 · Lesson 5",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="error"&&typeof q.value==="number"},
   {lessonKey:"physics:1:1:2",lesson:"Speed and Velocity",section:"Unit 2 · Lesson 3",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="speed"&&typeof q.value==="number"},
   {lessonKey:"physics:1:1:3",lesson:"Acceleration",section:"Unit 2 · Lesson 4",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="acceleration"&&typeof q.value==="number"},
   {lessonKey:"physics:1:1:4",lesson:"Equations of Motion I",section:"Unit 2 · Lesson 5",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="motionEq"&&typeof q.value==="number"},
   {lessonKey:"physics:1:1:5",lesson:"Equations of Motion II",section:"Unit 2 · Lesson 6",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.topic==="motionEq"&&typeof q.value==="number"},
   {lessonKey:"physics:1:2:1",lesson:"Newton's Second Law",section:"Unit 1 · Lesson 2",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.topic==="force"&&typeof q.value==="number"},
   {lessonKey:"physics:1:2:2",lesson:"Work",section:"Unit 1 · Lesson 3",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.topic==="work"&&typeof q.value==="number"},
   {lessonKey:"physics:1:2:3",lesson:"Energy and Some Energy Forms",section:"Unit 1 · Lesson 4",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.topic==="energy"&&typeof q.value==="number"},
   {lessonKey:"physics:1:2:4",lesson:"Power",section:"Unit 1 · Lesson 5",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.topic==="power"&&typeof q.value==="number"},
   {lessonKey:"physics:3:0:0",lesson:"Meaning of Magnetic Field",section:"Magnetic flux through a perpendicular surface",url:"https://drive.google.com/file/d/13pjjk5bVx0iwxhB99KGYRV73gCmX-LJq/view",
     matches:q=>q.topic==="magnetic"&&typeof q.value==="number"},
   {lessonKey:"physics:3:3:4",lesson:"Logic Gates",section:"AND gate and its truth table",url:"https://drive.google.com/file/d/1u3wV3jZsN8f8t_0IiUouQa9lDNeZp64f/view",
     matches:q=>q.topic==="logic"&&typeof q.value==="number"},
   {lessonKey:"physics:3:0:1",lesson:"Magnetic Field Around a Straight Conductor",section:"Field due to current in a long straight conductor · Unit 1, Lesson 2",url:"https://drive.google.com/file/d/13pjjk5bVx0iwxhB99KGYRV73gCmX-LJq/view",
     matches:q=>q.topic==="wire"&&typeof q.value==="number"},
   {lessonKey:"physics:3:1:4",lesson:"Electric Transformer",section:"Ideal transformer voltage and turns ratio · Unit 2, Lesson 5, p. 28",url:"https://drive.google.com/file/d/13pjjk5bVx0iwxhB99KGYRV73gCmX-LJq/view",
     matches:q=>q.topic==="transformer"&&typeof q.value==="number"},
   {lessonKey:"physics:2:0:1",lesson:"Gravitational Force",section:"Newton's law of gravitation · p. 6",url:"https://drive.google.com/file/d/1cWb_qCxUr6c0wesauWz3EOVPXrqxa08z/view",
     matches:q=>q.topic==="gravity"&&typeof q.value==="number"},
   {lessonKey:"physics:2:0:2",lesson:"Centripetal Force",section:"Centripetal acceleration · p. 8",url:"https://drive.google.com/file/d/1cWb_qCxUr6c0wesauWz3EOVPXrqxa08z/view",
     matches:q=>q.topic==="centripetal"&&typeof q.value==="number"},
   {lessonKey:"physics:2:2:1",lesson:"Coulomb's Law",section:"Coulomb's law · p. 8",url:"https://drive.google.com/file/d/1si1DiG64P3V4tHdj63MX83wMyvjT02Yt/view",
     matches:q=>q.topic==="coulomb"&&typeof q.value==="number"},
   {lessonKey:"physics:2:2:3",lesson:"Electric Field",section:"Electric field intensity · p. 12",url:"https://drive.google.com/file/d/1si1DiG64P3V4tHdj63MX83wMyvjT02Yt/view",
     matches:q=>q.topic==="field"&&typeof q.value==="number"},
   {lessonKey:"physics:2:3:0",lesson:"Some Concepts of Dynamic Electricity",section:"Electric current intensity and charge · Lesson 1",url:"https://drive.google.com/file/d/1si1DiG64P3V4tHdj63MX83wMyvjT02Yt/view",
     matches:q=>q.topic==="current"&&typeof q.value==="number"},
   {lessonKey:"physics:2:3:1",lesson:"Ohm's Law",section:"Ohm's law · p. 21",url:"https://drive.google.com/file/d/1si1DiG64P3V4tHdj63MX83wMyvjT02Yt/view",
     matches:q=>q.topic==="ohm"&&typeof q.value==="number"},
   {lessonKey:"physics:2:3:4",lesson:"Connection of Resistors",section:"Resistors in series · p. 25",url:"https://drive.google.com/file/d/1si1DiG64P3V4tHdj63MX83wMyvjT02Yt/view",
     matches:q=>q.topic==="resistors"&&typeof q.value==="number"},
   {lessonKey:"math:3:0:2",lesson:"Local Maximum and Local Minimum",section:"Unit 9 · Lesson 3",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith('For f(x)=−(x−')},
   {lessonKey:"math:3:0:3",lesson:"Absolute Maximum and Absolute Minimum",section:"Unit 9 · Lesson 4",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith('For f(x)=−(x−')},
   {lessonKey:"math:3:2:2",lesson:"Integration by Parts",section:"Unit 11 · Lesson 3",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.includes('dx using integration by parts')},
   {lessonKey:"math:3:2:3",lesson:"Integration by Substitution",section:"Unit 11 · Lesson 4",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith('Evaluate ∫ from 0 to 1 of 2(x+')},
   {lessonKey:"math:3:3:0",lesson:"Measures of Central Tendency: Mean, Median and Mode",section:"Unit 12 · Lesson 1",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith('Find the mean of ')},
   {lessonKey:"math:3:0:0",lesson:"Higher Derivatives of a Function",section:"Unit 9 · Lesson 1",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("For f(x)=")},
   {lessonKey:"math:3:0:1",lesson:"Critical Points of a Function",section:"Unit 9 · Lesson 2",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("For f(x)=")},
   {lessonKey:"math:3:1:0",lesson:"Permutations",section:"Unit 10 · Lesson 1",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("How many ordered ways")},
   {lessonKey:"math:3:1:1",lesson:"Combinations",section:"Unit 10 · Lesson 2",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("How many unordered ways")},
   {lessonKey:"math:3:1:2",lesson:"Binomial Theorem",section:"Unit 10 · Lesson 3",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("In (x+")},
   {lessonKey:"math:3:1:3",lesson:"Determinants",section:"Unit 10 · Lesson 4",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Find det")},
   {lessonKey:"math:3:1:4",lesson:"Matrices and Their Operations",section:"Unit 10 · Lesson 5",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Matrix A has")},
   {lessonKey:"math:3:1:5",lesson:"Inverse Matrix",section:"Unit 10 · Lesson 6",url:"https://drive.google.com/file/d/1SWwpe6ekqmhndyMl0gDWNOS3zXy6OFAp/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("For diagonal matrix")},
   {lessonKey:"math:3:2:0",lesson:"Indefinite Integral",section:"Unit 11 · Lesson 1",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("If F'(x)=")},
   {lessonKey:"math:3:2:1",lesson:"Integration of Trigonometric Functions",section:"Unit 11 · Lesson 2",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Angles are in radians. Evaluate")},
   {lessonKey:"math:3:2:4",lesson:"Definite Integration",section:"Unit 11 · Lesson 5",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Evaluate ")},
   {lessonKey:"math:3:2:5",lesson:"Applications of Integration: Area in the Plane",section:"Unit 11 · Lesson 6",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Find the area under")},
   {lessonKey:"math:3:2:6",lesson:"Applications of Integration: Volume of Solids of Revolution",section:"Unit 11 · Lesson 7",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Revolve y=")},
   {lessonKey:"math:3:3:1",lesson:"Variation: Range, Variance and Standard Deviation",section:"Unit 12 · Lesson 2",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("Find the range")},
   {lessonKey:"math:3:3:2",lesson:"Probability",section:"Unit 12 · Lesson 3",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("A bag contains")},
   {lessonKey:"math:3:3:4",lesson:"Standard Normal Distribution",section:"Unit 12 · Lesson 5",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("For x=")},
   {lessonKey:"math:3:3:5",lesson:"Normal Distribution",section:"Unit 12 · Lesson 6",url:"https://drive.google.com/file/d/1OQLHG_r_5HJKYORNGY5M5C0lBqgMvKV3/view",
     matches:q=>q.mode==="number"&&q.question?.startsWith("For x=")},
   {lessonKey:"math:2:1:1",lesson:"Solving Trigonometric Equations",section:"Unit 6 · Lesson 2",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.question?.startsWith('For 0° ≤ θ < 360°,')},
   {lessonKey:"math:2:1:2",lesson:"The Sine Law and the Cosine Law",section:"Unit 6 · Lesson 3",url:"https://drive.google.com/file/d/1qK-cvY6GrsYtEg8CuBxoUIqi_Y4-oFey/view",
     matches:q=>q.id?.startsWith('sinelaw-v1-')&&q.question?.startsWith('In triangle ABC,')},
   {lessonKey:"math:2:2:2",lesson:"Derivative of the Product of Two Functions",section:"Unit 7 · Lesson 3",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.id?.startsWith('productrule-v1-')&&q.question?.startsWith('For f(x)=')},
   {lessonKey:"math:2:2:3",lesson:"Derivative of the Quotient of Two Functions",section:"Unit 7 · Lesson 4",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.id?.startsWith('quotientrule-v1-')&&q.question?.startsWith('For f(x)=')},
   {lessonKey:"math:2:2:4",lesson:"The Chain Rule",section:"Unit 7 · Lesson 5",url:"https://drive.google.com/file/d/1xD8Tj6mwE_BxGEk1yjRwNeRQAbHqy3VW/view",
     matches:q=>q.id?.startsWith('chainrule-v1-')&&q.question?.startsWith('For f(x)=')},
   {lessonKey:"math:1:0:3",lesson:"Similarity of Polygons",section:"Corresponding sides of similar polygons",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Two similar shapes")},
   {lessonKey:"math:1:0:4",lesson:"Similarity of Triangles",section:"Corresponding sides of similar triangles",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Two similar shapes")},
   {lessonKey:"math:1:1:1",lesson:"Degree Measure and Radian Measure of an Angle",section:"Conversion between degree and radian measure",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Convert ")},
   {lessonKey:"math:1:1:2",lesson:"Circular Sector and Circular Segment",section:"Area of the circular sector, pp. 19–20",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("A sector has radius")},
   {lessonKey:"math:1:2:0",lesson:"Complex Numbers",section:"Identifying the real and imaginary parts",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("For z=")},
   {lessonKey:"math:1:2:1",lesson:"Addition and Subtraction of Complex Numbers",section:"Adding and subtracting corresponding components",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Find the ")},
   {lessonKey:"math:1:2:2",lesson:"Multiplication of Complex Numbers and Conjugates",section:"Multiplication of complex numbers",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Find the real part of ")},
   {lessonKey:"math:1:2:3",lesson:"Determining the Types of Roots of a Quadratic Equation",section:"Using the discriminant Δ",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>typeof q.answer==="number"&&q.question?.startsWith("Find the discriminant")},
   {lessonKey:"math:1:0:0",lesson:"Ratio and Proportion and Their Properties",section:"Unit 1 · Lesson 1 · worked examples and exercises",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>q.lesson==="ratio"&&q.id?.startsWith("ratio-v1-1-0-0-")},
   {lessonKey:"math:1:0:1",lesson:"Direct Proportion (Variation)",section:"Unit 1 · Lesson 2 · worked examples and exercises",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>q.lesson==="direct"&&q.id?.startsWith("ratio-v1-1-0-1-")},
   {lessonKey:"math:1:0:2",lesson:"Inverse Proportion (Variation)",section:"Unit 1 · Lesson 3 · worked examples and exercises",url:"https://drive.google.com/file/d/1kIKKc1dMfywClKl_Ov2nm6SyxZk8ghHM/view",
     matches:q=>q.lesson==="inverse"&&q.id?.startsWith("ratio-v1-1-0-2-")},
   {lessonKey:"physics:1:0:0",lesson:"Measurements in Physics",section:"Physical quantities and SI units · pp. 4–6",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.guideAligned===true},
   {lessonKey:"physics:1:0:2",lesson:"Length and Time Measurement",section:"Length and time measurement · pp. 9–12",url:"https://drive.google.com/file/d/1fgJfbqRzgyyWRy18-hOCUSGzKdFKA-vW/view",
     matches:q=>q.guideAligned===true&&q.family!=="instrument-choice"},
   {lessonKey:"physics:1:3:3",lesson:"Light",section:"Light and wave speed · pp. 25–26",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.guideAligned===true},
   {lessonKey:"physics:1:3:4",lesson:"Reflection and Refraction of Light",section:"Reflection and refraction · pp. 29–31",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.guideAligned===true},
   {lessonKey:"physics:1:3:5",lesson:"Total Internal Reflection",section:"Critical angle and total internal reflection · pp. 32–34",url:"https://drive.google.com/file/d/18jESt5rVCEehpw0Fhk_FTg_ydHNVNgJm/view",
     matches:q=>q.guideAligned===true},
   {lessonKey:"business:3:0:1",lesson:"Data Storage & Organization",section:"Reading — Data organization and regulatory compliance",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["redundant","unnecessarily duplicated"],["compliance","following laws and rules"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"business:3:0:3",lesson:"Data-Driven Decisions",section:"Warm-up 1.1 — Steps for solving problems",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["insight","useful conclusion from information"],["evaluate","judge evidence and results"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"business:3:0:3",lesson:"Data-Driven Decisions",section:"Writing 3.1 — Proposal Structure",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["forecast","prediction from available evidence"],["proposal","structured recommendation"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"social:2:0:0",lesson:"موقع مصر وأهميته",section:"الموقع الجغرافي لمصر والحدود السياسية، ص 8–10",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>[["شبه جزيرة سيناء","جسر بري يصل قارة إفريقيا بقارة آسيا"],["الحدود السياسية","خطوط تحدد نطاق سيادة الدولة"],["البحر المتوسط","المسطح المائي الذي يحد مصر من الشمال"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:2:0:1",lesson:"سطح مصر",section:"تعلم واستكشف — الصحراء الشرقية وخريطة تضاريسها",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>[["الصحراء الشرقية","تقع بين نهر النيل والبحر الأحمر"],["جبال البحر الأحمر","سلاسل جبلية بارزة في الصحراء الشرقية"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:2:0:2",lesson:"مناخ مصر والأقاليم المناخية",section:"الفرق بين الطقس والمناخ، ص 25",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>[["المناخ","متوسط أحوال الطقس خلال مدة طويلة"],["الطقس","حالة الجو خلال فترة قصيرة"],["الحرارة","أحد عناصر المناخ"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"social:2:1:1",lesson:"عصور ما قبل التاريخ في مصر",section:"العصر الحجري القديم واستقرار المصري القديم، ص 45–46",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>[["العصور الحجرية","مراحل مبكرة استخدم فيها الإنسان الأدوات الحجرية"],["الصيد","وسيلة رئيسية للحصول على الغذاء في المراحل الأولى"],["جمع الثمار","نشاط مارسه الإنسان قبل استقرار الزراعة"],["الزراعة المبكرة","ساعدت الإنسان على الاستقرار"],["الكهوف","من الملاجئ التي لجأ إليها الإنسان القديم"]].some(([term,definition])=>q.clue===term||q.clue===definition)},
   {lessonKey:"business:3:0:0",lesson:"Introduction to Data Management",section:"Warm-up 1.1 — Match the key terms to their definitions",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["backup","copy stored in case original is lost"],["access control","rules governing who can use data"],["data lifecycle","stages from creation to disposal"],["data integrity","accuracy and completeness of data"],["metadata","information describing other data"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"business:3:0:1",lesson:"Data Storage & Organization",section:"Warm-up 1.1 — Storage types",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["cloud storage","data held on remote servers"],["on-premise","stored on organization premises"],["hybrid storage","combining local and cloud systems"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"business:3:0:2",lesson:"Visualizing Data",section:"Data visuals — Comparing chart types and identifying trends",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["trend","overall pattern of change"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"business:3:0:4",lesson:"Data Management Ethics",section:"Reading — Paragraph B: consent, transparency and privacy",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>[["consent","permission to use information"],["transparency","openness about processes"],["privacy","control over personal information"]].some(([term,definition])=>q.term===term&&q.definition===definition)},
   {lessonKey:"social:2:0:0",lesson:"موقع مصر وأهميته",section:"مفاهيم أتذكرها — الموقع الجغرافي",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>q.clue==="موقع المكان بالنسبة لليابس والماء والدول المجاورة"||q.clue==="الموقع الجغرافي"},
   {lessonKey:"social:2:0:0",lesson:"موقع مصر وأهميته",section:"الموقع الفلكي لمصر وأهميته",url:"https://drive.google.com/file/d/1hW6KE5FaVBjYKhSXVoJ4DXzsl6xSuCOu/view",
     matches:q=>q.clue==="موقع المكان بالنسبة لخطوط الطول ودوائر العرض"||q.clue==="الموقع الفلكي"},
   {lessonKey:"business:3:0:2",lesson:"Visualizing Data",section:"Complete the following sentences using the names of data visuals",url:"https://drive.google.com/file/d/1mvuX_BX66unJSPq6Ehc4NHfD0eHtmQTg/view",
     matches:q=>q.term==="bar chart"&&q.definition==="chart comparing categories"},
   {lessonKey:"economics:3:1:3",lesson:"العلاقة بين العرض والطلب والثمن",section:"تحديد سعر التوازن من خلال سعر السوق الحر",url:"https://drive.google.com/file/d/1cXPSBdrS41RLJN0wC0YTyLJ2-0Vn60mI/view",
     matches:q=>q.clue==="عند سعر 25 جنيهًا الكمية المطلوبة والمعروضة كل منهما 80 وحدة. ما الكمية التوازنية؟"&&q.answer==="80"}
 ];
 function curriculumReference(subject,g,u,i,q){
   const key=[subject,g,u,i].join(":");
   const match=curriculumReferences.find(ref=>ref.lessonKey===key&&ref.matches(q));
   return match?{lesson:match.lesson,section:match.section,url:match.url}:null;
 }
 const notes=new Map();
 const escape=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const norm=x=>String(x??"").normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();
 function questions(subject,g,u,i){
   const eng=window[engines[subject]];
   if(!eng)throw Error("Question engine not available");
   const list=subject==="ai"?eng.all(g,u,i):eng.build(g,u,i);
   if(!Array.isArray(list))throw Error("Question bank returned invalid data");
   return list;
 }
 function audit(subject,g,u,i){
   const list=questions(subject,g,u,i),seen=new Map();
   const items=list.map((q,index)=>{
     const stem=String(q.question??q.prompt??q.stem??"").trim(),answer=q.answer??q.value;
     const prompt=[stem,q.clue].filter(Boolean).join(" ");
     const reference=curriculumReference(subject,g,u,i,q);
     const sourceStatus=reference
       ? "Concept verified against the supplied curriculum · "+reference.lesson+" · "+reference.section+" · "+reference.url
       : "Curriculum match not yet verified"+(q.sourceStatus?" · "+String(q.sourceStatus).slice(0,280):"");
     const issues=[];
     if(!prompt||prompt.length<12)issues.push("Question text missing or unusually short");
     if(answer===undefined||answer===null||String(answer).trim()==="")issues.push("Missing answer key");
     const choices=Array.isArray(q.options)?q.options:Array.isArray(q.choices)?q.choices:null;
     if(choices&&new Set(choices.map(norm)).size!==choices.length)issues.push("Repeated options");
     if(q.mode==="order"&&typeof answer!=="string")issues.push("Unexpected ordering answer format");
     const signature=norm(prompt).replace(/\b\d+(?:\.\d+)?\b/g,"#");
     if(seen.has(signature))issues.push("Similar question template (#"+(seen.get(signature)+1)+")");
     else seen.set(signature,index);
     const key=[subject,g,u,i,index].join(":");
     return {index,prompt,answer,options:choices||[],explanation:String(q.explanation??q.explain??"").slice(0,1000),sourceStatus,reference,issues,review:notes.get(key)||{status:"unreviewed",comment:""}};
   });
   return {subject,grade:g,unit:u,lesson:i,count:list.length,issues:items.reduce((n,q)=>n+q.issues.length,0),items,status:"Automatic structural screening only; academic accuracy and curriculum alignment require a subject teacher."};
 }
 function mark(subject,g,u,i,index,status,comment){
   if(!["unreviewed","approved","revise"].includes(status))return;
   const key=[subject,g,u,i,index].join(":");
   notes.set(key,{status,comment:String(comment||"").slice(0,600)});
 }
 function exportReport(subject,g,u,i){
   const result=audit(subject,g,u,i);
   const blob=new Blob([JSON.stringify({type:"NTSS_TEACHER_REVIEW",exportedAt:new Date().toISOString(),...result},null,2)],{type:"application/json"});
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="ntss-review-"+subject+"-"+g+"-"+u+"-"+i+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
 }
 return {engines,questions,audit,mark,exportReport,escape};
})();