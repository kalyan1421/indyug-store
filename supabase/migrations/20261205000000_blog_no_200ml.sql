-- There is no 200 ml pack (4 Dec 2026). The deepam post still named one; point it at 500 ml,
-- matching the fallback copy in src/lib/content.ts.
update public.posts
set body = replace(body,
      'A 200 ml bottle lights a small diya every evening for about a week',
      'A 500 ml bottle lights a small diya every evening for about two weeks'),
    body_te = replace(body_te,
      '200 ml బాటిల్‌తో ఒక చిన్న ప్రమిదను సుమారు వారం రోజులు',
      '500 ml బాటిల్‌తో ఒక చిన్న ప్రమిదను సుమారు రెండు వారాలు')
where slug = 'which-oil-for-deepam';
