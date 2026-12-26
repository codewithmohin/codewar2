UPDATE public.problem_tests t
SET expected = '2 3'
FROM public.problems p
WHERE t.problem_id = p.id
  AND p.slug = 'two-sum'
  AND t.test_order = 2;
