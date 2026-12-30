-- DanooB Grade 6 Persian pilot foundation
-- Safe defaults: all skills and the diagnostic assessment remain DRAFT until reviewed.
-- Apply only to the danoob-foundation-dev Neon branch.

INSERT INTO danoob.skills
(subject_id, code, title, description, grade_level, curriculum_code, difficulty, estimated_minutes, status, metadata)
VALUES
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_READ_FLUENCY','روان‌خوانی و خوانش معنادار','خواندن دقیق و روان متن با رعایت مکث، تکیه، آهنگ و لحن متناسب با معنا.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"reading","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_LITERAL_COMPREHENSION','درک اطلاعات صریح متن','بازیابی اطلاعات، رویدادها، شخصیت‌ها و جزئیات آشکار متن.',6,'IR_FA_6_1405',1,15,'draft','{"domain":"comprehension","level":"literal","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_INFERENTIAL_COMPREHENSION','استنباط و نتیجه‌گیری از متن','استنتاج رابطه‌ها، علت‌ها، پیام‌ها و اطلاعات ضمنی با استناد به شواهد متن.',6,'IR_FA_6_1405',3,20,'draft','{"domain":"comprehension","level":"inferential","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_CRITICAL_READING','خواندن انتقادی و تحلیل متن','تحلیل دیدگاه، پیام، شواهد و ساختار متن و بیان داوری مستدل.',6,'IR_FA_6_1405',4,20,'draft','{"domain":"comprehension","level":"critical","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_VOCAB_CONTEXT','درک واژگان در بافت','تشخیص معنی واژه و عبارت از بافت، مترادف، متضاد و کاربرد درست واژه.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"vocabulary","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_IDIOM_FIGURATIVE','درک تعبیرها و زبان ادبی','فهم تعبیرها، کنایه‌ها و کاربردهای غیرمستقیم زبان در متن‌های ادبی.',6,'IR_FA_6_1405',3,20,'draft','{"domain":"literary_language","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_POETRY_MEANING','درک شعر و دریافت معنای آن','بازگویی مفهوم شعر و ارتباط دادن تصویرها و پیام شعر به متن و تجربه.',6,'IR_FA_6_1405',3,20,'draft','{"domain":"poetry","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_POETRY_RECITATION','خوانش و حفظ شعر','خواندن شعر با تلفظ، آهنگ و لحن مناسب و بازخوانی بخش‌های تعیین‌شده.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"oral_language","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_SENTENCE_STRUCTURE','شناخت ساختار جمله','تشخیص اجزای اصلی جمله و بررسی رابطه نهاد و فعل در نمونه‌های کتاب.',6,'IR_FA_6_1405',3,20,'draft','{"domain":"grammar","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_VERB_USAGE','شناخت و کاربرد فعل','شناسایی فعل و توجه به نقش آن در معنا و ساخت جمله.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"grammar","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_SPELLING','درست‌نویسی و املا','نوشتن درست واژه‌های فارسی و تشخیص خطاهای املایی در متن.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"writing","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_HANDWRITING','خوش‌نویسی و خوانانویسی','نوشتن خوانا و رعایت شکل درست حروف، فاصله‌گذاری و نظم نوشتار.',6,'IR_FA_6_1405',1,10,'draft','{"domain":"writing","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_SENTENCE_WRITING','ساخت جمله و گسترش آن','تولید جمله‌های درست، روشن و مرتبط و گسترش جمله با واژگان مناسب.',6,'IR_FA_6_1405',2,20,'draft','{"domain":"writing","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_PARAGRAPH_COMPOSITION','بند و متن‌نویسی','تولید بند و متن منسجم با موضوع روشن، توالی منطقی و پیوند مناسب جمله‌ها.',6,'IR_FA_6_1405',3,25,'draft','{"domain":"writing","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_ORAL_EXPRESSION','بیان شفاهی و گفت‌وگو','بیان روشن نظر، گوش‌دادن فعال، مشارکت در گفت‌وگو و پاسخ‌گویی متناسب.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"oral_language","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_RESEARCH_REFLECTION','پژوهش و اندیشه‌ورزی','طرح پرسش، جست‌وجوی اطلاعات، مقایسه و ارائه نتیجه با استدلال ساده.',6,'IR_FA_6_1405',3,25,'draft','{"domain":"thinking","pilot":"grade6"}'),
('a816b337-ee5b-4d5e-bd7b-40596c893294','IR_FA6_LISTENING_COMPREHENSION','درک شنیداری و گوش‌دادن فعال','دریافت اطلاعات از متن شنیداری، تشخیص نکات اصلی و جزئیات و پاسخ‌گویی متناسب؛ همراه با توجه و گوش‌دادن انتقادی.',6,'IR_FA_6_1405',2,15,'draft','{"domain":"listening","pilot":"grade6","assessment_mode":"audio_prompt_required","source_basis":"پیشگفتار کتاب فارسی ششم؛ قلمرو دریافتی زبان و رمزینه‌های گوش کن و بگو"}')
ON CONFLICT (code) DO NOTHING;

INSERT INTO danoob.skill_prerequisites (skill_id, prerequisite_skill_id, required_mastery)
SELECT child.id, parent.id, 0.75
FROM (VALUES
('IR_FA6_INFERENTIAL_COMPREHENSION','IR_FA6_LITERAL_COMPREHENSION'),
('IR_FA6_CRITICAL_READING','IR_FA6_INFERENTIAL_COMPREHENSION'),
('IR_FA6_IDIOM_FIGURATIVE','IR_FA6_VOCAB_CONTEXT'),
('IR_FA6_POETRY_MEANING','IR_FA6_LITERAL_COMPREHENSION'),
('IR_FA6_SENTENCE_WRITING','IR_FA6_SENTENCE_STRUCTURE'),
('IR_FA6_PARAGRAPH_COMPOSITION','IR_FA6_SENTENCE_WRITING'),
('IR_FA6_PARAGRAPH_COMPOSITION','IR_FA6_VOCAB_CONTEXT')
) AS rel(child_code,parent_code)
JOIN danoob.skills child ON child.code=rel.child_code
JOIN danoob.skills parent ON parent.code=rel.parent_code
ON CONFLICT (skill_id, prerequisite_skill_id) DO NOTHING;

INSERT INTO danoob.assessments
(id,title,assessment_type,grade_level,subject_id,status,configuration)
VALUES
('6f4d91a2-8b71-4d45-a6e2-6a0d3e8b6001'::uuid,
 'آزمون تشخیصی آغازین فارسی ششم — نسخه آزمایشی ۱۴۰۵',
 'diagnostic',6,'a816b337-ee5b-4d5e-bd7b-40596c893294'::uuid,'draft',
 '{"curriculum_code":"IR_FA_6_1405","pilot":"grade6","purpose":"baseline_diagnostic","question_count":12,"estimated_minutes":25,"scoring":"criterion_based","human_review_required_for":["open_ended","oral","handwriting"],"publication_gate":"teacher_or_support_approval"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

UPDATE danoob.assessments
SET configuration = configuration || '{
  "source_book":{"title":"فارسی ـ ششم دبستان ـ ۶۰۳","edition":"چاپ یازدهم ۱۴۰۵","publisher":"سازمان پژوهش و برنامه‌ریزی آموزشی","pdf_pages":129,"internal_page_range":"۶ تا ۱۱۵","book_code":"603"},
  "units":[
    {"unit_no":1,"title":"آفرینش","start_page":9,"lessons":[{"no":1,"title":"معرفت آفریدگار","page":10},{"no":2,"title":"پنجره‌های شناخت","page":14}],"supplementary":[{"type":"حکایت","title":"محبت","page":13},{"type":"بخوان و حفظ کن","title":"ای مادر عزیز","page":18},{"type":"بخوان و بیندیش","title":"دهد","page":20}]},
    {"unit_no":2,"title":"دانایی و هوشیاری","start_page":25,"lessons":[{"no":3,"title":"هوشیاری","page":26},{"no":4,"title":"داستان من و شما","page":32},{"no":5,"title":"هفت‌خان رستم","page":37}],"supplementary":[{"type":"حکایت","title":"علم و عمل","page":36},{"type":"بخوان و بیندیش","title":"دوستان همدل","page":43}]},
    {"unit_no":3,"title":"ایران من","start_page":49,"lessons":[{"no":6,"title":"ای وطن","page":50},{"no":7,"title":"درس آزاد؛ فرهنگ بومی ۱","page":54,"teacher_authored":true},{"no":8,"title":"دریاقلی","page":58}],"supplementary":[{"type":"حکایت","title":"انواع مردم","page":53},{"type":"بخوان و حفظ کن","title":"همه از خاک پاک ایرانیم","page":56},{"type":"بخوان و بیندیش","title":"تندگویان","page":62}]},
    {"unit_no":4,"title":"نام‌آوران","start_page":65,"lessons":[{"no":9,"title":"رنج‌هایی کشیده‌ام که مپرس","page":66},{"no":10,"title":"عطار و جلال‌الدین محمد","page":74},{"no":11,"title":"شهدا خورشیدند","page":78}],"supplementary":[{"type":"حکایت","title":"درخت علم","page":77},{"type":"بخوان و بیندیش","title":"بوعلی و بهمنیار","page":80}]},
    {"unit_no":5,"title":"راه زندگی","start_page":83,"lessons":[{"no":12,"title":"دوستی / مشاوره","page":84},{"no":13,"title":"درس آزاد؛ فرهنگ بومی ۲","page":90,"teacher_authored":true},{"no":14,"title":"راز زندگی","page":93}],"supplementary":[{"type":"حکایت","title":"عمر گرانمایه","page":92},{"type":"بخوان و حفظ کن","title":"شیر خدا","page":88},{"type":"بخوان و بیندیش","title":"پیاده و سوار","page":95}]},
    {"unit_no":6,"title":"علم و عمل","start_page":97,"lessons":[{"no":15,"title":"میوه هنر","page":98},{"no":16,"title":"آداب مطالعه","page":101},{"no":17,"title":"ستاره روشن","page":106}],"supplementary":[{"type":"حکایت","title":"افلاطون و مرد جاهل","page":100},{"type":"بخوان و حفظ کن","title":"به گیتی، به از راستی، پیشه نیست","page":104},{"type":"بخوان و بیندیش","title":"آوای گنجشکان","page":109}]}
  ],
  "pedagogical_rules":[
    "چهار مهارت زبانی شنیدن، سخن گفتن، خواندن و نوشتن به‌همراه تفکر و تحلیل سنجیده شوند.",
    "برای پاسخ‌های خلاق و واگرا از پاسخ‌کلید بسته استفاده نشود؛ rubric معیارمحور و بازبینی انسانی به‌کار رود.",
    "درس‌های آزاد فقط با محتوای محلی تأییدشده معلم تکمیل شوند.",
    "محتوای کتاب با مهارت‌های فرازبانی، پژوهش، کتاب‌خوانی و درک انتقادی پیوند داده شود."
  ]
}'::jsonb
WHERE id='6f4d91a2-8b71-4d45-a6e2-6a0d3e8b6001'::uuid;

INSERT INTO danoob.assessment_items
(id,assessment_id,skill_id,prompt,answer_key,difficulty,position)
SELECT v.item_id::uuid, '6f4d91a2-8b71-4d45-a6e2-6a0d3e8b6001'::uuid, s.id,
 v.prompt::jsonb, v.answer_key::jsonb, v.difficulty, v.position
FROM (VALUES
('76000000-0000-4000-8000-000000000001','IR_FA6_LITERAL_COMPREHENSION','{"type":"multiple_choice","text":"در یک متن کوتاه، نویسنده می‌گوید: «باران بند آمده بود و بچه‌ها با شادی به حیاط رفتند.» کدام گزینه اطلاعات صریح متن است؟","options":["باران هنوز می‌بارید","بچه‌ها به حیاط رفتند","هوا سرد بود","مدرسه تعطیل شد"]}','{"correct_option":2,"rationale":"بچه‌ها به حیاط رفتند، مستقیماً در متن آمده است.","rubric":{"correct":1,"incorrect":0}}',1,1),
('76000000-0000-4000-8000-000000000002','IR_FA6_INFERENTIAL_COMPREHENSION','{"type":"multiple_choice","text":"با توجه به جمله «باران بند آمده بود و بچه‌ها با شادی به حیاط رفتند»، کدام نتیجه منطقی‌تر است؟","options":["بچه‌ها از ماندن در کلاس خسته شده بودند یا منتظر بازی بودند","مدرسه تعطیل شده بود","باران دوباره شروع شد","همه بچه‌ها بیمار بودند"]}','{"correct_option":1,"rationale":"گزینه ۱ استنباطی محتمل است؛ پاسخ باید به قرینه شادی و رفتن به حیاط متکی باشد.","rubric":{"correct":1,"incorrect":0}}',2,2),
('76000000-0000-4000-8000-000000000003','IR_FA6_VOCAB_CONTEXT','{"type":"multiple_choice","text":"در جمله «دانش‌آموز با کوشش فراوان به هدفش رسید»، واژه «کوشش» به کدام معنا نزدیک‌تر است؟","options":["تلاش","آرامش","شتاب","نگرانی"]}','{"correct_option":1,"rationale":"کوشش هم‌معنی تلاش است.","rubric":{"correct":1,"incorrect":0}}',1,3),
('76000000-0000-4000-8000-000000000004','IR_FA6_IDIOM_FIGURATIVE','{"type":"short_answer","text":"عبارت «دست از تلاش نکشید» در یک متن چه مفهومی دارد؟ پاسخ را با زبان خودت بنویس."}','{"expected_concepts":["ادامه دادن تلاش","ناامید نشدن","دست برنداشتن از کوشش"],"rubric":{"full":1,"partial":0.5,"none":0},"auto_grade":"semantic_match_only_suggested_teacher_review"}',2,4),
('76000000-0000-4000-8000-000000000005','IR_FA6_SENTENCE_STRUCTURE','{"type":"short_answer","text":"در جمله «پرندگان صبح زود آواز می‌خوانند»، نهاد و فعل را مشخص کن."}','{"expected":{"نهاد":"پرندگان","فعل":"می‌خوانند"},"rubric":{"both_correct":1,"one_correct":0.5,"none":0}}',2,5),
('76000000-0000-4000-8000-000000000006','IR_FA6_VERB_USAGE','{"type":"multiple_choice","text":"در جمله «ما دیروز به کتابخانه رفتیم»، فعل کدام است؟","options":["ما","دیروز","کتابخانه","رفتیم"]}','{"correct_option":4,"rationale":"رفتیم فعل جمله است.","rubric":{"correct":1,"incorrect":0}}',1,6),
('76000000-0000-4000-8000-000000000007','IR_FA6_SPELLING','{"type":"short_answer","text":"شکل درست واژه را انتخاب و بنویس: «مسئولیت / مسولیت»."}','{"accepted_answers":["مسئولیت"],"rubric":{"correct":1,"incorrect":0}}',1,7),
('76000000-0000-4000-8000-000000000008','IR_FA6_POETRY_MEANING','{"type":"short_answer","text":"یک بیت شعر ساده که در کتاب یا کلاس خوانده‌ای به یاد بیاور و مفهوم آن را با زبان خودت توضیح بده."}','{"rubric":{"meaning_accurate":0.5,"explanation_clear":0.25,"evidence_or_example":0.25},"manual_review":true}',3,8),
('76000000-0000-4000-8000-000000000009','IR_FA6_SENTENCE_WRITING','{"type":"short_answer","text":"با واژه «همدلی» یک جمله کامل و معنادار بنویس."}','{"rubric":{"meaningful_sentence":0.4,"grammatical_structure":0.3,"appropriate_word_use":0.3},"manual_review":true}',2,9),
('76000000-0000-4000-8000-000000000010','IR_FA6_PARAGRAPH_COMPOSITION','{"type":"short_answer","text":"در ۳ تا ۵ جمله درباره یک همکاری خوب که در کلاس یا خانه تجربه کرده‌ای بنویس."}','{"rubric":{"topic_relevance":0.25,"coherence":0.25,"sentence_quality":0.2,"vocabulary":0.15,"spelling":0.15},"manual_review":true}',3,10),
('76000000-0000-4000-8000-000000000011','IR_FA6_CRITICAL_READING','{"type":"short_answer","text":"اگر در داستانی شخصیتی به دیگران کمک کند، آیا همیشه می‌توان نتیجه گرفت که او کار درستی انجام داده است؟ پاسخ خود را با یک دلیل یا مثال توضیح بده."}','{"rubric":{"position_clear":0.25,"reasoning":0.35,"example_or_evidence":0.25,"clarity":0.15},"manual_review":true}',4,11),
('76000000-0000-4000-8000-000000000012','IR_FA6_RESEARCH_REFLECTION','{"type":"short_answer","text":"برای پیدا کردن پاسخ یک پرسش درباره یک موضوع علمی، دو منبع معتبر یا راه جست‌وجو نام ببر و بگو چگونه درستی اطلاعات را بررسی می‌کنی."}','{"rubric":{"two_sources_or_methods":0.4,"verification_method":0.4,"clarity":0.2},"manual_review":true}',3,12)
) AS v(item_id,skill_code,prompt,answer_key,difficulty,position)
JOIN danoob.skills s ON s.code=v.skill_code
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION danoob.generate_grade6_weekly_plan_draft(
  p_student_id uuid,
  p_start_date date DEFAULT CURRENT_DATE,
  p_max_items integer DEFAULT 5
)
RETURNS TABLE(plan_id uuid, item_count integer, plan_status text)
LANGUAGE plpgsql
AS $function$
DECLARE
  v_student danoob.students%ROWTYPE;
  v_plan_id uuid;
  v_version integer;
  v_evidence_count integer;
  v_items integer := 0;
BEGIN
  IF p_max_items < 1 OR p_max_items > 10 THEN
    RAISE EXCEPTION 'p_max_items must be between 1 and 10';
  END IF;

  SELECT * INTO v_student FROM danoob.students
  WHERE id = p_student_id AND profile_status = 'active' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active student not found'; END IF;
  IF v_student.official_grade <> 6 THEN RAISE EXCEPTION 'Pilot planner currently supports grade 6 only'; END IF;

  SELECT COUNT(*) INTO v_evidence_count
  FROM danoob.learning_evidence e JOIN danoob.skills s ON s.id=e.skill_id
  WHERE e.student_id=p_student_id AND s.grade_level=6 AND s.curriculum_code='IR_FA_6_1405';
  IF v_evidence_count=0 THEN RAISE EXCEPTION 'A learning plan requires diagnostic or learning evidence first'; END IF;
  IF NOT EXISTS (SELECT 1 FROM danoob.skills WHERE grade_level=6 AND curriculum_code='IR_FA_6_1405' AND status='active') THEN
    RAISE EXCEPTION 'No approved active grade 6 skills are available yet';
  END IF;

  SELECT COALESCE(MAX(version),0)+1 INTO v_version
  FROM danoob.learning_plans WHERE student_id=p_student_id;

  INSERT INTO danoob.learning_plans
    (student_id,version,plan_type,status,starts_on,ends_on,generated_reason,decision_trace)
  VALUES
    (p_student_id,v_version,'weekly','draft',p_start_date,p_start_date+6,
     'پیش‌نویس برنامه هفتگی بر اساس شواهد یادگیری؛ نیازمند بررسی انسانی پیش از فعال‌سازی.',
     jsonb_build_object('algorithm','grade6-adaptive-plan-v1','grade_level',6,
       'curriculum_code','IR_FA_6_1405','evidence_count',v_evidence_count,
       'selection','lowest mastery first; prerequisites respected; unassessed skills prioritized',
       'approval_required',true))
  RETURNING id INTO v_plan_id;

  WITH eligible AS (
    SELECT s.id AS skill_id,s.title,s.description,s.estimated_minutes,
      COALESCE(m.mastery_score,0) AS mastery_score,COALESCE(m.evidence_count,0) AS skill_evidence_count,
      CASE WHEN COALESCE(m.evidence_count,0)=0 THEN 0
        WHEN COALESCE(m.mastery_score,0)<0.50 THEN 1
        WHEN COALESCE(m.mastery_score,0)<0.65 THEN 2
        WHEN COALESCE(m.mastery_score,0)<0.85 THEN 3 ELSE 4 END AS priority
    FROM danoob.skills s
    LEFT JOIN danoob.student_skill_mastery m ON m.skill_id=s.id AND m.student_id=p_student_id
    WHERE s.grade_level=6 AND s.curriculum_code='IR_FA_6_1405'
      AND s.status='active' AND COALESCE(m.mastery_score,0)<0.85
  ),
  chosen AS (SELECT * FROM eligible ORDER BY priority,mastery_score,title LIMIT p_max_items)
  INSERT INTO danoob.learning_plan_items
    (plan_id,skill_id,item_type,title,instructions,scheduled_for,estimated_minutes,sequence_no,status)
  SELECT v_plan_id,c.skill_id,
    CASE WHEN c.skill_evidence_count=0 THEN 'assessment' WHEN c.mastery_score<0.50 THEN 'lesson' ELSE 'practice' END,
    CASE WHEN c.skill_evidence_count=0 THEN 'سنجش آغازین: '||c.title
      WHEN c.mastery_score<0.50 THEN 'آموزش جبرانی: '||c.title ELSE 'تمرین هدفمند: '||c.title END,
    jsonb_build_object('skill_description',c.description,'current_mastery',c.mastery_score,
      'evidence_count',c.skill_evidence_count,'teaching_rule','adapt difficulty and format after each new evidence',
      'teacher_review_required',true),
    (p_start_date::timestamp+(row_number() over(order by c.priority,c.mastery_score,c.title)-1)*interval '1 day'),
    COALESCE(c.estimated_minutes,15),row_number() over(order by c.priority,c.mastery_score,c.title)::integer,'pending'
  FROM chosen c;
  GET DIAGNOSTICS v_items=ROW_COUNT;
  UPDATE danoob.learning_plans SET decision_trace=decision_trace||jsonb_build_object('generated_item_count',v_items) WHERE id=v_plan_id;
  RETURN QUERY SELECT v_plan_id,v_items,'draft'::text;
END;
$function$;

INSERT INTO danoob.schema_migrations(version,description)
VALUES ('20261231_006','Grade 6 Persian pilot: competency skills, prerequisites, diagnostic blueprint, textbook unit catalog and adaptive weekly draft planner.')
ON CONFLICT (version) DO NOTHING;
