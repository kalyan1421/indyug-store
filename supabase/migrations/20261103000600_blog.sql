-- Blog for SEO (decided 2026-11-02): posts written in the admin (Admin → Blog), English with optional Telugu.
-- body / body_te: plain text with light formatting (blank line = paragraph, "## " heading, "- " list, **bold**,
-- [text](https://…)), rendered by src/lib/markdown.tsx without raw HTML. The three Oil guide articles move here;
-- /guide/<slug> redirects to /blog/<slug> (next.config.ts).

create table public.posts (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(btrim(title)) between 3 and 120),
  title_te text,
  summary text not null default '' check (length(summary) <= 300),
  summary_te text,
  body text not null default '',
  body_te text,
  cover_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);
create index posts_published_idx on public.posts (published_at desc) where status = 'published';
create trigger posts_updated before update on public.posts for each row execute function public.set_updated_at();

alter table public.posts enable row level security;

-- The public sees published posts whose date has come (so a post can be scheduled); the team sees everything.
create policy "read published posts" on public.posts for select to anon, authenticated
  using ((status = 'published' and published_at <= now()) or public.has_role('owner', 'staff'));
create policy "team writes posts" on public.posts for all to authenticated
  using (public.has_role('owner', 'staff')) with check (public.has_role('owner', 'staff'));

insert into public.posts (slug, title, title_te, summary, summary_te, body, body_te, status, published_at) values ('what-is-cold-pressed', 'What does cold pressed really mean?', 'గానుగ (కోల్డ్ ప్రెస్డ్) నూనె అంటే నిజంగా ఏంటి?', 'Cold pressed oil is pressed from the seed without added heat or chemicals, staying below about 50 °C.', 'కోల్డ్ ప్రెస్డ్ నూనెను బయటి వేడి, రసాయనాలు లేకుండా, సుమారు 50 °C లోపే విత్తనం నుంచి ఆడిస్తారు.', 'Cold pressed means the oil is squeezed out of the seed mechanically, with no added heat and no solvent. The press creates some friction, so the seed warms a little, but a slow press keeps it below about 50 °C.

Wood pressed is a kind of cold pressing. The ganuga, or ghani, is a wooden mortar and pestle that turns slowly. A steel expeller can also cold press if it is run slowly and kept cool.

Refined oil starts the same way, but the leftover cake is soaked in a solvent to pull out the last of the oil. The oil is then bleached and deodorised at high heat. It keeps longer on a shelf and has almost no smell.

Cold pressed oil keeps the colour and smell of its seed. It costs more because a slow press gets less oil out of every kilo of seed.', 'కోల్డ్ ప్రెస్డ్ అంటే విత్తనం నుంచి నూనెను యంత్రంతో పిండి తీయడం, బయటి వేడి లేకుండా, ఏ రసాయనం లేకుండా. ఆడించేటప్పుడు రాపిడి వల్ల విత్తనం కొంచెం వేడెక్కుతుంది, కానీ నెమ్మదిగా ఆడిస్తే 50 °C లోపే ఉంటుంది.

గానుగ నూనె కూడా ఒక రకమైన కోల్డ్ ప్రెస్సింగే. గానుగ, లేదా ఘానీ, నెమ్మదిగా తిరిగే చెక్క రోలు, రోకలి. స్టీల్ ఎక్స్‌పెల్లర్‌ను కూడా నెమ్మదిగా, చల్లగా నడిపితే అది కూడా కోల్డ్ ప్రెస్ చేయగలదు.

రిఫైన్డ్ నూనె కూడా ఇలాగే మొదలవుతుంది, కానీ మిగిలిన పిండిని రసాయనంలో నానబెట్టి చివరి నూనె చుక్క వరకు తీస్తారు. తర్వాత ఎక్కువ వేడిలో బ్లీచ్ చేసి, వాసన తీసేస్తారు. అది షెల్ఫ్ మీద ఎక్కువ రోజులు ఉంటుంది, దాదాపు వాసనే ఉండదు.

గానుగ నూనెకు దాని విత్తనం రంగు, వాసన అలాగే ఉంటాయి. నెమ్మదిగా ఆడిస్తే ప్రతి కిలో విత్తనానికి తక్కువ నూనె వస్తుంది, అందుకే ధర ఎక్కువ.', 'published', '2026-11-01 09:00+05:30');
insert into public.posts (slug, title, title_te, summary, summary_te, body, body_te, status, published_at) values ('rotate-the-seed', 'Rotate the seed: why one oil isn''t enough', 'విత్తనం మార్చండి: ఒక్క నూనె ఎందుకు సరిపోదు', 'Switch to a different oil each month instead of using one forever, so your kitchen gets different fats and flavours.', 'ఎప్పుడూ ఒకే నూనె వాడకుండా ప్రతి నెలా వేరే నూనెకు మారండి, అప్పుడు మీ వంటింటికి వేర్వేరు కొవ్వులు, రుచులు అందుతాయి.', 'Every seed gives a different mix of fats. Groundnut and sesame oil are rich in monounsaturated and polyunsaturated fats in different proportions; mustard oil brings its own; coconut oil is mostly saturated.

Satish''s advice is simple: rotate the seed, not the brand. Use one oil for a month, then switch to another seed. A simple plan: groundnut in the first month, safflower in the second, sesame in the third, mustard in the fourth.

Rotating also keeps food interesting. Pickles taste different in sesame oil; fish curry wants mustard; everyday tadka is happiest in groundnut.

Smaller packs make this easy. Try 500 ml of a new oil before you commit to a 5 L tin.', 'ప్రతి విత్తనంలో కొవ్వుల మిశ్రమం వేరుగా ఉంటుంది. వేరుశెనగ, నువ్వుల నూనెల్లో మోనోఅన్‌శాచ్యురేటెడ్, పాలీఅన్‌శాచ్యురేటెడ్ కొవ్వులు వేర్వేరు నిష్పత్తుల్లో ఉంటాయి; ఆవ నూనెకి దాని ప్రత్యేకత ఉంది; కొబ్బరి నూనెలో ఎక్కువగా శాచ్యురేటెడ్ కొవ్వు ఉంటుంది.

సతీష్ గారి సలహా సింపుల్: బ్రాండ్ కాదు, విత్తనం మార్చండి. ఒక నెల ఒక నూనె వాడి, తర్వాత వేరే విత్తనానికి మారండి. ఒక సులువైన ప్లాన్: మొదటి నెల వేరుశెనగ, రెండో నెల కుసుమ, మూడో నెల నువ్వులు, నాలుగో నెల ఆవ.

మార్చి వాడితే వంట కూడా ఆసక్తిగా ఉంటుంది. నువ్వుల నూనెలో పచ్చళ్లకు వేరే రుచి వస్తుంది; చేపల పులుసుకు ఆవ నూనె కావాలి; రోజువారీ తాలింపుకు వేరుశెనగ నూనే బాగుంటుంది.

చిన్న ప్యాక్‌లతో ఇది సులువు. 5 L టిన్ కొనే ముందు కొత్త నూనె 500 ml ట్రై చేయండి.', 'published', '2026-11-01 09:00+05:30');
insert into public.posts (slug, title, title_te, summary, summary_te, body, body_te, status, published_at) values ('which-oil-for-deepam', 'Which oil for the Karthika deepam?', 'కార్తీక దీపానికి ఏ నూనె?', 'Sesame oil is the traditional choice for deepam lamps; it burns steadily with little smoke.', 'దీపాలకు నువ్వుల నూనె సంప్రదాయ ఎంపిక; తక్కువ పొగతో స్థిరంగా వెలుగుతుంది.', 'Karthika masam is when many Telugu families light a deepam every evening. Sesame oil (nuvvula nune) is the traditional choice. It burns steadily and gives a clear flame.

Use a cotton wick and fill the lamp about two-thirds. A 200 ml bottle lights a small diya every evening for about a week; for the full month, a 1 L bottle is enough for most homes.

For Karthika Pournami, many families light 365 wicks. Plan for 300 to 500 ml for that night alone.

Keep cooking oil and lamp oil separate, and store both away from heat.', 'కార్తీక మాసంలో చాలా తెలుగు కుటుంబాలు ప్రతి సాయంత్రం దీపం వెలిగిస్తాయి. నువ్వుల నూనె సంప్రదాయ ఎంపిక. ఇది స్థిరంగా వెలుగుతుంది, మంట స్పష్టంగా ఉంటుంది.

పత్తి వత్తి వాడి, ప్రమిదను మూడింట రెండు వంతుల వరకు నింపండి. 200 ml బాటిల్‌తో ఒక చిన్న ప్రమిదను సుమారు వారం రోజులు ప్రతి సాయంత్రం వెలిగించవచ్చు; నెల మొత్తానికి చాలా ఇళ్లకు 1 L బాటిల్ సరిపోతుంది.

కార్తీక పౌర్ణమికి చాలా కుటుంబాలు 365 వత్తులు వెలిగిస్తాయి. ఆ ఒక్క రాత్రికే 300 నుంచి 500 ml అనుకోండి.

వంట నూనె, దీపం నూనె వేరువేరుగా ఉంచండి, రెండింటినీ వేడికి దూరంగా పెట్టండి.', 'published', '2026-11-01 09:00+05:30');
