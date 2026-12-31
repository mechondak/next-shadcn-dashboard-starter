-- Grade 6 pilot: make the existing prerequisite and calendar guarantees real.
-- Preserves the draft-only review gate; does not activate any skills or students.
CREATE OR REPLACE FUNCTION danoob.generate_grade6_weekly_plan_draft(p_student_id uuid, p_start_date date DEFAULT CURRENT_DATE, p_max_items integer DEFAULT 5)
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
  IF p_max_items IS NULL OR p_max_items < 1 OR p_max_items > 10 OR p_start_date IS NULL THEN
    RAISE EXCEPTION 'A start date is required and p_max_items must be between 1 and 10';
  END IF;

  SELECT * INTO v_student
  FROM danoob.students
  WHERE id = p_student_id AND profile_status = 'active'
  FOR UPDATE; -- serialize per-student plan version allocation

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active student not found';
  END IF;

  IF v_student.official_grade <> 6 THEN
    RAISE EXCEPTION 'Pilot planner currently supports grade 6 only';
  END IF;

  SELECT COUNT(*) INTO v_evidence_count
  FROM danoob.learning_evidence e
  JOIN danoob.skills s ON s.id = e.skill_id
  WHERE e.student_id = p_student_id
    AND s.grade_level = 6
    AND s.curriculum_code = 'IR_FA_6_1405';

  IF v_evidence_count = 0 THEN
    RAISE EXCEPTION 'A learning plan requires diagnostic or learning evidence first';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM danoob.skills
    WHERE grade_level = 6 AND curriculum_code = 'IR_FA_6_1405' AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'No approved active grade 6 skills are available yet';
  END IF;

  SELECT COALESCE(MAX(version),0)+1 INTO v_version
  FROM danoob.learning_plans
  WHERE student_id = p_student_id;

  INSERT INTO danoob.learning_plans
    (student_id,version,plan_type,status,starts_on,ends_on,generated_reason,decision_trace)
  VALUES
    (p_student_id,v_version,'weekly','draft',p_start_date,p_start_date+6,
     'پیش‌نویس برنامه هفتگی بر اساس شواهد یادگیری؛ نیازمند بررسی انسانی پیش از فعال‌سازی.',
     jsonb_build_object(
       'algorithm','grade6-adaptive-plan-v2',
       'grade_level',6,
       'curriculum_code','IR_FA_6_1405',
       'evidence_count',v_evidence_count,
       'selection','unassessed first; then lowest mastery; block skills whose prerequisites are not demonstrated',
       'timezone','Asia/Tehran',
       'approval_required',true
     ))
  RETURNING id INTO v_plan_id;

  WITH eligible AS (
    SELECT s.id AS skill_id, s.title, s.description, s.estimated_minutes,
           COALESCE(m.mastery_score,0) AS mastery_score,
           COALESCE(m.evidence_count,0) AS skill_evidence_count,
           CASE
             WHEN COALESCE(m.evidence_count,0)=0 THEN 0
             WHEN COALESCE(m.mastery_score,0)<0.50 THEN 1
             WHEN COALESCE(m.mastery_score,0)<0.65 THEN 2
             WHEN COALESCE(m.mastery_score,0)<0.85 THEN 3
             ELSE 4
           END AS priority
    FROM danoob.skills s
    LEFT JOIN danoob.student_skill_mastery m
      ON m.skill_id=s.id AND m.student_id=p_student_id
    WHERE s.grade_level=6
      AND s.curriculum_code='IR_FA_6_1405'
      AND s.status='active'
      AND COALESCE(m.mastery_score,0)<0.85
      AND NOT EXISTS (
        SELECT 1 FROM danoob.skill_prerequisites pr
        JOIN danoob.skills prerequisite ON prerequisite.id = pr.prerequisite_skill_id
        LEFT JOIN danoob.student_skill_mastery pm
          ON pm.skill_id = pr.prerequisite_skill_id AND pm.student_id = p_student_id
        WHERE pr.skill_id = s.id
          AND (prerequisite.status <> 'active' OR COALESCE(pm.evidence_count,0) < 1
            OR COALESCE(pm.mastery_score,0) < pr.required_mastery)
      )
  ),
  chosen AS (
    SELECT * FROM eligible
    ORDER BY priority, mastery_score, title, skill_id
    LIMIT p_max_items
  )
  INSERT INTO danoob.learning_plan_items
    (plan_id,skill_id,item_type,title,instructions,scheduled_for,estimated_minutes,sequence_no,status)
  SELECT
    v_plan_id,
    c.skill_id,
    CASE
      WHEN c.skill_evidence_count=0 THEN 'assessment'
      WHEN c.mastery_score<0.50 THEN 'lesson'
      ELSE 'practice'
    END,
    CASE
      WHEN c.skill_evidence_count=0 THEN 'سنجش آغازین: '||c.title
      WHEN c.mastery_score<0.50 THEN 'آموزش جبرانی: '||c.title
      ELSE 'تمرین هدفمند: '||c.title
    END,
    jsonb_build_object(
      'skill_description',c.description,
      'current_mastery',c.mastery_score,
      'evidence_count',c.skill_evidence_count,
      'teaching_rule','adapt difficulty and format after each new evidence',
      'teacher_review_required',true
    ),
    ((p_start_date::timestamp + floor((row_number() over(order by c.priority,c.mastery_score,c.title,c.skill_id)-1) * 7.0 / GREATEST(count(*) OVER (),7)) * interval '1 day') AT TIME ZONE 'Asia/Tehran'),
    COALESCE(c.estimated_minutes,15),
    row_number() over(order by c.priority,c.mastery_score,c.title,c.skill_id)::integer,
    'pending'
  FROM chosen c;

  GET DIAGNOSTICS v_items = ROW_COUNT;
  IF v_items = 0 THEN
    RAISE EXCEPTION 'No eligible learning items: skills are mastered or their prerequisites are not yet demonstrated';
  END IF;

  UPDATE danoob.learning_plans
  SET decision_trace = decision_trace || jsonb_build_object('generated_item_count',v_items)
  WHERE id=v_plan_id;

  RETURN QUERY SELECT v_plan_id,v_items,'draft'::text;
END;
$function$

INSERT INTO danoob.schema_migrations(version,description)
VALUES ('20270101_008','Grade 6 planner prerequisite and calendar correctness')
ON CONFLICT (version) DO NOTHING;
