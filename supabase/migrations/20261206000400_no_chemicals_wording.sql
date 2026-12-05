-- "No chemicals" / "chemical-free" wording is out under the FSSAI 2018 claims rules and the brand rule:
-- say what is actually left out (added heat, solvent, bleaching, deodorising). Idempotent text replace on
-- the November explainer post, English and Telugu.
update public.posts set
  summary    = replace(summary, 'without added heat or chemicals', 'without added heat or solvent'),
  body       = replace(replace(body, 'heat or chemicals', 'heat or solvent'), 'no chemicals', 'no solvent'),
  summary_te = replace(summary_te, 'రసాయనాలు', 'ద్రావకాలు'),
  body_te    = replace(replace(replace(body_te, 'రసాయనాలు', 'ద్రావకాలు'), 'ఏ రసాయనం లేకుండా', 'ఏ ద్రావకం లేకుండా'), 'రసాయనంలో', 'ద్రావకంలో')
where slug = 'what-is-cold-pressed'
  and (summary ilike '%chemical%' or body ilike '%chemical%' or summary_te like '%రసాయన%' or body_te like '%రసాయన%');
