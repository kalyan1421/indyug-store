-- Mustard oil copy without "kachi ghani" (6 Dec 2026).
-- FSSAI allows "kachi ghani" on mustard oil only with a lab result of at least 0.20% AITC, which INDYUG
-- does not have yet. INDYUG oils are described as slow cold pressed. Matches src/data/catalog.seed.json.
-- Idempotent: only touches the mustard-oil row, and only while it still mentions "kachi".
update public.products
set
  method = case when method ilike '%kachi%' then 'Cold pressed' else method end,
  blurb = case when blurb ilike '%kachi%'
    then 'Sharp and pungent, the way good mustard oil should be. Winter''s oil for pickles and fish.'
    else blurb end,
  note = case when note ilike '%kachi%'
    then 'Heat it until it just smokes, then cool slightly before tempering.'
    else note end,
  uses = case when array_to_string(uses, '|') ilike '%kachi%'
    then array(select u from unnest(uses) with ordinality as t(u, i) where u not ilike '%kachi%' order by i)
    else uses end
where slug = 'mustard-oil'
  and (
    method ilike '%kachi%'
    or blurb ilike '%kachi%'
    or coalesce(note, '') ilike '%kachi%'
    or array_to_string(uses, '|') ilike '%kachi%'
  );
