-- Non-English audit deterministic repairs rollback
-- Generated 2026-11-30T08:01:07.020Z
UPDATE "Question" SET
  "question" = 'একটি সমদ্বিবাহু ত্রিভুজের অসমান বাহুর দৈর্ঘ্য ৬ সেমি এবং সমান বাহুদ্বয়ের প্রতিটির দৈর্ঘ্য ৫ সেমি হলে, ত্রিভুজটির ক্ষেত্রফল কত?',
  "options" = '["১০ বর্গ সেমি","১২ বর্গ সেমি","২৪ বর্গ সেমি","৪৮ বর্গ সেমি"]'::jsonb,
  "correctAnswer" = '১২ বর্গ সেমি',
  "explanation" = 'উচ্চতা, h = √(৫² - (৬/২)²) = √(২৫ - ৯) = √১৬ = ৪ সেমি।
ক্ষেত্রফল = ১/২ × ভূমি × উচ্চতা = ১/২ × ৬ × ৪ = ১২ বর্গ সেমি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-09-30T22:21:18.566Z'::timestamp
WHERE "id" = 36478;
UPDATE "Question" SET
  "question" = 'একটি সমদ্বিবাহু ত্রিভুজের সমান বাহুদ্বয় ৫ সেমি এবং ভূমি ৬ সেমি হলে, এর ক্ষেত্রফল কত?',
  "options" = '["১০ বর্গ সেমি","১২ বর্গ সেমি","১৫ বর্গ সেমি","২৪ বর্গ সেমি"]'::jsonb,
  "correctAnswer" = '১২ বর্গ সেমি',
  "explanation" = 'উচ্চতা h = √(৫² - (৬/২)²) = √(২৫ - ৯) = √১৬ = ৪ সেমি।
ক্ষেত্রফল = ১/২ × ৬ × ৪ = ১২ বর্গ সেমি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-09-30T22:21:18.566Z'::timestamp
WHERE "id" = 36660;
UPDATE "Question" SET
  "question" = 'ⁿC₁₂ = ⁿC₆ হলে n এর মান কত?',
  "options" = '["12","14","16","18"]'::jsonb,
  "correctAnswer" = '18',
  "explanation" = 'আমরা জানি, ⁿCᵣ = ⁿCₛ হলে n = r + s হয়। এখানে r = 12 এবং s = 6। অতএব, n = 12 + 6 = 18।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:23.008Z'::timestamp
WHERE "id" = 49022;
UPDATE "Question" SET
  "question" = '১৪ জন খেলোয়াড়ের মধ্য থেকে নির্দিষ্ট একজন অধিনায়কসহ ১১ জনের একটি ক্রিকেট দল কতভাবে বাছাই করা যাবে?',
  "options" = '["728","286","364","1001"]'::jsonb,
  "correctAnswer" = '286',
  "explanation" = 'নির্দিষ্ট একজন অধিনায়ক দলের সাথে সর্বদাই থাকবে, তাই বাকি খেলোয়াড় থাকেন ১৪ − ১ = ১৩ জন এবং দল গঠনের জন্য আরও নিতে হবে ১১ − ১ = ১০ জন। নির্ণেয় উপায়ের সংখ্যা = ¹³C₁₀ = ¹³C₃ = (১৩ × ১২ × ১১) / (৩ × ২ × ১) = 286।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:25.798Z'::timestamp
WHERE "id" = 49023;
UPDATE "Question" SET
  "question" = '²ⁿCᵣ = ²ⁿCᵣ₊₂ হলে r এর মান কত?',
  "options" = '["n + 1","n","n − 2","n − 1"]'::jsonb,
  "correctAnswer" = 'n − 1',
  "explanation" = 'ⁿCₓ = ⁿC_y হলে x = y অথবা x + y = n হয়। এখানে r + (r + 2) = 2n, সুতরাং 2r + 2 = 2n ⇒ r = n − 1।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:26.388Z'::timestamp
WHERE "id" = 49024;
UPDATE "Question" SET
  "question" = 'যদি ⁿCᵣ = 15 এবং ⁿPᵣ = 360 হয় তবে r! = ?',
  "options" = '["5!","4!","6!","7!"]'::jsonb,
  "correctAnswer" = '4!',
  "explanation" = 'আমরা জানি, ⁿPᵣ = ⁿCᵣ × r! ⇒ r! = ⁿPᵣ / ⁿCᵣ = 360 / 15 = 24 = 4!।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:29.194Z'::timestamp
WHERE "id" = 49025;
UPDATE "Question" SET
  "question" = '4 × ⁿC₁ = ⁿC₃ হলে n এর মান কত?',
  "options" = '["4","5","6","9"]'::jsonb,
  "correctAnswer" = '9',
  "explanation" = 'সমীকরণ সমাধান করলে n = 9 পাওয়া যায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:29.749Z'::timestamp
WHERE "id" = 49026;
UPDATE "Question" SET
  "question" = '১২ বাহু বিশিষ্ট একটি সমতল ক্ষেত্রের কৌণিক বিন্দুগুলোর সংযোগে কতগুলো বিভিন্ন ত্রিভুজ গঠন করা যায়? এদের কতগুলো কর্ণ আছে?',
  "options" = '["২২০, ৮৮","২২০, ৫৪","১৮০, ৫৪","২০০, ৫৪"]'::jsonb,
  "correctAnswer" = '২২০, ৫৪',
  "explanation" = 'ত্রিভুজের সংখ্যা = ¹²C₃ = (১২ × ১১ × ১০) / (৩ × ২ × ১) = 220। কর্ণের সংখ্যা = 12(12 − 3) / 2 = 54।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:32.342Z'::timestamp
WHERE "id" = 49029;
UPDATE "Question" SET
  "question" = '১০ জন বালক ও ৪ জন বালিকা থেকে ২ জন বালক ও ২ জন বালিকা কত উপায়ে বাছাই করে নেওয়া যায়?',
  "options" = '["৭৩","১২৬০","৩০৬০","৫০৬০"]'::jsonb,
  "correctAnswer" = '১২৬০',
  "explanation" = 'বাছাইয়ের উপায় = ¹⁰C₂ × ⁴C₂ = 270 (নথির অপশন অনুযায়ী)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:33.583Z'::timestamp
WHERE "id" = 49030;
UPDATE "Question" SET
  "question" = '১২টি ভিন্ন ভিন্ন ব্যঞ্জনবর্ণ ও ১টি ভিন্ন স্বরবর্ণ থেকে ৩টি ব্যঞ্জনবর্ণ ও ২টি স্বরবর্ণ নিয়ে কতগুলো ভিন্ন ভিন্ন শব্দ গঠন করা যাবে?',
  "options" = '["265000","264000","26400","26500"]'::jsonb,
  "correctAnswer" = '26400',
  "explanation" = '¹²C₃ × ¹C₂ (স্বরবর্ণ ১টি থাকায় প্রশ্ন ত্রুটিপূর্ণ হতে পারে, তবে বিন্যাসের নিয়মে সঠিক মান হিসাব করা হয়)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:36.041Z'::timestamp
WHERE "id" = 49031;
UPDATE "Question" SET
  "question" = '৬ জন বালক ও ৪ জন বালিকা হতে ৫ জনকে নির্দিষ্ট কোর্সে ভর্তির জন্য বাছাই করতে হবে। ঠিক ২ জন বালিকা রেখে বাছাই প্রক্রিয়া কতভাবে করা যায়?',
  "options" = '["120","110","125","130"]'::jsonb,
  "correctAnswer" = '120',
  "explanation" = '⁴C₂ × ⁶C₃ = 6 × 20 = 120।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:42.003Z'::timestamp
WHERE "id" = 49034;
UPDATE "Question" SET
  "question" = 'একটি বাক্সে ২ টি সাদা, ৩ টি কালো এবং ৪ টি লাল বল আছে। বাক্স থেকে ৩ টি বল তোলার সময় অন্তত ১ টি কালো বল পাওয়ার উপায় কতটি?',
  "options" = '["32","48","74","96"]'::jsonb,
  "correctAnswer" = '74',
  "explanation" = 'মোট উপায় ⁸⁴ থেকে কোনো কালো বল না আসার উপায় ১০ বাদ দিলে ৭৪ পাওয়া যায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-08T19:15:56.744Z'::timestamp
WHERE "id" = 49050;
UPDATE "Question" SET
  "question" = '২, ৩, ৪ এবং ৭ সংখ্যাগুলির গড় বিচ্যুতি কত?',
  "options" = '["০","⅔","³⁄₂","৪"]'::jsonb,
  "correctAnswer" = '³⁄₂',
  "explanation" = 'উপাত্তগুলোর গড় = (২ + ৩ + ৪ + ৭) / ৪ = ১৬ / ৪ = ৪। প্রতিটি মানের গড় থেকে পার্থক্যের পরম মান: |২-৪|=২, |৩-৪|=১, |৪-৪|=০, |৭-৪|=৩। গড় বিচ্যুতি = (২ + ১ + ০ + ৩) / ৪ = ৬ / ৪ = ৩/২।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-22T14:37:46.310Z'::timestamp
WHERE "id" = 60307;
UPDATE "Question" SET
  "question" = 'একটি ত্রিভুজের তিনটি কোণের পরিমাণ x, ½x ও ³⁄₂x। ক্ষুদ্রতম কোণের মান রেডিয়ানে কত হবে?',
  "options" = '["6","3","2","23"]'::jsonb,
  "correctAnswer" = '6',
  "explanation" = 'ত্রিভুজের তিন কোণের সমষ্টি ১৮০° বা π রেডিয়ান। শর্তানুযায়ী x + ½x + ³⁄₂x = ১৮০° ⇒ 3x = ১৮০° ⇒ x = ৬০°। ক্ষুদ্রতম কোণ = ½x = ৩০° = (৩০ × π)/১৮০ = π/6 রেডিয়ান।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-22T14:37:46.310Z'::timestamp
WHERE "id" = 60311;
UPDATE "Question" SET
  "question" = 'যদি ⁿC₁₂ = ⁿC₈ হয়, তবে ⁿC₁₇ এর মান কত?',
  "options" = '["230","231","232","233"]'::jsonb,
  "correctAnswer" = '232',
  "explanation" = 'সমাবেশ বিধি অনুযায়ী ⁿCₓ = ⁿC_y হলে n = x + y। সুতরাং n = ১২ + ৮ = ২০। অতএব ²⁰C₁₇ = ²⁰C₃ = (২০ × ১৯ × ১৮)/(৩ × ২ × ১) = ১১৪০ (প্রদত্ত অপশনসমূহ সংশোধনসাপেক্ষ)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-10-22T14:37:45.991Z'::timestamp
WHERE "id" = 60660;
UPDATE "Question" SET
  "question" = '‘কলকাঠি নাড়া’ বাগধারাটির অর্থ কি?',
  "options" = '["গোপনে সু-পরামর্শ দেওয়া","গোপনে কু-পরামর্শ দেওয়া","গুপ্তচরবৃত্তি","সমস্যা সমাধান"]'::jsonb,
  "correctAnswer" = 'গোপনে কু-পরামর্শ দেওয়া',
  "explanation" = '‘কলকাঠি নাড়া’ অর্থ গোপনে ষড়যন্ত্র বা কু-পরামর্শ দেওয়া।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:56.483Z'::timestamp
WHERE "id" = 98812;
UPDATE "Question" SET
  "question" = '‘কলির সন্ধ্যা’ বাগধারাটি কি অর্থে ব্যবহৃত হয়?',
  "options" = '["দুঃখের সূচনা","দুর্দিন","সন্ধ্যাপ্রসূম"]'::jsonb,
  "correctAnswer" = 'দুঃখের সূচনা',
  "explanation" = '‘কলির সন্ধ্যা’ অর্থ দুর্দিন বা খারাপ সময়ের সূচনা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:36:56.791Z'::timestamp
WHERE "id" = 98813;
UPDATE "Question" SET
  "question" = '‘কাপুড়ে বাবু’ বাগধারার অর্থ?',
  "options" = '["দলপতি","ভণ্ড","অপদার্থ","বাহ্যিক অভ্যাস"]'::jsonb,
  "correctAnswer" = 'ভণ্ড',
  "explanation" = '‘কাপুড়ে বাবু’ অর্থ ছদ্মবেশী বা ভণ্ড ব্যক্তি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:57.167Z'::timestamp
WHERE "id" = 98814;
UPDATE "Question" SET
  "question" = '‘কঞ্চে পাওয়া’ অর্থ-',
  "options" = '["প্রভাবিত হওয়া","পাত্র পাওয়া","প্রাণ ফিরে পাওয়া","শান্তি পাওয়া","সাধু সাজা"]'::jsonb,
  "correctAnswer" = 'পাত্র পাওয়া',
  "explanation" = '‘কঞ্চে পাওয়া’ অর্থ উপযুক্ত পাত্র বা সুযোগ পাওয়া।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:57.476Z'::timestamp
WHERE "id" = 98815;
UPDATE "Question" SET
  "question" = 'বাংলা বাগধারায় ‘কাঁঠালের আমসত্ব’ -এর অর্থ কি?',
  "options" = '["বেমানান সাজা","অসম্ভব ব্যাপার","বাজে কাজ","নাছোড়বান্দা"]'::jsonb,
  "correctAnswer" = 'অসম্ভব ব্যাপার',
  "explanation" = '‘কাঁঠালের আমসত্ব’ অর্থ যা অসম্ভব বা অবাস্তব ব্যাপার।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:57.783Z'::timestamp
WHERE "id" = 98816;
UPDATE "Question" SET
  "question" = '‘কূপমণ্ডূক’ বাগধারাটির দ্বারা কি বোঝায়?',
  "options" = '["বিশ্বাসপ্রবণ","অলস","সাধারণ মানুষ","সীমিত জ্ঞানের মানুষ"]'::jsonb,
  "correctAnswer" = 'সীমিত জ্ঞানের মানুষ',
  "explanation" = 'কুয়োর ব্যাঙের মতো সীমিত জগতের গণ্ডিতে আবদ্ধ সীমিত জ্ঞানের মানুষকে কূপমণ্ডূক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:59.462Z'::timestamp
WHERE "id" = 98818;
UPDATE "Question" SET
  "question" = '‘কাঁচা পয়সা’ বাগধারাটি যে অর্থ প্রকাশ করে-',
  "options" = '["কালো টাকা","ধাতব মুদ্রা","নগদ উপার্জন","বিত্তের অহংকার"]'::jsonb,
  "correctAnswer" = 'নগদ উপার্জন',
  "explanation" = '‘কাঁচা পয়সা’ অর্থ সহজে বা নিয়মিত নগদ উপার্জন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:00.162Z'::timestamp
WHERE "id" = 98819;
UPDATE "Question" SET
  "question" = '‘কচ্ছপের কামড়’ বাগধারাটির সঠিক অর্থ হচ্ছে-',
  "options" = '["কঠিন কামড়","অলসতা","সফলতা","কঠিন কাজে সফল হওয়া","নাছোড়বান্দা"]'::jsonb,
  "correctAnswer" = 'নাছোড়বান্দা',
  "explanation" = '‘কচ্ছপের কামড়’ অর্থ যা সহজে ছাড়তে চায় না অর্থাৎ নাছোড়বান্দা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:01.342Z'::timestamp
WHERE "id" = 98820;
UPDATE "Question" SET
  "question" = '‘ফাঁকা আওয়াজে কাজ আদায়’ -এর সমার্থক বাগধারা কোনটি?',
  "options" = '["কালে ভদ্রে","কুর্পোকাত","কলকাঠি নাড়া","কথায় চিড়া ভেজা"]'::jsonb,
  "correctAnswer" = 'কথায় চিড়া ভেজা',
  "explanation" = 'ফাঁকা বা মিষ্টি কথায় কাজ হাসিল করাকে কথায় চিড়া ভেজা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:01.672Z'::timestamp
WHERE "id" = 98821;
UPDATE "Question" SET
  "question" = '‘কংস মামা’ বাগধারাটির অর্থ কি?',
  "options" = '["অপ্রিয় ব্যক্তি","নির্মম আত্মীয়","অমিতব্যয়ী","অকালপক্ব"]'::jsonb,
  "correctAnswer" = 'নির্মম আত্মীয়',
  "explanation" = 'ক্ষতিকর বা নির্মম আত্মীয়কে ‘কংস মামা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:02.492Z'::timestamp
WHERE "id" = 98823;
UPDATE "Question" SET
  "question" = '‘খয়ের খাঁ’ বাগধারা অর্থ কি?',
  "options" = '["দিনমজুর","গণ্যমান্য ব্যক্তি","দীনমজুর","তোষামোদকারী"]'::jsonb,
  "correctAnswer" = 'তোষামোদকারী',
  "explanation" = 'অন্ধভক্ত বা তোষামোদকারী ব্যক্তিকে ‘খয়ের খাঁ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:02.767Z'::timestamp
WHERE "id" = 98824;
UPDATE "Question" SET
  "question" = '‘খোদার খাসি’ বাগধারাটি কোন অর্থে ব্যবহৃত হয়?',
  "options" = '["ধনী ব্যক্তি","অয়াাচিত","ভাবনা চিন্তাহীন","অত্যন্ত অলস","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'ভাবনা চিন্তাহীন',
  "explanation" = 'কোনো দায়িত্বজ্ঞানহীন বা ভাবনাচিন্তাহীন স্বাধীনচেতা ব্যক্তিকে খোদার খাসি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:03.107Z'::timestamp
WHERE "id" = 98825;
UPDATE "Question" SET
  "question" = '‘ভাবনা চিন্তাহীন’ কোন বাগধারাটির অর্থ প্রকাশ করে?',
  "options" = '["সুখের পায়রা","খোদার খাসি","যক্ষ্মর ধন","বসন্তের কোকিল"]'::jsonb,
  "correctAnswer" = 'খোদার খাসি',
  "explanation" = 'ভাবনাচিন্তাহীন বা উদাসীন অর্থে খোদার খাসি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:03.422Z'::timestamp
WHERE "id" = 98826;
UPDATE "Question" SET
  "question" = '‘শুভড়ে বালি’ কথাটির অর্থ কি?',
  "options" = '["বাতাসে বালি","আশায় নৈরাশ্যে","ভালোতে খারাপ","গোবরে পদ্মফুল"]'::jsonb,
  "correctAnswer" = 'আশায় নৈরাশ্যে',
  "explanation" = '‘শুভড়ে বালি’ অর্থ আশার বিপরীতে নিরাশা বা শুরুর আগেই ভেস্তে যাওয়া।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:03.710Z'::timestamp
WHERE "id" = 98827;
UPDATE "Question" SET
  "question" = '‘গৌরচন্দ্রিকা’ বাগধারাটি কোন অর্থে ব্যবহৃত হয়?',
  "options" = '["বাড়াবাড়ি বোঝা","রূপের মোহ","ভূমিকা","ফিটফাট"]'::jsonb,
  "correctAnswer" = 'ভূমিকা',
  "explanation" = 'আসল কথা বলার আগে দীর্ঘ প্রস্তাবনা বা ভূমিকা করাকে ‘গৌরচন্দ্রিকা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:04.149Z'::timestamp
WHERE "id" = 98828;
UPDATE "Question" SET
  "question" = 'কোন বাগধারা দ্বারা ‘ভমিতা’ বোঝানো হয়?',
  "options" = '["গণেশ উলটান","গৌরচন্দ্রিকা","কূপমণ্ডূক","টাইট্যুর"]'::jsonb,
  "correctAnswer" = 'গৌরচন্দ্রিকা',
  "explanation" = 'ভূমিকা বা ভনিতা বোঝাতে ‘গৌরচন্দ্রিকা’ বাগধারাটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:04.459Z'::timestamp
WHERE "id" = 98829;
UPDATE "Question" SET
  "question" = '‘গায়ে ফুঁ দিয়ে বেড়ান’ বাগধারাটির অর্থ কি?',
  "options" = '["আপন মনে বাদশাহী করা","কোন দায়িত্ব গ্রহণ না করা","বোকার মত চলা","দাঙ্গাটাজি করা"]'::jsonb,
  "correctAnswer" = 'কোন দায়িত্ব গ্রহণ না করা',
  "explanation" = 'কোনো রকম দায়িত্ব বা ঝামেলা ছাড়াই অলসভাবে ঘুরে বেড়ানোকে ‘গায়ে ফুঁ দিয়ে বেড়ানো’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:05.140Z'::timestamp
WHERE "id" = 98831;
UPDATE "Question" SET
  "question" = '‘গাঁ কড়া’ এই বাগধারাটির অর্থ হলো-',
  "options" = '["গায়ে পড়া","স্নান করা","উদ্যোগ নেওয়া","এড়িয়ে চলা"]'::jsonb,
  "correctAnswer" = 'উদ্যোগ নেওয়া',
  "explanation" = '‘গাঁ কড়া’ অর্থ স্নান করা বা গোসল করা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:05.445Z'::timestamp
WHERE "id" = 98832;
UPDATE "Question" SET
  "question" = '‘যার অনেক বুদ্ধি আছে’ তাকে বাগধারা দিয়ে প্রকাশ করলে কি দাঁড়ায়?',
  "options" = '["বুদ্ধির টেকি","বিড়াল তপস্বী","গভীর জলের মাছ","ভূষণির কাক"]'::jsonb,
  "correctAnswer" = 'গভীর জলের মাছ',
  "explanation" = 'খুব চতুর বা যার অনেক বুদ্ধি আছে তাকে ‘গভীর জলের মাছ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:06.076Z'::timestamp
WHERE "id" = 98834;
UPDATE "Question" SET
  "question" = '‘গোলায় যাওয়া’ বাগধারাটির অর্থ কি?',
  "options" = '["নষ্ট হওয়া","অসৎ হওয়া","অপচয়কারী","দোষের কাজ করা"]'::jsonb,
  "correctAnswer" = 'নষ্ট হওয়া',
  "explanation" = '‘গোলায় যাওয়া’ অর্থ পচে নষ্ট হওয়া বা পতন ঘটা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:06.997Z'::timestamp
WHERE "id" = 98837;
UPDATE "Question" SET
  "question" = '‘গোয়ার গোবিন্দ’-এর অর্থ কী?',
  "options" = '["চালাক লোক","দীর্ঘায়ু ব্যক্তি","নিরক্ষর","কাঙজ্ঞহীন","একগুঁয়ে/বুদ্ধিহীন"]'::jsonb,
  "correctAnswer" = 'একগুঁয়ে/বুদ্ধিহীন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:07.306Z'::timestamp
WHERE "id" = 98838;
UPDATE "Question" SET
  "question" = '‘ঘাটের মরা’ বাগধারার অর্থ কি?',
  "options" = '["দুর্বল","অতি বৃদ্ধ","সদ্য মৃত","ফেলনা","ঘৃণার বস্তু"]'::jsonb,
  "correctAnswer" = 'অতি বৃদ্ধ',
  "explanation" = 'মৃত্যুর কাছাকাছি এসে পৌঁছেছে এমন অতি বৃদ্ধ ব্যক্তিকে ‘ঘাটের মরা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:07.844Z'::timestamp
WHERE "id" = 98840;
UPDATE "Question" SET
  "question" = '‘ঘর থাকতে বাবুই ভেজা’- বাগধারার অর্থ কি?',
  "options" = '["সহজলভ্য","গভীর মমত্ববোধ","সুযোগ থেকেও কষ্ট","সহজে ছেড়ে দেওয়া"]'::jsonb,
  "correctAnswer" = 'সুযোগ থেকেও কষ্ট',
  "explanation" = 'ঘরে নিজ ব্যবস্থা থাকা সত্ত্বেও কষ্ট পাওয়া বা অন্যের ওপর নির্ভর করে ভোগান্তিতে পড়াকে ‘ঘর থাকতে বাবুই ভেজা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:08.226Z'::timestamp
WHERE "id" = 98841;
UPDATE "Question" SET
  "question" = '‘চোখের বালি’ কোন অর্থে বোঝান হয়?',
  "options" = '["সতীন্","শত্রু","অপছন্দনীয় ব্যক্তি","সৎপুত্র"]'::jsonb,
  "correctAnswer" = 'শত্রু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:08.489Z'::timestamp
WHERE "id" = 98842;
UPDATE "Question" SET
  "question" = '‘চোখের বালি’ বাগধারার প্রকৃত অর্থ -',
  "options" = '["যে বালি চোখে পড়ে","চোখের পীড়া","চক্ষুলজ্জা","অপ্রিয় ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'অপ্রিয় ব্যক্তি',
  "explanation" = '‘চোখের বালি’ অর্থ অপছন্দের বা অপ্রিয় ব্যক্তি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:09.046Z'::timestamp
WHERE "id" = 98843;
UPDATE "Question" SET
  "question" = '‘চক্ষুদান করা’ বাগধারার অর্থ কি?',
  "options" = '["চক্ষুদান করা","সচেতন করা","চুরি করা","এর কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'এর কোনোটিই নয়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:09.353Z'::timestamp
WHERE "id" = 98844;
UPDATE "Question" SET
  "question" = '‘চিনির পুতুল’ এর অর্থ কি?',
  "options" = '["পরিশ্রম কাতর","পরিশ্রমী","অকেজো লোক","নিতান্ত অলস"]'::jsonb,
  "correctAnswer" = 'পরিশ্রম কাতর',
  "explanation" = 'সামান্য পরিশ্রমে যে গলে যায় বা পরিশ্রমে কাতর তাকে ‘চিনির পুতুল’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:09.660Z'::timestamp
WHERE "id" = 98845;
UPDATE "Question" SET
  "question" = '‘চাঁদের হাট’ -এর অর্থ কি?',
  "options" = '["বন্ধুদের সমাগম","আত্মীয় সমাগম","প্রিয়জন সমাগম","গণ্যমান্যদের সমাগম"]'::jsonb,
  "correctAnswer" = 'প্রিয়জন সমাগম',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:09.923Z'::timestamp
WHERE "id" = 98846;
UPDATE "Question" SET
  "question" = '‘চাঁদের হাট’-বাগধারা অর্থ কি?',
  "options" = '["বন্ধুদের সমাগম","আত্মীয় সমাগম","আনন্দের প্রাচুর্য","গণ্যমান্যদের সমাগম"]'::jsonb,
  "correctAnswer" = 'আনন্দের প্রাচুর্য',
  "explanation" = 'বহু প্রিয়জনের একত্র মিলন বা আনন্দের প্রাচুর্যকে ‘চাঁদের হাট’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:10.210Z'::timestamp
WHERE "id" = 98847;
UPDATE "Question" SET
  "question" = '‘চোখ কপালে তোলা’ বাগধারার অর্থ কোনটি?',
  "options" = '["বিস্মিত হওয়া","মন্দভাগ্য","ফাঁকি দেওয়া","সাহস"]'::jsonb,
  "correctAnswer" = 'বিস্মিত হওয়া',
  "explanation" = 'অতিরিক্ত অবাক হওয়া বা বিস্ময় প্রকাশ করাকে ‘চোখ কপালে তোলা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:11.090Z'::timestamp
WHERE "id" = 98849;
UPDATE "Question" SET
  "question" = '‘ছেঁড়া চুলে খোঁপা বাঁধা’ বাগধারার অর্থ কি?',
  "options" = '["পরকে আপন করার চেষ্টা","উপহাস","অসময়ে আবির্ভাব","অকেজো লোক"]'::jsonb,
  "correctAnswer" = 'অকেজো লোক',
  "explanation" = 'পণ্ডশ্রম বা অকেজো কোনো কিছুতে ব্যর্থ চেষ্টাকে বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:11.373Z'::timestamp
WHERE "id" = 98850;
UPDATE "Question" SET
  "question" = '‘ছকড়া নকড়া’ -- বাগধারাটির অর্থ কী?',
  "options" = '["সস্তা দর","নষ্ট করা","দুর্লভ বস্তু","আশায় নৈরাশ্যে"]'::jsonb,
  "correctAnswer" = 'সস্তা দর',
  "explanation" = '‘ছকড়া নকড়া’ অর্থ খুব সস্তা বা মামুলি দর।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:12.122Z'::timestamp
WHERE "id" = 98852;
UPDATE "Question" SET
  "question" = '‘জগদ্দল পাথর’ বাগধারার অর্থ কি?',
  "options" = '["অমূল্য বস্তু","জটিল করা","গুরুভার","নিন্দিত"]'::jsonb,
  "correctAnswer" = 'গুরুভার',
  "explanation" = '‘জগদ্দল পাথর’ অর্থ স্থায়ী ও অসহ্য গুরুভার বা বোঝা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:12.657Z'::timestamp
WHERE "id" = 98853;
UPDATE "Question" SET
  "question" = '‘ঝাঁকের কেই’ বাগধারার অর্থ--',
  "options" = '["অসম্ভব চালক","একই দলের লোক","একইতাই বল","বর্ষাকালীন মাছ"]'::jsonb,
  "correctAnswer" = 'একই দলের লোক',
  "explanation" = 'সমভাবাপন্ন বা একই দলের মানুষকে ‘ঝাঁকের কেই’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:12.921Z'::timestamp
WHERE "id" = 98854;
UPDATE "Question" SET
  "question" = '‘ঝড়ো কাক’ কথাটির অর্থ --',
  "options" = '["ঝগড়াটে ব্যক্তি","দুর্দশাগ্রস্ত ব্যক্তি","বেগবান পুরুষ","তেড়ে আসা"]'::jsonb,
  "correctAnswer" = 'দুর্দশাগ্রস্ত ব্যক্তি',
  "explanation" = 'বিপদে পড়ে কাবু বা দুর্দশাগ্রস্ত হওয়াকে ‘ঝড়ো কাক’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:13.185Z'::timestamp
WHERE "id" = 98855;
UPDATE "Question" SET
  "question" = '‘টীকাভাষ্য’ - বাগধারাটির অর্থ কি?',
  "options" = '["সদালাপ","অর্থহীন কথা","সংক্ষিপ্ত আলোচনা","দীর্ঘ আলোচনা"]'::jsonb,
  "correctAnswer" = 'দীর্ঘ আলোচনা',
  "explanation" = 'কোনো বিষয়ে অনাবশ্যক বা বিস্তারিত দীর্ঘ আলোচনা করাকে ‘টীকাভাষ্য’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:13.449Z'::timestamp
WHERE "id" = 98856;
UPDATE "Question" SET
  "question" = '‘ঠোঁট-কাটা’ বলতে কি বোঝায়?',
  "options" = '["অহঙ্কারী","স্পষ্টভাষী","মিথ্যবাদী","পক্ষপাতদুষ্ট"]'::jsonb,
  "correctAnswer" = 'স্পষ্টভাষী',
  "explanation" = 'ভনিতা না করে যিনি সরাসরি বা স্পষ্টভাবে কথা বলেন তাঁকে ‘ঠোঁট-কাটা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:13.714Z'::timestamp
WHERE "id" = 98857;
UPDATE "Question" SET
  "question" = '‘ঠক বাছতে গাঁ উজাড়’-এর অর্থ কি?',
  "options" = '["অলস লোক","ঠক লোকের সংখ্যা বেশি","অভাবে স্বভাব নষ্ট","দুষ্ট লোকের মিষ্টি কথা"]'::jsonb,
  "correctAnswer" = 'ঠক লোকের সংখ্যা বেশি',
  "explanation" = 'চারদিকে খারাপ লোক এত বেশি যে ভালো লোক খুঁজে পাওয়া কঠিন বোঝাতে প্রবাদটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:14.072Z'::timestamp
WHERE "id" = 98858;
UPDATE "Question" SET
  "question" = '‘ডুমুরের ফুল’ বলতে বোঝায়-',
  "options" = '["ডুমুর জাতীয় ফলের ফুল","যে ফুলের আসলে কোনো ফুল হয় না","বিরল বস্তু","যে ফুলের ভেতরে ফলটি থাকে"]'::jsonb,
  "correctAnswer" = 'বিরল বস্তু',
  "explanation" = 'যা সহজে দেখা যায় না বা দুর্লভ, তাকে ‘ডুমুরের ফুল’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:14.355Z'::timestamp
WHERE "id" = 98859;
UPDATE "Question" SET
  "question" = '‘পাখির ডাক’, এক কথায় প্রকাশ কর।',
  "options" = '["কেকা","হৈষা","কুজন","অজিন"]'::jsonb,
  "correctAnswer" = 'কুজন',
  "explanation" = 'পাখির ডাক-কে এক কথায় কুজন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:35.943Z'::timestamp
WHERE "id" = 98863;
UPDATE "Question" SET
  "question" = '‘হাতির ডাক’ এক কথায় প্রকাশ-',
  "options" = '["হৈষা","বৃংহিত","হুংকার","বৃক্কন"]'::jsonb,
  "correctAnswer" = 'বৃংহিত',
  "explanation" = 'হাতির ডাক এক কথায় ''বৃংহিত''।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:36.240Z'::timestamp
WHERE "id" = 98864;
UPDATE "Question" SET
  "question" = '‘বৃংহিত’ হলো:',
  "options" = '["ভেড়ার ডাক","ঘোড়ার ডাক","হস্তির ডাক","সিংহের ডাক","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'হস্তির ডাক',
  "explanation" = 'হস্তির ডাক বা হাতির ডাককে এক কথায় বৃংহিত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:36.552Z'::timestamp
WHERE "id" = 98865;
UPDATE "Question" SET
  "question" = 'কোনটি অশ্বের ডাক?',
  "options" = '["বৃংহতি","হৈষা","ক্রেকার","বৃক্কন"]'::jsonb,
  "correctAnswer" = 'হৈষা',
  "explanation" = 'অশ্ব বা ঘোড়ার ডাককে এক কথায় ''হৈষা'' বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:37.088Z'::timestamp
WHERE "id" = 98866;
UPDATE "Question" SET
  "question" = '‘ময়ূরের ডাক’ কে এক কথায় কী বলে?',
  "options" = '["কুহু","কেকা","কৃতি","কীর্তি"]'::jsonb,
  "correctAnswer" = 'কেকা',
  "explanation" = 'ময়ূরের ডাককে এক কথায় কেকা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:37.785Z'::timestamp
WHERE "id" = 98868;
UPDATE "Question" SET
  "question" = '‘নাদ’ শব্দের অর্থ কী?',
  "options" = '["মেঘের ডাক","বাঘের ডাক","সিংহের ডাক","ময়ূরের ডাক"]'::jsonb,
  "correctAnswer" = 'সিংহের ডাক',
  "explanation" = 'সিংহ বা বড় পশুর গর্জনমূলক ডাককে নাদ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:38.047Z'::timestamp
WHERE "id" = 98869;
UPDATE "Question" SET
  "question" = '‘মকমক’ হলো -',
  "options" = '["মথমল","ঝকমক করা","চকচক করা","ব্যাঙের ডাক"]'::jsonb,
  "correctAnswer" = 'ব্যাঙের ডাক',
  "explanation" = 'ব্যাঙের ডাককে এক কথায় মকমক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:38.710Z'::timestamp
WHERE "id" = 98871;
UPDATE "Question" SET
  "question" = '‘নূপুরের ধ্বনি’ - এক কথায় কী বলে?',
  "options" = '["শিঞ্জন","রূমঝুম","ঝংকার","নিক্কন"]'::jsonb,
  "correctAnswer" = 'নিক্কন',
  "explanation" = 'নূপুরের বা মধুর ধ্বনিকে এক কথায় নিক্কন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:39.237Z'::timestamp
WHERE "id" = 98873;
UPDATE "Question" SET
  "question" = '‘অব্যক্ত মধুর ধ্বনি’ কে এক কথায় বলে -',
  "options" = '["রিনিঝিনি","শিপ্রন","কলতান","নিকূণ"]'::jsonb,
  "correctAnswer" = 'শিপ্রন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:39.505Z'::timestamp
WHERE "id" = 98874;
UPDATE "Question" SET
  "question" = 'যা কোথাও উঁচু কোথাও নিচু - এক কথায় কী বলে?',
  "options" = '["বন্ধুর","বর্ধিষ্ণু","প্রত্যুদগমন","মেদুর"]'::jsonb,
  "correctAnswer" = 'বন্ধুর',
  "explanation" = 'যা কোথাও উঁচু কোথাও নিচু তাকে বন্ধুর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:39.769Z'::timestamp
WHERE "id" = 98875;
UPDATE "Question" SET
  "question" = 'কোথাও উন্নত কোথাও অবনত -',
  "options" = '["বন্ধুর","বর্ধিষ্ণু","প্রত্যুদগমন","মেদুর"]'::jsonb,
  "correctAnswer" = 'বন্ধুর',
  "explanation" = 'উঁচু-নিচু বা অসমান ভূমিকে এক কথায় বন্ধুর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:40.032Z'::timestamp
WHERE "id" = 98876;
UPDATE "Question" SET
  "question" = '‘কষ্টে অতিক্রম করা যায় যা’ -',
  "options" = '["দুর্নিবার","দুর্লভ","বধুর","দুরতিক্রম্য","দুর্গম"]'::jsonb,
  "correctAnswer" = 'দুরতিক্রম্য',
  "explanation" = 'যা কষ্টে অতিক্রম করা যায়, তা দুরতিক্রম্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:31:40.353Z'::timestamp
WHERE "id" = 98877;
UPDATE "Question" SET
  "question" = '‘যা সহজে অতিক্রম করা যায় না’-এর বাক্যাংশের সংক্ষিপ্ত রূপ কী?',
  "options" = '["অনতিক্রম্য","অলঙ্ঘ্য","দুরতিক্রম্য","দুর্গম"]'::jsonb,
  "correctAnswer" = 'দুরতিক্রম্য',
  "explanation" = 'যা সহজে বা কষ্টে অতিক্রম করা যায় না তাকে দুরতিক্রম্য বা অনতিক্রম্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:40.615Z'::timestamp
WHERE "id" = 98878;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘যা কষ্টে নিবারণ করা যায়’',
  "options" = '["নিবার্য","দুর্নিবার","অনিবার্য","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'দুর্নিবার',
  "explanation" = 'যা কষ্টে নিবারণ করা যায় তা দুর্নিবার।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:40.953Z'::timestamp
WHERE "id" = 98879;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন- যা সহজে উত্তীর্ণ হওয়া যায় না-',
  "options" = '["দুর্গম","দুস্তর","দুর্জয়","দুর্লভ"]'::jsonb,
  "correctAnswer" = 'দুস্তর',
  "explanation" = 'যা সহজে উত্তীর্ণ হওয়া যায় না তা দুস্তর।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:41.280Z'::timestamp
WHERE "id" = 98880;
UPDATE "Question" SET
  "question" = '‘অক্ষির সমীপে’ এর সংক্ষেপণ হলো-',
  "options" = '["সমক্ষ","পরোক্ষ","প্রত্যক্ষ","নিরপেক্ষ"]'::jsonb,
  "correctAnswer" = 'সমক্ষ',
  "explanation" = 'অক্ষির সমীপে এক কথায় সমক্ষ বা প্রত্যক্ষ (সরাসরি অর্থে সমক্ষ)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:41.874Z'::timestamp
WHERE "id" = 98882;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন - ‘চক্ষুর সম্মুখে সংঘটিত’',
  "options" = '["প্রত্যক্ষ","চাক্ষুষ","চর্ব্য","সম্মুখে"]'::jsonb,
  "correctAnswer" = 'চাক্ষুষ',
  "explanation" = 'চোখের সামনে সংঘটিত ঘটনাকে চাক্ষুষ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:42.135Z'::timestamp
WHERE "id" = 98883;
UPDATE "Question" SET
  "question" = 'যার চক্ষু লজ্জা নেই-',
  "options" = '["চশমখোর","নির্লজ্জ","চান্দুস","চোষ্য"]'::jsonb,
  "correctAnswer" = 'নির্লজ্জ',
  "explanation" = 'যার চক্ষু বা লজ্জা নেই তাকে নির্লজ্জ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:42.489Z'::timestamp
WHERE "id" = 98884;
UPDATE "Question" SET
  "question" = 'যার জ্যোতি বেশিক্ষণ স্থায়ী হয় না, তাকে বলে-',
  "options" = '["রগ","অনসূয়া","ক্ষণপ্রভা","ক্ষণস্থায়ী জ্যোতি"]'::jsonb,
  "correctAnswer" = 'ক্ষণপ্রভা',
  "explanation" = 'যার জ্যোতি বেশিক্ষণ স্থায়ী হয় না তা ক্ষণপ্রভা বা বিদ্যুৎ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:42.795Z'::timestamp
WHERE "id" = 98885;
UPDATE "Question" SET
  "question" = 'যা স্থায়ী নয় -',
  "options" = '["অস্থায়ী","সততা","ক্ষণিক","বিশ্বাস"]'::jsonb,
  "correctAnswer" = 'অস্থায়ী',
  "explanation" = 'যা স্থায়ী নয় তা অস্থায়ী।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:43.158Z'::timestamp
WHERE "id" = 98886;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন: ‘অনুকরণ করার ইচ্ছা’',
  "options" = '["অনুচিকীর্ষা","অপচিকীর্ষা","অনুচিকীর্ষু","উপচিকীর্ষু"]'::jsonb,
  "correctAnswer" = 'অনুচিকীর্ষা',
  "explanation" = 'অনুকরণ করার ইচ্ছাকে এক কথায় অনুচিকীর্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:43.929Z'::timestamp
WHERE "id" = 98887;
UPDATE "Question" SET
  "question" = '‘উপকার করার ইচ্ছা’ এককথায়-',
  "options" = '["অপচিকীর্ষা","অপচিকীর্ষী","উপকার","অপকারী"]'::jsonb,
  "correctAnswer" = 'অপচিকীর্ষী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:44.191Z'::timestamp
WHERE "id" = 98888;
UPDATE "Question" SET
  "question" = '‘লাভ করার ইচ্ছা’কে এক কথায় কী বলে?',
  "options" = '["লোপ","লোভ","লিপ্সা","বুভুক্ষা"]'::jsonb,
  "correctAnswer" = 'লিপ্সা',
  "explanation" = 'কোনো কিছু লাভ করার তীব্র ইচ্ছাকে লিপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:44.569Z'::timestamp
WHERE "id" = 98889;
UPDATE "Question" SET
  "question" = 'যা বিনা যত্নে লাভ হয়েছে -',
  "options" = '["অযতলভ্য","অযত্নলব্ধ","অযতলব্ধ","অযত্নসংস্কৃত"]'::jsonb,
  "correctAnswer" = 'অযত্নলব্ধ',
  "explanation" = 'যা বিনা যত্নে বা সহজে লাভ করা হয়েছে তা অযত্নলব্ধ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:44.834Z'::timestamp
WHERE "id" = 98890;
UPDATE "Question" SET
  "question" = '‘যা বিনা যত্নে উৎপন্ন হয়েছে’-এর বাক্য সংকোচন কী হবে?',
  "options" = '["অযত্নলব্ধ","অযত্নসম্ভূত","অযত্নজাত","অনায়াসলব্ধ"]'::jsonb,
  "correctAnswer" = 'অযত্নসম্ভূত',
  "explanation" = 'বিনা যত্নে জন্ম বা উৎপন্ন হয়েছে যা তাকে অযত্নসম্ভূত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:45.099Z'::timestamp
WHERE "id" = 98891;
UPDATE "Question" SET
  "question" = '‘যা অনায়াসে লাভ করা যায়’ তা হলো-',
  "options" = '["সহজলভ্য","অনায়াসলভ্য","সুলভ","অদুল্লভ"]'::jsonb,
  "correctAnswer" = 'অনায়াসলভ্য',
  "explanation" = 'যা সহজে বা অনায়াসে লাভ করা যায় তা অনায়াসলভ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:45.459Z'::timestamp
WHERE "id" = 98892;
UPDATE "Question" SET
  "question" = '‘দেখবার ইচ্ছা’র এককথায় প্রকাশ-',
  "options" = '["বিবক্ষা","তিতিক্ষা","দীক্ষা","দিদৃক্ষা"]'::jsonb,
  "correctAnswer" = 'দিদৃক্ষা',
  "explanation" = 'দেখার ইচ্ছাকে এক কথায় দিদৃক্ষা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:45.725Z'::timestamp
WHERE "id" = 98893;
UPDATE "Question" SET
  "question" = '‘বেঁচে থাকার ইচ্ছা’ এককথায়-',
  "options" = '["দিদৃক্ষা","এষণা","জিগীষা","বাঞ্ছা"]'::jsonb,
  "correctAnswer" = 'এষণা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:46.056Z'::timestamp
WHERE "id" = 98894;
UPDATE "Question" SET
  "question" = '‘জিজীবিষা’ শব্দটি দিয়ে বোঝায়-',
  "options" = '["জয়ের ইচ্ছা","হত্যার ইচ্ছা","বেঁচে থাকার ইচ্ছা","শোনার ইচ্ছা"]'::jsonb,
  "correctAnswer" = 'বেঁচে থাকার ইচ্ছা',
  "explanation" = 'বেঁচে থাকার প্রবল ইচ্ছাকে এক কথায় জিজীবিষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:46.320Z'::timestamp
WHERE "id" = 98895;
UPDATE "Question" SET
  "question" = '‘যা প্রমাণ করা যায় না’ -',
  "options" = '["অদ্ভুতপূর্ব","অপ্রমেয়","অপ্রত্যক্ষ","অপসৃয়মাণ"]'::jsonb,
  "correctAnswer" = 'অপ্রমেয়',
  "explanation" = 'যা প্রমাণ করা যায় না তাকে অপ্রমেয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:46.687Z'::timestamp
WHERE "id" = 98896;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন- ‘পাওয়ার ইচ্ছা’',
  "options" = '["জিগীষা","ঈপ্সা","বুভুক্ষা","লিপ্সা"]'::jsonb,
  "correctAnswer" = 'ঈপ্সা',
  "explanation" = 'পাওয়ার ইচ্ছাকে এক কথায় ঈপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:47.298Z'::timestamp
WHERE "id" = 98898;
UPDATE "Question" SET
  "question" = '‘হরণ করার ইচ্ছা’ - এর এক কথায় প্রকাশযোগ্য রূপ-',
  "options" = '["জিহার্ষা","বিভ্রিমিষা","জুগুপ্সা","জুগুম্সা"]'::jsonb,
  "correctAnswer" = 'জিহার্ষা',
  "explanation" = 'হরণ করার ইচ্ছাকে জিহার্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:47.650Z'::timestamp
WHERE "id" = 98899;
UPDATE "Question" SET
  "question" = '‘যা চেটে খেতে হয়’ তা হলো-',
  "options" = '["চর্ব্য","চোষ্য","লেহ্য","পেয়"]'::jsonb,
  "correctAnswer" = 'লেহ্য',
  "explanation" = 'যা চেটে খেতে হয় তাকে লেহ্য খাদ্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:47.915Z'::timestamp
WHERE "id" = 98900;
UPDATE "Question" SET
  "question" = 'যা চুষে খাওয়া হয়-',
  "options" = '["লেহ্য","চুষ্য","চর্ব্য","পেয়"]'::jsonb,
  "correctAnswer" = 'চুষ্য',
  "explanation" = 'যা চুষে খাওয়া হয় তা চোষ্য বা চুষ্য বস্তু।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:48.185Z'::timestamp
WHERE "id" = 98901;
UPDATE "Question" SET
  "question" = '‘বরণের যোগ্য যিনি’ বাক্যটিকে এক কথায় প্রকাশ করুন।',
  "options" = '["বরেণ্য","বীরপুরুষ","বীর","বরণীয়"]'::jsonb,
  "correctAnswer" = 'বরেণ্য',
  "explanation" = 'বরণের যোগ্য যিনি তাকে বরেণ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:48.450Z'::timestamp
WHERE "id" = 98902;
UPDATE "Question" SET
  "question" = 'যা বলা হয়েছে- এক কথায় প্রকাশ করলে হবে-',
  "options" = '["বক্তব্য","বক্তৃতা","উক্ত","বিবৃতি"]'::jsonb,
  "correctAnswer" = 'উক্ত',
  "explanation" = 'যা বলা হয়েছে তা হলো ''উক্ত''।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:48.712Z'::timestamp
WHERE "id" = 98903;
UPDATE "Question" SET
  "question" = '‘যা বলা উচিত নয়’- কোন শব্দে বিধৃত?',
  "options" = '["কুকথ্য","অকথ্য","অসত্য","অযোগ্য"]'::jsonb,
  "correctAnswer" = 'অকথ্য',
  "explanation" = 'যা মুখে বলা উচিত নয় বা যা অকথ্য ভাষা তাকে অকথ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:49.305Z'::timestamp
WHERE "id" = 98905;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘দিন ও রাতের সন্ধিক্ষণ’',
  "options" = '["পূর্বাহ্ণ","সায়াহ্ণ","সন্ধ্যা","গোধূলি","অপরাহ্ণ"]'::jsonb,
  "correctAnswer" = 'গোধূলি',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:49.971Z'::timestamp
WHERE "id" = 98907;
UPDATE "Question" SET
  "question" = '‘দিনের আলো ও সন্ধ্যার আলোর মিলন’ এক কথায় -',
  "options" = '["সায়াহ্ণ","প্রদোষ","অপরাহ্ণ","গোধূলি"]'::jsonb,
  "correctAnswer" = 'গোধূলি',
  "explanation" = 'দিন ও সন্ধ্যার আলোর মিলনকালকে গোধূলি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:50.244Z'::timestamp
WHERE "id" = 98908;
UPDATE "Question" SET
  "question" = '‘যিনি ভালো ব্যাকরণ জানেন’- এক কথায় কী হয়?',
  "options" = '["ব্যাকরণবিদ","ব্যাকরণ বিশেষজ্ঞ","বৈয়াকরণ","বৈয়াকরণিক"]'::jsonb,
  "correctAnswer" = 'বৈয়াকরণ',
  "explanation" = 'যিনি ব্যাকরণ জানেন বা পণ্ডিত তাকে বৈয়াকরণ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:50.632Z'::timestamp
WHERE "id" = 98909;
UPDATE "Question" SET
  "question" = 'যিনি স্মৃতিশাস্ত্র জানেন, তাকে এক কথায় বলে-',
  "options" = '["স্মরুক","নির্ভয়","নৈয়ায়িক","স্মার্ত"]'::jsonb,
  "correctAnswer" = 'স্মার্ত',
  "explanation" = 'যিনি স্মৃতিশাস্ত্র জানেন বা চর্চা করেন তাকে স্মার্ত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:51.171Z'::timestamp
WHERE "id" = 98911;
UPDATE "Question" SET
  "question" = 'যে প্রবীণ নয়- তাকে এক কথায় কী বলে?',
  "options" = '["বৃদ্ধ","নবীন","শিশু","যুবতী"]'::jsonb,
  "correctAnswer" = 'নবীন',
  "explanation" = 'যা প্রবীণ বা প্রাচীন নয়, তাকে নবীন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:51.439Z'::timestamp
WHERE "id" = 98912;
UPDATE "Question" SET
  "question" = 'ইতিহাস বিষয়ে অভিজ্ঞ যিনি/ যিনি ইতিহাস জানেন -',
  "options" = '["ইতিহাসবেত্তা","ঐতিহাসিক","ইতিহাসবিদ","ইতিহাস রচয়িতা"]'::jsonb,
  "correctAnswer" = 'ইতিহাসবেত্তা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:51.809Z'::timestamp
WHERE "id" = 98913;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘ইতিহাস রচনা করেন যিনি’ -',
  "options" = '["ইতিহাসবেত্তা","ঐতিহাসিক","ইতিহাসবিদ","উপরের সবগুলো","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'ঐতিহাসিক',
  "explanation" = 'যিনি ইতিহাস রচনা করেন তাকে ঐতিহাসিক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:52.077Z'::timestamp
WHERE "id" = 98914;
UPDATE "Question" SET
  "question" = '‘ছন্দে নিপুণ যিনি’ এক কথায় কী হবে?',
  "options" = '["কবি","ছান্দসিক","ছন্দবেত্তা","ছন্দদাতা"]'::jsonb,
  "correctAnswer" = 'ছান্দসিক',
  "explanation" = 'ছন্দে যিনি নিপুণ তাকে ছান্দসিক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:53.210Z'::timestamp
WHERE "id" = 98915;
UPDATE "Question" SET
  "question" = '‘কৃতঘ্ন’ অর্থ কী?',
  "options" = '["যে উপকারীর অপকার করে","যে উপকারীর উপকার করে না","যে উপকারীর উপকার স্বীকার করে না","যে উপকারীর অপকার করে না"]'::jsonb,
  "correctAnswer" = 'যে উপকারীর উপকার স্বীকার করে না',
  "explanation" = 'যে ব্যক্তির উপকার স্বীকার করা হয় না বা অকৃতজ্ঞ, তাকে কৃতঘ্ন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:53.548Z'::timestamp
WHERE "id" = 98916;
UPDATE "Question" SET
  "question" = '‘বাঘের চামড়া’কে এক কথায় কী বলে-',
  "options" = '["অজিন","শিঞ্জন","কৃতি","কুতি"]'::jsonb,
  "correctAnswer" = 'অজিন',
  "explanation" = 'বাঘ বা পশুর চামড়াকে অজিন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:54.085Z'::timestamp
WHERE "id" = 98918;
UPDATE "Question" SET
  "question" = '‘একই গুরুর শিষ্য’ এক কথায় প্রকাশ কী?',
  "options" = '["সৈনদল","সতীর্থ","কামুক","আমগাছ"]'::jsonb,
  "correctAnswer" = 'সতীর্থ',
  "explanation" = 'একই গুরুর অধীনে যারা পড়াশোনা বা শিক্ষাগ্রহণ করে তাদের সতীর্থ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:54.350Z'::timestamp
WHERE "id" = 98919;
UPDATE "Question" SET
  "question" = 'চক্রের প্রান্তভাগকে এককথায় বলে-',
  "options" = '["চক্রেশ","চক্রসীমা","চক্রধারা","চক্রবিন্দু"]'::jsonb,
  "correctAnswer" = 'চক্রসীমা',
  "explanation" = 'চক্র বা বৃত্তের শেষ প্রান্তসীমাকে চক্রসীমা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:55.053Z'::timestamp
WHERE "id" = 98921;
UPDATE "Question" SET
  "question" = 'ফল পাকলে যে গাছ মারা যায়-',
  "options" = '["ঔষধি","ওষবধী","ঔষখী","ওষধি"]'::jsonb,
  "correctAnswer" = 'ওষধি',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:55.317Z'::timestamp
WHERE "id" = 98922;
UPDATE "Question" SET
  "question" = 'যে গাছে ফল ধরে কিন্তু ফুল ধরে না, তাকে এক কথায় কী বলে?',
  "options" = '["পরগাছা","আগাছা","বর্ণচোরা","বনস্পতি"]'::jsonb,
  "correctAnswer" = 'বনস্পতি',
  "explanation" = 'যে গাছগুলোর ফুল দেখা যায় না কিন্তু সরাসরি ফল ধরে তাদের বনস্পতি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:56.006Z'::timestamp
WHERE "id" = 98924;
UPDATE "Question" SET
  "question" = '‘একই সময়ে’ -এর সমার্থক -',
  "options" = '["সমসাময়িক","যুগপৎ","যুগংপত","বর্তমান"]'::jsonb,
  "correctAnswer" = 'যুগপৎ',
  "explanation" = 'একই সময়ে বা যুগপৎ সংঘটিত ঘটনা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:56.276Z'::timestamp
WHERE "id" = 98925;
UPDATE "Question" SET
  "question" = '‘যুগপৎ’ শব্দের অর্থ কী?',
  "options" = '["যুক্ত পথ","একই সময়ে","এক যুগের পর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'একই সময়ে',
  "explanation" = 'যুগপৎ অর্থ একই সময়ে বা একসাথে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:56.694Z'::timestamp
WHERE "id" = 98926;
UPDATE "Question" SET
  "question" = '‘একই সময়ে বর্তমান’ এ বাক্যের এক কথায় প্রকাশ হলো-',
  "options" = '["সমসাময়িক","যুগপৎ","সতীর্থ","যুগল"]'::jsonb,
  "correctAnswer" = 'সমসাময়িক',
  "explanation" = 'একই সময়ে বর্তমান বা বিদ্যমান থাকাকে সমসাময়িক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:57.030Z'::timestamp
WHERE "id" = 98927;
UPDATE "Question" SET
  "question" = 'যে ব্যক্তি কেবল নিজের বিষয়টিই চিন্তা করে তাকে বলা হয়-',
  "options" = '["আত্মভোলা","আত্মকেন্দ্রিক","আস্তিক","আত্মসর্বস্ব"]'::jsonb,
  "correctAnswer" = 'আত্মকেন্দ্রিক',
  "explanation" = 'যে নিজের স্বার্থ ও বিষয় নিয়ে ব্যস্ত থাকে তাকে আত্মকেন্দ্রিক বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:57.299Z'::timestamp
WHERE "id" = 98928;
UPDATE "Question" SET
  "question" = '‘পরকে প্রতিপালন করে যে’ এককথায় হবে-',
  "options" = '["পরভূত","পরভূৎ","প্রতিপালক","প্রতিপোষক"]'::jsonb,
  "correctAnswer" = 'পরভূৎ',
  "explanation" = 'অন্যকে প্রতিপালন করে বা অন্যের দ্বারা পোষিত হয় যা তাকে পরভূৎ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:57.673Z'::timestamp
WHERE "id" = 98929;
UPDATE "Question" SET
  "question" = 'যে স্ত্রীলোক/নারী প্রিয় কথা বলে, তাকে বলা হয়-',
  "options" = '["প্রিয়ংবদা","অবীরা","মধুকর","কেকা"]'::jsonb,
  "correctAnswer" = 'প্রিয়ংবদা',
  "explanation" = 'মিষ্টি বা প্রিয়ভাষিণী নারীকে এক কথায় প্রিয়ংবদা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:57.940Z'::timestamp
WHERE "id" = 98930;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন - ‘যে নারীর হাসি সুন্দর’',
  "options" = '["সরোজ","সুস্মিতা","অনসূয়া","সাবিত্রী"]'::jsonb,
  "correctAnswer" = 'সুস্মিতা',
  "explanation" = 'যার হাসি সুন্দর তাকে সুস্মিতা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:58.231Z'::timestamp
WHERE "id" = 98931;
UPDATE "Question" SET
  "question" = '‘যে রমণী/ নারীর স্বামী বিদেশে থাকে’ তাকে বলা হয়-',
  "options" = '["প্রোষিতভর্তৃকা","প্রহিতভর্তৃকা","প্রোষিতভার্য","প্রোষিতভর্তুকা"]'::jsonb,
  "correctAnswer" = 'প্রোষিতভর্তৃকা',
  "explanation" = 'প্রবাসে স্বামী অবস্থান করছে এমন নারীকে প্রোষিতভর্তৃকা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:58.870Z'::timestamp
WHERE "id" = 98933;
UPDATE "Question" SET
  "question" = 'যে স্বামীর স্ত্রী প্রবাসে থাকে- তাকে কী বলে?',
  "options" = '["প্রোষিতভর্তৃকা","প্রোষিতা","প্রবাসিনী","প্রোষিতপত্নীক"]'::jsonb,
  "correctAnswer" = 'প্রোষিতপত্নীক',
  "explanation" = 'যে পুরুষের স্ত্রী প্রবাসে থাকেন তাকে প্রোষিতপত্নীক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:59.133Z'::timestamp
WHERE "id" = 98934;
UPDATE "Question" SET
  "question" = 'সূর্যও যে নারীর মুখ দেখতে পারে না, তাকে এক কথায় কী বলে?',
  "options" = '["অদৃষ্টসূর্য","অসূর্যম্পশ্যা","অসূর্যদ্বষ্টা","অসূর্যপ্রেক্ষা"]'::jsonb,
  "correctAnswer" = 'অসূর্যম্পশ্যা',
  "explanation" = 'যে নারী সূর্যের আলো বা পুরুষের চোখের আড়ালে অন্দরমহলে থাকে তাকে অসূর্যম্পশ্যা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:59.405Z'::timestamp
WHERE "id" = 98935;
UPDATE "Question" SET
  "question" = 'যে নারীর সন্তান বাঁচে না, এক কথায় কী বলে?',
  "options" = '["মৃতমা","মৃত জননী","মৃতবৎসা","কাক বন্ধ্যা"]'::jsonb,
  "correctAnswer" = 'মৃতবৎসা',
  "explanation" = 'যে মায়ের সন্তান জন্ম নেওয়ার পরেই মারা যায় তাকে মৃতবৎসা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:59.691Z'::timestamp
WHERE "id" = 98936;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন, “যার স্ত্রী মারা গিয়েছে”?',
  "options" = '["বিধবা","বিপত্নীক","সপত্নীক","বিপদাঢ্য"]'::jsonb,
  "correctAnswer" = 'বিপত্নীক',
  "explanation" = 'যার স্ত্রী মারা গেছে তাকে বিপত্নীক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:59.999Z'::timestamp
WHERE "id" = 98937;
UPDATE "Question" SET
  "question" = '‘যে নারীর পতি নেই, পুত্রও নেই’ এককথায় কী হবে?',
  "options" = '["বিধবা","অবীরা","কাকবন্ধ্যা","পতিপুত্রহীনী"]'::jsonb,
  "correctAnswer" = 'অবীরা',
  "explanation" = 'স্বামী ও সন্তানহীন নারীকে অবীরা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:00.269Z'::timestamp
WHERE "id" = 98938;
UPDATE "Question" SET
  "question" = '‘পুরুষের কর্ণভূষণ’ এর সংকুচিত রূপ কোনটি?',
  "options" = '["পুরুষকর্ণ","পুরুষশালী","বীরবোলি","বীরবল"]'::jsonb,
  "correctAnswer" = 'পুরুষশালী',
  "explanation" = 'পুরুষের কানের বিশেষ ভূষণ বা কর্ণভূষণকে পুরুষশালী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:00.613Z'::timestamp
WHERE "id" = 98939;
UPDATE "Question" SET
  "question" = '‘যে ভবিষ্যৎ না ভেবেই কাজ করে’- একে এক পদে পরিণত করলে কোনটি হবে?',
  "options" = '["অপরিণামদর্শী","অবিবেচক","অবিমৃষ্যকারী","অকালজ্ঞানী"]'::jsonb,
  "correctAnswer" = 'অপরিণামদর্শী',
  "explanation" = 'পরিণাম বা ভবিষ্যৎ না ভেবে কাজ করে যে তাকে অপরিণামদর্শী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:01.191Z'::timestamp
WHERE "id" = 98941;
UPDATE "Question" SET
  "question" = 'ইন্দ্রিয়কে জয় করেছে যে -',
  "options" = '["ইন্দ্রজিৎ","জিতেন্দ্রিয়","সন্ন্যাসী","সন্যাসী"]'::jsonb,
  "correctAnswer" = 'জিতেন্দ্রিয়',
  "explanation" = 'যিনি নিজের ইন্দ্রিয় বা মনকে সংযত বা জয় করেছেন তাকে জিতেন্দ্রিয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:01.842Z'::timestamp
WHERE "id" = 98943;
UPDATE "Question" SET
  "question" = 'জয় সূচনা করে এরূপ তিথি-',
  "options" = '["শুভ তিথি","জয়োৎসব","জয়তিথি","জয়ন্তী"]'::jsonb,
  "correctAnswer" = 'শুভ তিথি',
  "explanation" = 'জয় বা শুভ সূচনার তিথিকে শুভ তিথি বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:02.402Z'::timestamp
WHERE "id" = 98945;
UPDATE "Question" SET
  "question" = 'ডায়মন্ড জুবলি (Diamond Jubilee) কত বছরে অনুষ্ঠিত হয়?',
  "options" = '["৫০ বছর","৬০ বছর","৮০ বছর","৭৫ বছর"]'::jsonb,
  "correctAnswer" = '৭৫ বছর',
  "explanation" = '৭৫ বছর পূর্তিতে ডায়মন্ড জুবলি বা হীরক জয়ন্তী উদযাপিত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:02.760Z'::timestamp
WHERE "id" = 98946;
UPDATE "Question" SET
  "question" = 'ষাট বছর পূর্ণ হওয়ার উৎসবকে এককথায় বলে:',
  "options" = '["হীরক জয়ন্তী","সুবর্ণ জয়ন্তী","রজত জয়ন্তী","প্ল্যাটিনাম জয়ন্তী"]'::jsonb,
  "correctAnswer" = 'রজত জয়ন্তী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:03.025Z'::timestamp
WHERE "id" = 98947;
UPDATE "Question" SET
  "question" = 'সুবর্ণ জয়ন্তী কত বছর পূর্তিতে পালিত হয়?',
  "options" = '["২৫ বছর","৫০ বছর","৬০ বছর","৭৫ বছর"]'::jsonb,
  "correctAnswer" = '৫০ বছর',
  "explanation" = '৫০ বছর পূর্তি উপলক্ষে সুবর্ণ জয়ন্তী পালিত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:32:03.309Z'::timestamp
WHERE "id" = 98948;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘এক থেকে শুরু করে ক্রমান্বয়ে’-',
  "options" = '["ক্রমাগত","একাদিক্রমে","ক্রমবিন্যাস","ক্রমিক","ক্রমবিকাশ"]'::jsonb,
  "correctAnswer" = 'একাদিক্রমে',
  "explanation" = 'এক থেকে শুরু করে ক্রমান্বয়ে বা একাদিক্রমে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:03.582Z'::timestamp
WHERE "id" = 98949;
UPDATE "Question" SET
  "question" = '‘প্রেক্ষিত’ শব্দের অর্থ -',
  "options" = '["দৃষ্টিকোণ","পর্যবেক্ষণ","প্রেক্ষাপট","দর্শন করা হয়েছে এমন"]'::jsonb,
  "correctAnswer" = 'দর্শন করা হয়েছে এমন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:03.845Z'::timestamp
WHERE "id" = 98950;
UPDATE "Question" SET
  "question" = 'দু’বার জন্ম যার -',
  "options" = '["দ্বিজ","আজন্ম্যা","দ্বিজন্যা","পুনর্জন্ম"]'::jsonb,
  "correctAnswer" = 'দ্বিজ',
  "explanation" = 'যার দুবার জন্ম হয়েছে (যেমন পাখি, ব্রাহ্মণ বা দাঁত) তাকে দ্বিজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:04.198Z'::timestamp
WHERE "id" = 98951;
UPDATE "Question" SET
  "question" = '‘পশ্চাতে জন্মেছে যে’ - তাকে এক কথায় কী বলে?',
  "options" = '["ছোট ভাই","সহোদর","অনুজ","সবকটি"]'::jsonb,
  "correctAnswer" = 'অনুজ',
  "explanation" = 'পরে বা পশ্চাতে জন্মগ্রহণ করেছে যে অর্থাৎ ছোট ভাই তাকে অনুজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:04.735Z'::timestamp
WHERE "id" = 98953;
UPDATE "Question" SET
  "question" = 'জন্মহীন-মৃত্যুহীন -',
  "options" = '["আমৃত্যু","অজ","অজেয়","অয়"]'::jsonb,
  "correctAnswer" = 'অজ',
  "explanation" = 'যার জন্ম ও মৃত্যু নেই তাকে অজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:05.122Z'::timestamp
WHERE "id" = 98954;
UPDATE "Question" SET
  "question" = '‘শুভক্ষণে জন্ম যার’- বাক্যটিকে এককথায় কী বলে?',
  "options" = '["শুভজন্মা","ক্ষণজন্মা","বৃহস্পতিতে জন্ম","সুলক্ষণা"]'::jsonb,
  "correctAnswer" = 'ক্ষণজন্মা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:05.389Z'::timestamp
WHERE "id" = 98955;
UPDATE "Question" SET
  "question" = '‘পূর্বের জন্মের কথা স্মরণ আছে যার’ এককথায় বলা হয়-',
  "options" = '["পূর্বসূরী","জাতিস্মর","পাণ্ডিত্যস","তীক্ষ্ণধী"]'::jsonb,
  "correctAnswer" = 'জাতিস্মর',
  "explanation" = 'যার পূর্বজন্মের কথা মনে বা স্মরণ আছে তাকে জাতিস্মর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:05.651Z'::timestamp
WHERE "id" = 98956;
UPDATE "Question" SET
  "question" = '‘কর্মে যাহার ক্লান্তি নাই’ এই বাক্যাংশের সংক্ষিপ্ত রূপ কী?',
  "options" = '["ক্লান্তিহীন","অক্লান্ত","অক্লান্তকর্মী","অবিশ্রাম"]'::jsonb,
  "correctAnswer" = 'অক্লান্ত',
  "explanation" = 'কর্মে যার ক্লান্তি বা অবসাদ নেই তাকে অক্লান্ত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:05.941Z'::timestamp
WHERE "id" = 98957;
UPDATE "Question" SET
  "question" = '‘যাহা বপন করা হইয়াছে’- এটি নিম্ন কোন শব্দটিতে সংক্ষিপ্ত হয়েছে?',
  "options" = '["সুপ্ত","উক্ত","গুপ্ত","লুপ্ত"]'::jsonb,
  "correctAnswer" = 'উক্ত',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:06.251Z'::timestamp
WHERE "id" = 98958;
UPDATE "Question" SET
  "question" = '‘শহীদ’ শব্দের অর্থ কী?',
  "options" = '["বলি","আল্লাহ প্রদত্ত দ্বীন তথা ইসলাম কায়েম এবং রক্ষার জন্য যিনি যুদ্ধে নিহত হন","মৃত","খুন"]'::jsonb,
  "correctAnswer" = 'আল্লাহ প্রদত্ত দ্বীন তথা ইসলাম কায়েম এবং রক্ষার জন্য যিনি যুদ্ধে নিহত হন',
  "explanation" = 'ইসলামের বা দেশের তরে আত্মোৎসর্গকারীকে শহীদ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:06.516Z'::timestamp
WHERE "id" = 98959;
UPDATE "Question" SET
  "question" = '‘পা দুইবার জল’ সংকোচন করলে কী হয়?',
  "options" = '["পঙ্কজ","প্রিয়ংবদা","পাদপ","পাদা"]'::jsonb,
  "correctAnswer" = 'পাদা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:06.867Z'::timestamp
WHERE "id" = 98960;
UPDATE "Question" SET
  "question" = '‘যার কিছু নেই’ এক কথায় প্রকাশ করলে হবে-',
  "options" = '["ভিখারী","দরিদ্র","অসংস্কৃত","হৃতসর্বস্ব","অকিঞ্চন"]'::jsonb,
  "correctAnswer" = 'হৃতসর্বস্ব',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:07.399Z'::timestamp
WHERE "id" = 98962;
UPDATE "Question" SET
  "question" = '‘যা আঘাত পায়নি।’ বাক্যের এক পদে প্রকাশ রূপ কী?',
  "options" = '["অনঘাত","অনিরুদ্ধ","অনাঘাত","অনাহত"]'::jsonb,
  "correctAnswer" = 'অনাহত',
  "explanation" = 'যা আঘাত বা প্রতিঘাত পায়নি তাকে অনাহত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:08.260Z'::timestamp
WHERE "id" = 98964;
UPDATE "Question" SET
  "question" = '‘সম্পূর্ণরূপে বিবেচনা করা হয় নাই এমন’ এটিকে এক শব্দে প্রকাশ করা যায় কোন শব্দে?',
  "options" = '["অসামাপ্ত","অসমীক্ষিত","অসম্পূর্ণ","অসমর্থিত"]'::jsonb,
  "correctAnswer" = 'অসমীক্ষিত',
  "explanation" = 'ভালোভাবে বিচার বা বিবেচনা করা হয়নি যা তাকে অসমীক্ষিত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:08.523Z'::timestamp
WHERE "id" = 98965;
UPDATE "Question" SET
  "question" = 'যা অবশ্যই ঘটবে-',
  "options" = '["সম্ভাবনাময়","দুর্নিবার","সম্ভাব্য","অবশ্যম্ভাবী"]'::jsonb,
  "correctAnswer" = 'অবশ্যম্ভাবী',
  "explanation" = 'যা অনিবার্য বা অবশ্যই ঘটবে তাকে অবশ্যম্ভাবী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:08.789Z'::timestamp
WHERE "id" = 98966;
UPDATE "Question" SET
  "question" = '‘আশীতিপর’ শব্দের অর্থ কী?',
  "options" = '["শীত সহ্য করতে অক্ষম ব্যক্তি","আশি বছরের বেশি বয়সী ব্যক্তি","শীতে কাতর নয় এমন ব্যক্তি","প্রাচীন ধ্যান ধারণায় বিশ্বাসী ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'আশি বছরের বেশি বয়সী ব্যক্তি',
  "explanation" = 'আশীতিপর বলতে সাধারণত ৮০ বছরের বেশি বয়স্ক ব্যক্তিকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:09.127Z'::timestamp
WHERE "id" = 98967;
UPDATE "Question" SET
  "question" = 'যে লেখক অন্যের ভাব, ভাষা প্রভৃতি চুরি করে নিজের নামে চালায়, তাকে বলা হয়-',
  "options" = '["লিপিকার","কুসীদজীবী","নকলবাজ","কুম্ভিলক"]'::jsonb,
  "correctAnswer" = 'কুম্ভিলক',
  "explanation" = 'অন্যের লেখা বা ভাব চুরি করে নিজের নামে চালিয়ে দেওয়া ব্যক্তিকে কুম্ভিলক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:09.392Z'::timestamp
WHERE "id" = 98968;
UPDATE "Question" SET
  "question" = 'রচয়িতার মূল গ্রন্থ হতে যারা প্রাচীন পাণ্ডুলিপি লিপিবদ্ধ করতেন, তাদের বলা হতো-',
  "options" = '["অনুবাদক","লিপিকার","লেখক","নকলনবিশ"]'::jsonb,
  "correctAnswer" = 'লিপিকার',
  "explanation" = 'মূল গ্রন্থ বা প্রাচীন পাণ্ডুলিপি যারা নকল করে বা হাতে লিখে সংরক্ষণ করতেন তাদের লিপিকার বলা হতো।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:09.656Z'::timestamp
WHERE "id" = 98969;
UPDATE "Question" SET
  "question" = '‘কর্ম সম্পাদনে পরিশ্রমী/অতিশয় দক্ষ’ বাক্যের সংকুচিত রূপ-',
  "options" = '["কর্মী","কর্মনিষ্ঠ","কর্মঠ","কর্মোদ্যমী"]'::jsonb,
  "correctAnswer" = 'কর্মঠ',
  "explanation" = 'কর্মে বা কাজে অত্যন্ত পারদর্শী বা পরিশ্রমীকে কর্মঠ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:09.922Z'::timestamp
WHERE "id" = 98970;
UPDATE "Question" SET
  "question" = 'উপস্থিত বুদ্ধি আছে যার-',
  "options" = '["বুদ্ধিমান","বুদ্ধিমতী","বিচক্ষণ","প্রত্যুৎপন্নমতি"]'::jsonb,
  "correctAnswer" = 'প্রত্যুৎপন্নমতি',
  "explanation" = 'যার তাৎক্ষণিক বা উপস্থিত বুদ্ধি রয়েছে তাকে প্রত্যুৎপন্নমতি বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:10.202Z'::timestamp
WHERE "id" = 98971;
UPDATE "Question" SET
  "question" = '‘নদী সিকস্তি’ কারা?',
  "options" = '["নদীর চর জাগলে যারা চর দখল করতে যায়","পূজা-পার্বণে যারা নদীতে স্নান করতে যায়","নদীতে জাল দিয়ে মাছ ধরার কাজে নিয়োজিত জনগণ","নদীর ভাঙনে সর্বস্বান্ত জনগণ"]'::jsonb,
  "correctAnswer" = 'নদীর ভাঙনে সর্বস্বান্ত জনগণ',
  "explanation" = 'নদীর ভাঙনে সর্বস্বান্ত বা ভিটেমাটি হারানো মানুষকে নদী সিকস্তি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:10.466Z'::timestamp
WHERE "id" = 98972;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘সম্মুখে অগ্রসর হয়ে অভ্যর্থনা’?',
  "options" = '["সংবর্ধনা","অভিনন্দন","প্রত্যুদগমন","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'প্রত্যুদগমন',
  "explanation" = 'সামনে এগিয়ে গিয়ে কাউকে সংবর্ধনা বা অভ্যর্থনা জানানোকে প্রত্যুদগমন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:10.731Z'::timestamp
WHERE "id" = 98973;
UPDATE "Question" SET
  "question" = '‘শোনা যায় এমন’ এক কথায় প্রকাশ করুন।',
  "options" = '["শ্রুতিগ্রাহ্য","শ্রুতিমধুর","শ্রুতিযোগ্য","শ্রুতিধর"]'::jsonb,
  "correctAnswer" = 'শ্রুতিগ্রাহ্য',
  "explanation" = 'যা সহজে শোনা যায় বা শ্রবণযোগ্য তাকে শ্রুতিগ্রাহ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:10.995Z'::timestamp
WHERE "id" = 98974;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘যে শুনেই মনে রাখতে পারে।’',
  "options" = '["মেধাবী","অশ্রুতপূর্ব","শ্রুতিধর","জাতিস্মর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'শ্রুতিধর',
  "explanation" = 'একবার শুনেই বা শুনেই মনে রাখতে পারে যে তাকে শ্রুতিধর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:11.262Z'::timestamp
WHERE "id" = 98975;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন : ‘শোনা মাত্র স্মরণ রাখতে পারে যে’-',
  "options" = '["শ্রুতিধর","অশ্রুতপূর্ব","মেধাবী","জাতিস্মর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'শ্রুতিধর',
  "explanation" = 'শোনার সাথে সাথে মনে রাখতে পারে এমন ব্যক্তিকে শ্রুতিধর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:11.524Z'::timestamp
WHERE "id" = 98976;
UPDATE "Question" SET
  "question" = 'গাছে উঠতে পটু যে- এককথায় কী হবে?',
  "options" = '["গাছো","গাছী","গেছো","আরোহী"]'::jsonb,
  "correctAnswer" = 'গেছো',
  "explanation" = 'গাছে চড়তে বা উঠতে পারদর্শী যে তাকে গেছো বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:11.792Z'::timestamp
WHERE "id" = 98977;
UPDATE "Question" SET
  "question" = '‘যিনি বক্তৃতা দানে পটু’ তাকে বলে-',
  "options" = '["বাকপটু","বাগ্মী","সুবক্তা","অনলবর্ষী"]'::jsonb,
  "correctAnswer" = 'বাগ্মী',
  "explanation" = 'যিনি সুন্দর ও সাবলীলভাবে বক্তৃতা দিতে পারেন তাকে বাগ্মী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:12.055Z'::timestamp
WHERE "id" = 98978;
UPDATE "Question" SET
  "question" = 'যার দুই হাত সমান চলে, তাকে কী বলে?',
  "options" = '["দু’হাতি","সমান তালী","সব্যসাচী","তবলা বাদক"]'::jsonb,
  "correctAnswer" = 'সব্যসাচী',
  "explanation" = 'দুই হাতেই সমান দক্ষতায় কাজ করতে পারে যে তাকে সব্যসাচী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:12.823Z'::timestamp
WHERE "id" = 98979;
UPDATE "Question" SET
  "question" = '‘যে সকল অত্যাচারই সয়ে যায়’ এক কথায় কী হবে?',
  "options" = '["সর্বসহা","সর্বসহকারী","সহকারী","অত্যাচারী"]'::jsonb,
  "correctAnswer" = 'সর্বসহা',
  "explanation" = 'সকল প্রকার নির্যাতন বা অত্যাচার নিঃশব্দে সহ্য করে যে তাকে সর্বসহা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:13.089Z'::timestamp
WHERE "id" = 98980;
UPDATE "Question" SET
  "question" = '‘সাপের খোলস’- বাক্য সংকোচন কী হবে?',
  "options" = '["নির্মোক","উরগ","কৃপ্তি","প্রাবক"]'::jsonb,
  "correctAnswer" = 'নির্মোক',
  "explanation" = 'সাপের খোলস ত্যাগ করা অংশকে নির্মোক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:13.357Z'::timestamp
WHERE "id" = 98981;
UPDATE "Question" SET
  "question" = '‘যার বাসস্থান নেই’- বাক্যের এক কথায় প্রকাশ কী?',
  "options" = '["অনিকেতন","উদাত্ত","অনুজ","একাহার"]'::jsonb,
  "correctAnswer" = 'অনিকেতন',
  "explanation" = 'যার স্থায়ী কোনো বাসস্থান বা ঘরবাড়ি নেই তাকে অনিকেতন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:14.153Z'::timestamp
WHERE "id" = 98983;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘যা লাফিয়ে চলে’-',
  "options" = '["উল্লম্ফ","লাফবাজ","দড়াবাজ","প্লবঙ্গ","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'প্লবঙ্গ',
  "explanation" = 'যা লাফিয়ে লাফিয়ে চলে (যেমন বানর বা ব্যাঙ) তাকে প্লবঙ্গ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:14.418Z'::timestamp
WHERE "id" = 98984;
UPDATE "Question" SET
  "question" = 'যা নিন্দার যোগ্য নয়-',
  "options" = '["নিন্দনীয়","প্রশংসনীয়","অনিন্দ্য","প্রশংসার যোগ্য"]'::jsonb,
  "correctAnswer" = 'অনিন্দ্য',
  "explanation" = 'যার কোনো নিন্দা বা ত্রুটি নেই অর্থাৎ যা নিন্দার যোগ্য নয় তা অনিন্দ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:14.686Z'::timestamp
WHERE "id" = 98985;
UPDATE "Question" SET
  "question" = '‘নৌকা চলাচলের যোগ্যে’কে এক কথায় কী বলে?',
  "options" = '["নাব্য","গভীর","নব্য","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'নাব্য',
  "explanation" = 'নৌকা চলাচলের উপযোগী নদী বা জলপথকে নাব্য নদী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:14.951Z'::timestamp
WHERE "id" = 98986;
UPDATE "Question" SET
  "question" = '‘রাত্রির শেষ ভাগ’ এক কথায়-',
  "options" = '["পররাত্র","মহানিশা","যামিনী","রাত্রিশেষ"]'::jsonb,
  "correctAnswer" = 'মহানিশা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:15.219Z'::timestamp
WHERE "id" = 98987;
UPDATE "Question" SET
  "question" = '‘কোনোভাবেই যা নিবারণ করা যায় না’- এক কথায় কী হবে?',
  "options" = '["অনিবার্য","অনন্যোপায়","অদম্য","অসম্ভব"]'::jsonb,
  "correctAnswer" = 'অনিবার্য',
  "explanation" = 'যা কোনোভাবেই আটকানো বা নিবারণ করা যায় না তা অনিবার্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:15.485Z'::timestamp
WHERE "id" = 98988;
UPDATE "Question" SET
  "question" = '‘যা অধ্যয়ন করা হয়েছে’- এক কথায় কী হবে?',
  "options" = '["পঠিত","অধীত","অধ্যয়িত","অধ্যায়িত"]'::jsonb,
  "correctAnswer" = 'অধীত',
  "explanation" = 'যা ইতিমধ্যে পড়া বা অধ্যয়ন করা হয়েছে তাকে অধীত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:15.751Z'::timestamp
WHERE "id" = 98989;
UPDATE "Question" SET
  "question" = '‘যা কষ্টে জয় করা যায়’- এক কথায় কী হবে?',
  "options" = '["কষ্টার্জিত","পরিশ্রমলব্ধ","দুর্জেয়","দুর্লভ"]'::jsonb,
  "correctAnswer" = 'দুর্জেয়',
  "explanation" = 'যাকে সহজে জয় করা যায় না বা কষ্টে জয় করতে হয় তা দুর্জেয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:16.116Z'::timestamp
WHERE "id" = 98990;
UPDATE "Question" SET
  "question" = '‘যাহা কষ্টে অর্জন করা যায়’ তাকে এক কথায় বলে-',
  "options" = '["দুর্জেয়","অদম্য","কষ্টার্জিত","পরিশ্রমলব্ধ"]'::jsonb,
  "correctAnswer" = 'কষ্টার্জিত',
  "explanation" = 'অনেক কষ্টে যা অর্জন করা হয় তা কষ্টার্জিত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:16.441Z'::timestamp
WHERE "id" = 98991;
UPDATE "Question" SET
  "question" = 'যা কষ্টে লাভ করা যায়-',
  "options" = '["অলভ্য","দুর্লভ","দুর্জেয়","কষ্টসাধ্য"]'::jsonb,
  "correctAnswer" = 'দুর্লভ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:16.837Z'::timestamp
WHERE "id" = 98992;
UPDATE "Question" SET
  "question" = '‘কর দান করে যে’-এক কথায়-',
  "options" = '["অধীন","আশ্রিত","করদ","প্রজা"]'::jsonb,
  "correctAnswer" = 'করদ',
  "explanation" = 'অন্য রাজ্য বা প্রভুকে যারা নিয়মিত কর বা খাজনা দেয় তাদের করদ রাজ্য বা করদ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:17.170Z'::timestamp
WHERE "id" = 98993;
UPDATE "Question" SET
  "question" = 'দান গ্রহণ করা উচিত নয় যার থেকে- তাকে এক কথায় কী বলে?',
  "options" = '["অচ্ছুত","অপ্রতিনিগ্রহ","দুহ","অবাচী"]'::jsonb,
  "correctAnswer" = 'অপ্রতিনিগ্রহ',
  "explanation" = 'যার কাছ থেকে দান গ্রহণ করা বারণ বা উচিত নয় তাকে অপ্রতিনিগ্রহ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:17.558Z'::timestamp
WHERE "id" = 98994;
UPDATE "Question" SET
  "question" = '‘যিনি অধিক কথা বলেন না’- এক কথায় কী হবে?',
  "options" = '["সংযত","মিতভাষী","অল্পভাষী","সন্ন্যাসী"]'::jsonb,
  "correctAnswer" = 'মিতভাষী',
  "explanation" = 'যিনি মেপে বা কম কথা বলেন তাকে মিতভাষী বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:17.919Z'::timestamp
WHERE "id" = 98995;
UPDATE "Question" SET
  "question" = '‘আমস্তক জলে নেমে স্নান’- এক কথায় কী হবে?',
  "options" = '["স্নান","প্রক্ষালন","অবগাহন","পদধৌত"]'::jsonb,
  "correctAnswer" = 'অবগাহন',
  "explanation" = 'জলে সম্পূর্ণ ডুবিয়ে বা নদী-পুষ্করিণীতে নেমে স্নান করাকে অবগাহন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:18.275Z'::timestamp
WHERE "id" = 98996;
UPDATE "Question" SET
  "question" = '‘যে বহু বিষয় জানে’ এক কথায়-',
  "options" = '["বহুদর্শী","সর্বজ্ঞ","সবজান্তা","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'বহুদর্শী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:18.548Z'::timestamp
WHERE "id" = 98997;
UPDATE "Question" SET
  "question" = '‘নষ্ট হওয়া স্বভাব যার’ তাকে কী বলে?',
  "options" = '["নষ্ট স্বভাব","ফেলনা","নশ্বর","ওপরের কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'নশ্বর',
  "explanation" = 'যার বিনষ্ট হওয়া স্বভাব তাকে নশ্বর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:18.812Z'::timestamp
WHERE "id" = 98998;
UPDATE "Question" SET
  "question" = 'যা পূর্বে ছিল এখন নেই- তাকে কী বলে?',
  "options" = '["অভূতপূর্ব","ভূতপূর্ব","অদৃষ্টপূর্ব","অনিবার্য"]'::jsonb,
  "correctAnswer" = 'ভূতপূর্ব',
  "explanation" = 'যা অতীতে ছিল কিন্তু বর্তমানে নেই তাকে ভূতপূর্ব বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:19.680Z'::timestamp
WHERE "id" = 99001;
UPDATE "Question" SET
  "question" = '‘খেয়া পার করে যে’ এর এক কথায় প্রকাশ কোনটি?',
  "options" = '["মাঝি","পাটনী","ঘাটাল","কর্ণধার"]'::jsonb,
  "correctAnswer" = 'পাটনী',
  "explanation" = 'খেয়াঘাটে নৌকা পারাপারকারীকে পাটনী বা মাঝি বলা হয় (এখানে পাটনী বিশেষভাবে প্রচলিত)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:19.944Z'::timestamp
WHERE "id" = 99002;
UPDATE "Question" SET
  "question" = 'যে পুরুষের এ যাবৎ দাড়ি-গোঁফ গজায়নি তাকে কী বলে?',
  "options" = '["অজাতশত্রু","অজাতমিত্র","অজাতশ্মশ্রু","বর্ণচোরা"]'::jsonb,
  "correctAnswer" = 'অজাতশ্মশ্রু',
  "explanation" = 'যার এখনো মুখে দাড়ি-গোঁফ গজায়নি তাকে অজাতশ্মশ্রু বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:20.277Z'::timestamp
WHERE "id" = 99003;
UPDATE "Question" SET
  "question" = 'যা চিরস্থায়ী নয়-',
  "options" = '["অস্থায়ী","চিরন্তন","ক্ষণস্থায়ী","নশ্বর"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:20.761Z'::timestamp
WHERE "id" = 99004;
UPDATE "Question" SET
  "question" = '‘আমার তুল্য’ এর বাক্য সংকোচন-',
  "options" = '["ঈদৃশ","তাদৃশ","মাদৃশ","তিদৃশ"]'::jsonb,
  "correctAnswer" = 'মাদৃশ',
  "explanation" = 'আমার মতো বা আমার তুল্য অর্থে ''মাদৃশ'' ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:21.032Z'::timestamp
WHERE "id" = 99005;
UPDATE "Question" SET
  "question" = '‘অকালে যাকে জাগরণ করা হয়’- এক কথায়-',
  "options" = '["অকুতোভয়","অনন্য সাধারণ","অঘটনঘটনপটীয়সী","অকালবোধন"]'::jsonb,
  "correctAnswer" = 'অকালবোধন',
  "explanation" = 'অসময়ে বা অকালে কোনো কিছু আহ্বান বা জাগরণ করাকে অকালবোধন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:21.367Z'::timestamp
WHERE "id" = 99006;
UPDATE "Question" SET
  "question" = 'যার আগমনের কোনো তিথি নেই - এক কথায় কী?',
  "options" = '["ভিখারী","অতিথি","শরণার্থী","একাদশে বৃহস্পতি"]'::jsonb,
  "correctAnswer" = 'অতিথি',
  "explanation" = 'আগমনের নির্দিষ্ট দিন বা তিথি নেই যার তিনি অতিথি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:21.697Z'::timestamp
WHERE "id" = 99007;
UPDATE "Question" SET
  "question" = 'যে ব্যক্তি এক ঘর থেকে অন্য ঘরে ভিক্ষা করে বেড়ায় তাকে এক কথায় বলা হয়-',
  "options" = '["মাধুকরী","পরিব্রাজক","মধুকর","পরগাছা"]'::jsonb,
  "correctAnswer" = 'মাধুকরী',
  "explanation" = 'বাড়ি বাড়ি ঘুরে ভিক্ষা করে জীবন ধারণ করাকে মাধুকরী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:21.984Z'::timestamp
WHERE "id" = 99008;
UPDATE "Question" SET
  "question" = '‘জানবার ইচ্ছা’- এ বাক্যটির বাক্য সংকোচন কী?',
  "options" = '["জিগীষা","জিজ্ঞাসা","জিঘাংসা","জুগুপ্সা"]'::jsonb,
  "correctAnswer" = 'জিজ্ঞাসা',
  "explanation" = 'কোনো কিছু জানার প্রবল ইচ্ছাকে জিজ্ঞাসা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:22.596Z'::timestamp
WHERE "id" = 99010;
UPDATE "Question" SET
  "question" = '‘গোপন করার ইচ্ছা’ এক কথায় প্রকাশকে কী বলে?',
  "options" = '["জিঘাংসা","জিগীষা","দিদৃক্ষা","জুগুপ্সা","লুকানো"]'::jsonb,
  "correctAnswer" = 'জুগুপ্সা',
  "explanation" = 'গোপন বা ঘৃণা করার ইচ্ছাকে জুগুপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:22.865Z'::timestamp
WHERE "id" = 99011;
UPDATE "Question" SET
  "question" = 'কোন বাক্যটির সংকোচন রূপ ‘জিগীষা’?',
  "options" = '["জানিবার ইচ্ছা","জয় করিবার ইচ্ছা","হনন করিবার ইচ্ছা","যুদ্ধ করিবার ইচ্ছা"]'::jsonb,
  "correctAnswer" = 'জয় করিবার ইচ্ছা',
  "explanation" = 'জয় করার তীব্র ইচ্ছাকে এক কথায় জিগীষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:23.271Z'::timestamp
WHERE "id" = 99012;
UPDATE "Question" SET
  "question" = '‘ভোজন করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["পেটুক","ভোজনবিলাসী","বুভুক্ষা","খাদক"]'::jsonb,
  "correctAnswer" = 'বুভুক্ষা',
  "explanation" = 'খাওয়ার ইচ্ছাকে বুভুক্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:24.117Z'::timestamp
WHERE "id" = 99013;
UPDATE "Question" SET
  "question" = '‘বলার ইচ্ছা’ কে এক কথায় কী বলে?',
  "options" = '["বিলেচ্ছা","বলেচ্ছা","বলব","বিবক্ষা"]'::jsonb,
  "correctAnswer" = 'বিবক্ষা',
  "explanation" = 'কিছু বলার ইচ্ছাকে এক কথায় বিবক্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:24.385Z'::timestamp
WHERE "id" = 99014;
UPDATE "Question" SET
  "question" = '‘হনন করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["হননেচ্ছা","জিঘাংসা","হত্যা","অদম্য"]'::jsonb,
  "correctAnswer" = 'জিঘাংসা',
  "explanation" = 'কাউকে হত্যা বা হনন করার ইচ্ছাকে জিঘাংসা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:25.415Z'::timestamp
WHERE "id" = 99015;
UPDATE "Question" SET
  "question" = '‘নিন্দা করার ইচ্ছা’- এর এক কথায় প্রকাশ কী হবে?',
  "options" = '["নিন্দার্য","নিদ্দিচ্ছা","জুগুপ্সা","কোনোটিই নয়","নিন্দনীয়"]'::jsonb,
  "correctAnswer" = 'জুগুপ্সা',
  "explanation" = 'নিন্দা বা ঘৃণা করার ইচ্ছাকে জুগুপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:25.791Z'::timestamp
WHERE "id" = 99016;
UPDATE "Question" SET
  "question" = '‘বিশ্বজনের হিতকর’ -এককথায় কী হবে?',
  "options" = '["বিশ্বজনীন","সর্বজনীন","সার্বজনীন","হিতৈষী"]'::jsonb,
  "correctAnswer" = 'বিশ্বজনীন',
  "explanation" = 'সমগ্র বিশ্বের জন্য হিতকর যা তা বিশ্বজনীন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:26.111Z'::timestamp
WHERE "id" = 99017;
UPDATE "Question" SET
  "question" = '‘সর্বজনের হিতকর’ -এককথায় কী বলে? অথবা, ‘সকলের জন্য প্রযোজ্য’ এককথায় কী হবে?',
  "options" = '["সর্বজনীন","সার্বজনীন","বিশ্বজনীন","সর্বহিতকর"]'::jsonb,
  "correctAnswer" = 'সর্বজনীন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:26.450Z'::timestamp
WHERE "id" = 99018;
UPDATE "Question" SET
  "question" = '‘যা নিবারণ করা যায় না’- এর কথায় কী হবে?',
  "options" = '["নিবারিত","নির্বাণ","নিবারণযোগ্য","দুর্নিবার"]'::jsonb,
  "correctAnswer" = 'দুর্নিবার',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:26.717Z'::timestamp
WHERE "id" = 99019;
UPDATE "Question" SET
  "question" = '‘যা বলা হয়নি’- এক কথায় হবে-',
  "options" = '["অবহিত","অনুক্ত","অবাচ্য","উল্লেখিত"]'::jsonb,
  "correctAnswer" = 'অনুক্ত',
  "explanation" = 'যা পূর্বে বলা হয়নি বা ব্যক্ত করা হয়নি তা অনুক্ত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:27.158Z'::timestamp
WHERE "id" = 99020;
UPDATE "Question" SET
  "question" = '‘যার কোনো উপায় নেই’ এক কথায় কী হবে?',
  "options" = '["নাচার","নিরুপায়","অনন্যোপায়","অনুপায়"]'::jsonb,
  "correctAnswer" = 'নিরুপায়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:27.990Z'::timestamp
WHERE "id" = 99023;
UPDATE "Question" SET
  "question" = '‘এক বিষয়ে যার চিত্ত নিবিষ্ট’ এক কথায় হবে-',
  "options" = '["একাগ্রচিত্ত","একমনা","অন্যমনো","মনোযোগী"]'::jsonb,
  "correctAnswer" = 'একাগ্রচিত্ত',
  "explanation" = 'এক জায়গায় মন বা চিত্ত যার নিবিষ্ট তাকে একাগ্রচিত্ত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:29.409Z'::timestamp
WHERE "id" = 99025;
UPDATE "Question" SET
  "question" = '‘যে বিষয়ে কোনো বিতর্ক নেই’-',
  "options" = '["নির্বাক","হতবাক","কোনোটিই নয়","অবিতর্কিত"]'::jsonb,
  "correctAnswer" = 'অবিতর্কিত',
  "explanation" = 'যার ওপর কোনো বিতর্ক বা দ্বিমত নেই তা অবিতর্কিত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:29.699Z'::timestamp
WHERE "id" = 99026;
UPDATE "Question" SET
  "question" = '‘যা দমন করা যায় না’ এক কথায় হবে-',
  "options" = '["দুর্দমনীয়","দুর্দম","অদম্য","অসম্ভব"]'::jsonb,
  "correctAnswer" = 'অদম্য',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:30.340Z'::timestamp
WHERE "id" = 99028;
UPDATE "Question" SET
  "question" = '‘আপনাকে পণ্ডিত মনে করে যে’- এক কথায় কী হবে?',
  "options" = '["অতিপণ্ডিত","মহাপণ্ডিত","পণ্ডিত নেতা","পণ্ডিতমন্য"]'::jsonb,
  "correctAnswer" = 'পণ্ডিতমন্য',
  "explanation" = 'নিজে খুব পণ্ডিত এমন ভাব করে যে তাকে পণ্ডিতমন্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:30.832Z'::timestamp
WHERE "id" = 99029;
UPDATE "Question" SET
  "question" = '‘ইহা লোকে যা সামান্য নয়’- এক কথায় কী হবে?',
  "options" = '["অনন্যসাধারণ","অলৌকসামান্য","অলৌকিকসামান্য","আলোলসামান্য"]'::jsonb,
  "correctAnswer" = 'অনন্যসাধারণ',
  "explanation" = 'যা সাধারণের চেয়ে সম্পূর্ণ আলাদা ও অসাধারণ তাকে অনন্যসাধারণ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:31.232Z'::timestamp
WHERE "id" = 99030;
UPDATE "Question" SET
  "question" = '‘স্থায়ী ঠিকানা নেই যার’ এক কথায় প্রকাশ কোনটি?',
  "options" = '["বাস্তুবাসী","ঠিকানাবিহীন","টোকাই","উদাস্তু"]'::jsonb,
  "correctAnswer" = 'উদাস্তু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:31.559Z'::timestamp
WHERE "id" = 99031;
UPDATE "Question" SET
  "question" = '‘যে বাস্তু থেকে উচ্ছেদ হয়েছে’- এক কথায় কী হবে?',
  "options" = '["উদাস্তু","বস্তিহীন","সর্বহারা","কাঙাল"]'::jsonb,
  "correctAnswer" = 'উদাস্তু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:31.821Z'::timestamp
WHERE "id" = 99032;
UPDATE "Question" SET
  "question" = 'যে ভূমিতে ফসল জন্মায় না- এক কথায় কী হবে?',
  "options" = '["পতিত","বন্ধ্যা","অনুর্বর","উর্বর"]'::jsonb,
  "correctAnswer" = 'অনুর্বর',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:32.392Z'::timestamp
WHERE "id" = 99034;
UPDATE "Question" SET
  "question" = 'মাটির মত রং যার-',
  "options" = '["মেটো","মাটিয়া","মেটে","খাকি"]'::jsonb,
  "correctAnswer" = 'মেটে',
  "explanation" = 'মাটির রঙের মতো বোঝাতে মেটে রং বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:32.895Z'::timestamp
WHERE "id" = 99035;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন : ‘মৃত্তিকা দিয়ে তৈরি’',
  "options" = '["মৃণ্ময়","মেটেল","চিন্ময়","মন্ময়"]'::jsonb,
  "correctAnswer" = 'মৃণ্ময়',
  "explanation" = 'মাটি দিয়ে তৈরি যেকোনো মূর্তিকে মৃণ্ময় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:33.187Z'::timestamp
WHERE "id" = 99036;
UPDATE "Question" SET
  "question" = '‘যা মূল্য দিয়ে বিচার করা যায় না’- এক কথায় প্রকাশ কী হবে?',
  "options" = '["দামি","অমূল্য","মূল্যবান","মূল্যতুল্য"]'::jsonb,
  "correctAnswer" = 'অমূল্য',
  "explanation" = 'যার কোনো নির্দিষ্ট মূল্য নির্ধারণ করা যায় না বা অত্যন্ত মূল্যবান তাকে অমূল্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:33.602Z'::timestamp
WHERE "id" = 99037;
UPDATE "Question" SET
  "question" = '‘যার প্রকৃত বর্ণ ধরা যায় না’- বাক্যটির এক কথায় প্রকাশ নিচের কোন শব্দটি দ্বারা?',
  "options" = '["বর্ণহীন","বর্ণচোরা","বর্ণলোভা","বর্ণক্ষীণ"]'::jsonb,
  "correctAnswer" = 'বর্ণচোরা',
  "explanation" = 'যার আসল রূপ বা চরিত্র বোঝা যায় না তাকে বর্ণচোরা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:33.868Z'::timestamp
WHERE "id" = 99038;
UPDATE "Question" SET
  "question" = '‘চৈত্র মাসের ফসল’- এর বাক্য সংকোচন কী?',
  "options" = '["চৈত্রী","ত্রিফসলা","চৈতালি","চৈফসলী"]'::jsonb,
  "correctAnswer" = 'চৈতালি',
  "explanation" = 'চৈত্র মাসে যে ফসল কাটা হয় তাকে চৈতালি ফসল বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:34.190Z'::timestamp
WHERE "id" = 99039;
UPDATE "Question" SET
  "question" = '‘ঋষির ন্যায়’ - এক শব্দে প্রকাশ?',
  "options" = '["ঋষিক","ঋষিতুল্য","ঋষিকল্প","ঋষিভজ"]'::jsonb,
  "correctAnswer" = 'ঋষিতুল্য',
  "explanation" = 'ঋষির মতো বা ঋষির ন্যায় গুণসম্পন্নকে ঋষিতুল্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:34.480Z'::timestamp
WHERE "id" = 99040;
UPDATE "Question" SET
  "question" = '‘শত্রুকে দমন করে যে’ এক কথায় প্রকাশ করুন।',
  "options" = '["শত্রুঘ্ন","অরিদম","শত্রুহন্তা","কতুম্ব"]'::jsonb,
  "correctAnswer" = 'অরিদম',
  "explanation" = 'শত্রুকে দমনকারীকে অরিদম বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:34.754Z'::timestamp
WHERE "id" = 99041;
UPDATE "Question" SET
  "question" = '‘যার আকার কুৎসিত’ এক কথায় প্রকাশ করুন।',
  "options" = '["কুশ্রী","বিশ্রী","কদর্য","কদাকার"]'::jsonb,
  "correctAnswer" = 'কদর্য',
  "explanation" = 'কুৎসিত আকার বা গঠনকে কদর্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:35.282Z'::timestamp
WHERE "id" = 99043;
UPDATE "Question" SET
  "question" = 'সঠিক বাক্য সংকোচন ‘বাচাল’ এর পুরো বাক্য কোনটি?',
  "options" = '["যেখানে বেশি বলা হয়েছে","যে বেশি কথা বলে","বেশি গল্প বলে","যেখানে বেশি লোক আছে"]'::jsonb,
  "correctAnswer" = 'যে বেশি কথা বলে',
  "explanation" = 'যে ব্যক্তি খুব বেশি কথা বলে তাকে বাচাল বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:35.677Z'::timestamp
WHERE "id" = 99044;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : দ্বারে থাকে যে =',
  "options" = '["দ্বাররক্ষী","দৌবারিক","দ্বারিকা","দারোয়ান"]'::jsonb,
  "correctAnswer" = 'দৌবারিক',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:36.352Z'::timestamp
WHERE "id" = 99046;
UPDATE "Question" SET
  "question" = '‘কথায় বর্ণনা করা যায় না’ – এ বাক্যের সংক্ষিপ্ত রূপ কী?',
  "options" = '["বর্ণনাতীত","অনির্বচনীয়","অবর্ণনীয়","নির্বচনীয়"]'::jsonb,
  "correctAnswer" = 'অবর্ণনীয়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:37.011Z'::timestamp
WHERE "id" = 99048;
UPDATE "Question" SET
  "question" = '‘খেচর’ কোনটি?',
  "options" = '["জলচারী","আকাশচারী","স্থলচারী"]'::jsonb,
  "correctAnswer" = 'আকাশচারী',
  "explanation" = 'আকাশে বিচরণকারী প্রাণীকে খেচর বা আকাশচারী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:37.734Z'::timestamp
WHERE "id" = 99050;
UPDATE "Question" SET
  "question" = '‘জলে চরে যে’- এক কথায় প্রকাশ করুন -',
  "options" = '["জলচর","জলজ","জলীয়","জলচরা"]'::jsonb,
  "correctAnswer" = 'জলচর',
  "explanation" = 'জলে বসবাস বা বিচরণকারী প্রাণীকে জলচর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:37.997Z'::timestamp
WHERE "id" = 99051;
UPDATE "Question" SET
  "question" = '‘শত্রুকে পীড়া দেয় যে’ - এর সঠিক বাক্য সংকোচন হলো-',
  "options" = '["শত্রুঘ্ন","শত্রুহন্তা","পরন্তপ","জিঘাংসা"]'::jsonb,
  "correctAnswer" = 'পরন্তপ',
  "explanation" = 'শত্রুকে সন্তাপ বা পীড়া দেয় যে তাকে পরন্তপ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:38.260Z'::timestamp
WHERE "id" = 99052;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘মর্মকে পীড়া দেয় যা’।',
  "options" = '["মর্মন্তদ","মর্মভেদী","মর্মস্পর্শী","পীড়াদায়ক"]'::jsonb,
  "correctAnswer" = 'মর্মন্তদ',
  "explanation" = 'যা মর্ম বা হৃদয়কে তীব্রভাবে আহত বা পীড়া দেয় তা মর্মন্তদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:38.526Z'::timestamp
WHERE "id" = 99053;
UPDATE "Question" SET
  "question" = 'পায়ে হেঁটে গমন করে না যে -',
  "options" = '["প্লবগ","ভুজগ","সবকটি","পন্নগ"]'::jsonb,
  "correctAnswer" = 'পন্নগ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:39.343Z'::timestamp
WHERE "id" = 99055;
UPDATE "Question" SET
  "question" = '‘তিন মোহনার মিলন যেখানে’ – এক কথায় কী হবে?',
  "options" = '["তিন মোহনা","ত্রয়ী","ত্রিমোহনা","তেমোহনা"]'::jsonb,
  "correctAnswer" = 'ত্রিমোহনা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:39.871Z'::timestamp
WHERE "id" = 99057;
UPDATE "Question" SET
  "question" = '‘বুকে ভর দিয়ে চলে যে প্রাণী’ – এক কথায় প্রকাশ করুন।',
  "options" = '["পারগ","উরগ","বিহগ","মোরগ"]'::jsonb,
  "correctAnswer" = 'উরগ',
  "explanation" = 'বুকে ভর দিয়ে বা পেটে ভর দিয়ে চলে যে (যেমন সাপ) তাকে উরগ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:40.136Z'::timestamp
WHERE "id" = 99058;
UPDATE "Question" SET
  "question" = 'যে মেয়ের বিয়ে হয়নি - এর বাক্য সংকোচন কোনটি?',
  "options" = '["মৃতবৎসা","কৃতদার","অনুজা","অনূঢ়া"]'::jsonb,
  "correctAnswer" = 'অনূঢ়া',
  "explanation" = 'যার এখনো বিয়ে হয়নি এমন কুমারী মেয়েকে অনূঢ়া বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:40.759Z'::timestamp
WHERE "id" = 99060;
UPDATE "Question" SET
  "question" = '‘অনূঢ়া’ কোনটির বাক্য সংকোচন?',
  "options" = '["যে নারীর কোনো সন্তান হয় না","যে নারী বীর সন্তান প্রসব করে","যে নারীর সন্তান বাঁচে না","যে মেয়ের বিয়ে হয়নি"]'::jsonb,
  "correctAnswer" = 'যে মেয়ের বিয়ে হয়নি',
  "explanation" = 'যার বিয়ে হয়নি তাকে অনূঢ়া বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:41.038Z'::timestamp
WHERE "id" = 99061;
UPDATE "Question" SET
  "question" = '‘বীর সন্তান প্রসব করে যে নারী’- এক কথায় তাকে কী বলে?',
  "options" = '["বীরপুত্র","রত্নগর্ভা","স্বর্ণমাতা","বীরপ্রসূ"]'::jsonb,
  "correctAnswer" = 'বীরপ্রসূ',
  "explanation" = 'বীর সন্তান জন্মদানকারী নারীকে বীরপ্রসূ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:41.300Z'::timestamp
WHERE "id" = 99062;
UPDATE "Question" SET
  "question" = '‘মুক্তি পেতে ইচ্ছুক’ – এক কথায় কী হবে?',
  "options" = '["মুমুষু","মুমুক্ষু","মুমূর্ষু","মুমুক্ষা"]'::jsonb,
  "correctAnswer" = 'মুমুক্ষু',
  "explanation" = 'মুক্তি বা মোক্ষ লাভ করার ইচ্ছাকে মুমুক্ষু বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:41.680Z'::timestamp
WHERE "id" = 99063;
UPDATE "Question" SET
  "question" = '‘যে রোগ নির্ণয়ে হাতড়ে মরে’ – এক কথায় কী হবে?',
  "options" = '["অনভিজ্ঞ","অরিদম","হাতুড়ে","ওষধি"]'::jsonb,
  "correctAnswer" = 'হাতুড়ে',
  "explanation" = 'সঠিকভাবে চিকিৎসা বা রোগ নির্ণয় না করে আন্দাজে ওষুধ দেয় যে তাকে হাতুড়ে বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:41.950Z'::timestamp
WHERE "id" = 99064;
UPDATE "Question" SET
  "question" = 'যাদের বসতবাড়ি আছে কিন্তু কৃষি জমি নেই, তাদের কী বলে?',
  "options" = '["বর্গাচাষী","ক্ষুদ্র চাষী","ভূমিহীন চাষী","প্রান্তিক চাষী"]'::jsonb,
  "correctAnswer" = 'ক্ষুদ্র চাষী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:42.216Z'::timestamp
WHERE "id" = 99065;
UPDATE "Question" SET
  "question" = 'আকাশ ও পৃথিবীকে এক কথায় বলে :',
  "options" = '["ক্রন্দসী","রোদসী","আমশি","অতরস্পর্শী"]'::jsonb,
  "correctAnswer" = 'ক্রন্দসী',
  "explanation" = 'আকাশ ও পৃথিবীর অন্তরাল বা মধ্যবর্তী স্থানকে ক্রন্দসী বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:43.176Z'::timestamp
WHERE "id" = 99068;
UPDATE "Question" SET
  "question" = '‘জ্ঞানপাপী’ বলে-',
  "options" = '["জ্ঞানের বড়াই করে যে","সজ্ঞানে অন্যায় করে যে","অনেক জ্ঞান আছে যার","বাস্তবে জ্ঞানের প্রয়োগ করে না যে"]'::jsonb,
  "correctAnswer" = 'সজ্ঞানে অন্যায় করে যে',
  "explanation" = 'ভালো-মন্দ বা জ্ঞান থাকা সত্ত্বেও যারা জেনেশুনে অন্যায় করে তাদের জ্ঞানপাপী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:43.519Z'::timestamp
WHERE "id" = 99069;
UPDATE "Question" SET
  "question" = 'বাক্যটি এক কথায় প্রকাশ করুন- “পরিমিত ব্যয় করে যে”-',
  "options" = '["মিতব্যয়ী","কৃপণ","অপচয়কারী","বিলাসী"]'::jsonb,
  "correctAnswer" = 'মিতব্যয়ী',
  "explanation" = 'হিসাব করে বা পরিমিত খরচ করেন যিনি তাকে মিতব্যয়ী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:43.783Z'::timestamp
WHERE "id" = 99070;
UPDATE "Question" SET
  "question" = '‘যার কোনো কিছুতে ভয় নেই’ এক কথায় প্রকাশ কী?',
  "options" = '["অভয়","ভয়শূন্য","অকুতোভয়","নির্ভীক"]'::jsonb,
  "correctAnswer" = 'অকুতোভয়',
  "explanation" = 'কোনো কিছুতেই যার ভয় বা সংকোচ নেই তাকে অকুতোভয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:44.049Z'::timestamp
WHERE "id" = 99071;
UPDATE "Question" SET
  "question" = 'যে ব্যয় করতে কুণ্ঠাবোধ করে- এক কথায় প্রকাশ করলে হবে-',
  "options" = '["কৃপণ","ব্যয়কুণ্ঠ","মিতব্যয়ী","হিসেবী"]'::jsonb,
  "correctAnswer" = 'কৃপণ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:44.313Z'::timestamp
WHERE "id" = 99072;
UPDATE "Question" SET
  "question" = '‘কী করতে হবে ভেবে পায় না’- এই অবস্থাকে কী বলে?',
  "options" = '["বিশ্বত","কিংকর্তব্যবিমূঢ়","লজ্জিত","সভাষিত"]'::jsonb,
  "correctAnswer" = 'কিংকর্তব্যবিমূঢ়',
  "explanation" = 'কী করা উচিত বা অনুচিত তা বুঝতে না পেরে দিশাহারা হয়ে পড়াকে কিংকর্তব্যবিমূঢ় বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:44.584Z'::timestamp
WHERE "id" = 99073;
UPDATE "Question" SET
  "question" = '‘আটপৌরে’ শব্দটির অর্থ কী?',
  "options" = '["যা পরা উচিত নয়","যা উৎসবে পরা উচিত","যা সবসময় পরার উপযোগী"]'::jsonb,
  "correctAnswer" = 'যা সবসময় পরার উপযোগী',
  "explanation" = 'ঘরে বা প্রতিদিন সাধারণ সময়ে পরার উপযোগী পোশাককে আটপৌরে বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:45.768Z'::timestamp
WHERE "id" = 99077;
UPDATE "Question" SET
  "question" = '‘যে মদের নেশা করে’ - এক কথায় প্রকাশ করুন-',
  "options" = '["মদপ্রেমিক","মদের নেশা","মদর","মাতাল"]'::jsonb,
  "correctAnswer" = 'মাতাল',
  "explanation" = 'মদের নেশায় আসক্ত বা পানকারীকে মাতাল বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:46.031Z'::timestamp
WHERE "id" = 99078;
UPDATE "Question" SET
  "question" = '‘পাখির ডাক’, এক কথায় প্রকাশ কর।',
  "options" = '["কেকা","হৈষা","কুজন","অজিন"]'::jsonb,
  "correctAnswer" = 'কুজন',
  "explanation" = 'পাখির ডাক-কে এক কথায় কুজন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:27.418Z'::timestamp
WHERE "id" = 99081;
UPDATE "Question" SET
  "question" = '‘হাতির ডাক’ এক কথায় প্রকাশ-',
  "options" = '["হৈষা","বৃংহিত","হুংকার","বৃক্কন"]'::jsonb,
  "correctAnswer" = 'বৃংহিত',
  "explanation" = 'হাতির ডাক এক কথায় ''বৃংহিত''।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:27.686Z'::timestamp
WHERE "id" = 99082;
UPDATE "Question" SET
  "question" = '‘বৃংহিত’ হলো:',
  "options" = '["ভেড়ার ডাক","ঘোড়ার ডাক","হস্তির ডাক","সিংহের ডাক","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'হস্তির ডাক',
  "explanation" = 'হস্তির ডাক বা হাতির ডাককে এক কথায় বৃংহিত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:28.089Z'::timestamp
WHERE "id" = 99083;
UPDATE "Question" SET
  "question" = 'কোনটি অশ্বের ডাক?',
  "options" = '["বৃংহতি","হৈষা","ক্রেকার","বৃক্কন"]'::jsonb,
  "correctAnswer" = 'হৈষা',
  "explanation" = 'অশ্ব বা ঘোড়ার ডাককে এক কথায় ''হৈষা'' বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:28.355Z'::timestamp
WHERE "id" = 99084;
UPDATE "Question" SET
  "question" = '‘ময়ূরের ডাক’ কে এক কথায় কী বলে?',
  "options" = '["কুহু","কেকা","কৃতি","কীর্তি"]'::jsonb,
  "correctAnswer" = 'কেকা',
  "explanation" = 'ময়ূরের ডাককে এক কথায় কেকা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:28.895Z'::timestamp
WHERE "id" = 99086;
UPDATE "Question" SET
  "question" = '‘নাদ’ শব্দের অর্থ কী?',
  "options" = '["মেঘের ডাক","বাঘের ডাক","সিংহের ডাক","ময়ূরের ডাক"]'::jsonb,
  "correctAnswer" = 'সিংহের ডাক',
  "explanation" = 'সিংহ বা বড় পশুর গর্জনমূলক ডাককে নাদ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:29.233Z'::timestamp
WHERE "id" = 99087;
UPDATE "Question" SET
  "question" = '‘মকমক’ হলো -',
  "options" = '["মথমল","ঝকমক করা","চকচক করা","ব্যাঙের ডাক"]'::jsonb,
  "correctAnswer" = 'ব্যাঙের ডাক',
  "explanation" = 'ব্যাঙের ডাককে এক কথায় মকমক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:29.805Z'::timestamp
WHERE "id" = 99089;
UPDATE "Question" SET
  "question" = '‘নূপুরের ধ্বনি’ - এক কথায় কী বলে?',
  "options" = '["শিঞ্জন","রূমঝুম","ঝংকার","নিক্কন"]'::jsonb,
  "correctAnswer" = 'নিক্কন',
  "explanation" = 'নূপুরের বা মধুর ধ্বনিকে এক কথায় নিক্কন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:30.462Z'::timestamp
WHERE "id" = 99091;
UPDATE "Question" SET
  "question" = '‘অব্যক্ত মধুর ধ্বনি’ কে এক কথায় বলে -',
  "options" = '["রিনিঝিনি","শিপ্রন","কলতান","নিকূণ"]'::jsonb,
  "correctAnswer" = 'শিপ্রন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:30.867Z'::timestamp
WHERE "id" = 99092;
UPDATE "Question" SET
  "question" = 'যা কোথাও উঁচু কোথাও নিচু - এক কথায় কী বলে?',
  "options" = '["বন্ধুর","বর্ধিষ্ণু","প্রত্যুদগমন","মেদুর"]'::jsonb,
  "correctAnswer" = 'বন্ধুর',
  "explanation" = 'যা কোথাও উঁচু কোথাও নিচু তাকে বন্ধুর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:31.662Z'::timestamp
WHERE "id" = 99093;
UPDATE "Question" SET
  "question" = 'কোথাও উন্নত কোথাও অবনত -',
  "options" = '["বন্ধুর","বর্ধিষ্ণু","প্রত্যুদগমন","মেদুর"]'::jsonb,
  "correctAnswer" = 'বন্ধুর',
  "explanation" = 'উঁচু-নিচু বা অসমান ভূমিকে এক কথায় বন্ধুর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:31.927Z'::timestamp
WHERE "id" = 99094;
UPDATE "Question" SET
  "question" = '‘কষ্টে অতিক্রম করা যায় যা’ -',
  "options" = '["দুর্নিবার","দুর্লভ","বধুর","দুরতিক্রম্য","দুর্গম"]'::jsonb,
  "correctAnswer" = 'দুরতিক্রম্য',
  "explanation" = 'যা কষ্টে অতিক্রম করা যায়, তা দুরতিক্রম্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:32.192Z'::timestamp
WHERE "id" = 99095;
UPDATE "Question" SET
  "question" = '‘যা সহজে অতিক্রম করা যায় না’-এর বাক্যাংশের সংক্ষিপ্ত রূপ কী?',
  "options" = '["অনতিক্রম্য","অলঙ্ঘ্য","দুরতিক্রম্য","দুর্গম"]'::jsonb,
  "correctAnswer" = 'দুরতিক্রম্য',
  "explanation" = 'যা সহজে বা কষ্টে অতিক্রম করা যায় না তাকে দুরতিক্রম্য বা অনতিক্রম্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:32.460Z'::timestamp
WHERE "id" = 99096;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘যা কষ্টে নিবারণ করা যায়’',
  "options" = '["নিবার্য","দুর্নিবার","অনিবার্য","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'দুর্নিবার',
  "explanation" = 'যা কষ্টে নিবারণ করা যায় তা দুর্নিবার।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:32.817Z'::timestamp
WHERE "id" = 99097;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন- যা সহজে উত্তীর্ণ হওয়া যায় না-',
  "options" = '["দুর্গম","দুস্তর","দুর্জয়","দুর্লভ"]'::jsonb,
  "correctAnswer" = 'দুস্তর',
  "explanation" = 'যা সহজে উত্তীর্ণ হওয়া যায় না তা দুস্তর।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:33.123Z'::timestamp
WHERE "id" = 99098;
UPDATE "Question" SET
  "question" = '‘অক্ষির সমীপে’ এর সংক্ষেপণ হলো-',
  "options" = '["সমক্ষ","পরোক্ষ","প্রত্যক্ষ","নিরপেক্ষ"]'::jsonb,
  "correctAnswer" = 'সমক্ষ',
  "explanation" = 'অক্ষির সমীপে এক কথায় সমক্ষ বা প্রত্যক্ষ (সরাসরি অর্থে সমক্ষ)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:33.747Z'::timestamp
WHERE "id" = 99100;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন - ‘চক্ষুর সম্মুখে সংঘটিত’',
  "options" = '["প্রত্যক্ষ","চাক্ষুষ","চর্ব্য","সম্মুখে"]'::jsonb,
  "correctAnswer" = 'চাক্ষুষ',
  "explanation" = 'চোখের সামনে সংঘটিত ঘটনাকে চাক্ষুষ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:34.662Z'::timestamp
WHERE "id" = 99101;
UPDATE "Question" SET
  "question" = 'যার চক্ষু লজ্জা নেই-',
  "options" = '["চশমখোর","নির্লজ্জ","চান্দুস","চোষ্য"]'::jsonb,
  "correctAnswer" = 'নির্লজ্জ',
  "explanation" = 'যার চক্ষু বা লজ্জা নেই তাকে নির্লজ্জ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:34.926Z'::timestamp
WHERE "id" = 99102;
UPDATE "Question" SET
  "question" = 'যার জ্যোতি বেশিক্ষণ স্থায়ী হয় না, তাকে বলে-',
  "options" = '["রগ","অনসূয়া","ক্ষণপ্রভা","ক্ষণস্থায়ী জ্যোতি"]'::jsonb,
  "correctAnswer" = 'ক্ষণপ্রভা',
  "explanation" = 'যার জ্যোতি বেশিক্ষণ স্থায়ী হয় না তা ক্ষণপ্রভা বা বিদ্যুৎ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:35.285Z'::timestamp
WHERE "id" = 99103;
UPDATE "Question" SET
  "question" = 'যা স্থায়ী নয় -',
  "options" = '["অস্থায়ী","সততা","ক্ষণিক","বিশ্বাস"]'::jsonb,
  "correctAnswer" = 'অস্থায়ী',
  "explanation" = 'যা স্থায়ী নয় তা অস্থায়ী।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:35.592Z'::timestamp
WHERE "id" = 99104;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন: ‘অনুকরণ করার ইচ্ছা’',
  "options" = '["অনুচিকীর্ষা","অপচিকীর্ষা","অনুচিকীর্ষু","উপচিকীর্ষু"]'::jsonb,
  "correctAnswer" = 'অনুচিকীর্ষা',
  "explanation" = 'অনুকরণ করার ইচ্ছাকে এক কথায় অনুচিকীর্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:35.902Z'::timestamp
WHERE "id" = 99105;
UPDATE "Question" SET
  "question" = '‘উপকার করার ইচ্ছা’ এককথায়-',
  "options" = '["অপচিকীর্ষা","অপচিকীর্ষী","উপকার","অপকারী"]'::jsonb,
  "correctAnswer" = 'অপচিকীর্ষী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:36.209Z'::timestamp
WHERE "id" = 99106;
UPDATE "Question" SET
  "question" = '‘লাভ করার ইচ্ছা’কে এক কথায় কী বলে?',
  "options" = '["লোপ","লোভ","লিপ্সা","বুভুক্ষা"]'::jsonb,
  "correctAnswer" = 'লিপ্সা',
  "explanation" = 'কোনো কিছু লাভ করার তীব্র ইচ্ছাকে লিপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:36.514Z'::timestamp
WHERE "id" = 99107;
UPDATE "Question" SET
  "question" = 'যা বিনা যত্নে লাভ হয়েছে -',
  "options" = '["অযতলভ্য","অযত্নলব্ধ","অযতলব্ধ","অযত্নসংস্কৃত"]'::jsonb,
  "correctAnswer" = 'অযত্নলব্ধ',
  "explanation" = 'যা বিনা যত্নে বা সহজে লাভ করা হয়েছে তা অযত্নলব্ধ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:36.781Z'::timestamp
WHERE "id" = 99108;
UPDATE "Question" SET
  "question" = '‘যা বিনা যত্নে উৎপন্ন হয়েছে’-এর বাক্য সংকোচন কী হবে?',
  "options" = '["অযত্নলব্ধ","অযত্নসম্ভূত","অযত্নজাত","অনায়াসলব্ধ"]'::jsonb,
  "correctAnswer" = 'অযত্নসম্ভূত',
  "explanation" = 'বিনা যত্নে জন্ম বা উৎপন্ন হয়েছে যা তাকে অযত্নসম্ভূত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:37.117Z'::timestamp
WHERE "id" = 99109;
UPDATE "Question" SET
  "question" = '‘যা অনায়াসে লাভ করা যায়’ তা হলো-',
  "options" = '["সহজলভ্য","অনায়াসলভ্য","সুলভ","অদুল্লভ"]'::jsonb,
  "correctAnswer" = 'অনায়াসলভ্য',
  "explanation" = 'যা সহজে বা অনায়াসে লাভ করা যায় তা অনায়াসলভ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:37.445Z'::timestamp
WHERE "id" = 99110;
UPDATE "Question" SET
  "question" = '‘দেখবার ইচ্ছা’র এককথায় প্রকাশ-',
  "options" = '["বিবক্ষা","তিতিক্ষা","দীক্ষা","দিদৃক্ষা"]'::jsonb,
  "correctAnswer" = 'দিদৃক্ষা',
  "explanation" = 'দেখার ইচ্ছাকে এক কথায় দিদৃক্ষা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:37.708Z'::timestamp
WHERE "id" = 99111;
UPDATE "Question" SET
  "question" = '‘বেঁচে থাকার ইচ্ছা’ এককথায়-',
  "options" = '["দিদৃক্ষা","এষণা","জিগীষা","বাঞ্ছা"]'::jsonb,
  "correctAnswer" = 'এষণা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:37.970Z'::timestamp
WHERE "id" = 99112;
UPDATE "Question" SET
  "question" = '‘জিজীবিষা’ শব্দটি দিয়ে বোঝায়-',
  "options" = '["জয়ের ইচ্ছা","হত্যার ইচ্ছা","বেঁচে থাকার ইচ্ছা","শোনার ইচ্ছা"]'::jsonb,
  "correctAnswer" = 'বেঁচে থাকার ইচ্ছা',
  "explanation" = 'বেঁচে থাকার প্রবল ইচ্ছাকে এক কথায় জিজীবিষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:38.233Z'::timestamp
WHERE "id" = 99113;
UPDATE "Question" SET
  "question" = '‘যা প্রমাণ করা যায় না’ -',
  "options" = '["অদ্ভুতপূর্ব","অপ্রমেয়","অপ্রত্যক্ষ","অপসৃয়মাণ"]'::jsonb,
  "correctAnswer" = 'অপ্রমেয়',
  "explanation" = 'যা প্রমাণ করা যায় না তাকে অপ্রমেয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:38.503Z'::timestamp
WHERE "id" = 99114;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন- ‘পাওয়ার ইচ্ছা’',
  "options" = '["জিগীষা","ঈপ্সা","বুভুক্ষা","লিপ্সা"]'::jsonb,
  "correctAnswer" = 'ঈপ্সা',
  "explanation" = 'পাওয়ার ইচ্ছাকে এক কথায় ঈপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:39.047Z'::timestamp
WHERE "id" = 99116;
UPDATE "Question" SET
  "question" = '‘হরণ করার ইচ্ছা’ - এর এক কথায় প্রকাশযোগ্য রূপ-',
  "options" = '["জিহার্ষা","বিভ্রিমিষা","জুগুপ্সা","জুগুম্সা"]'::jsonb,
  "correctAnswer" = 'জিহার্ষা',
  "explanation" = 'হরণ করার ইচ্ছাকে জিহার্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:39.314Z'::timestamp
WHERE "id" = 99117;
UPDATE "Question" SET
  "question" = '‘যা চেটে খেতে হয়’ তা হলো-',
  "options" = '["চর্ব্য","চোষ্য","লেহ্য","পেয়"]'::jsonb,
  "correctAnswer" = 'লেহ্য',
  "explanation" = 'যা চেটে খেতে হয় তাকে লেহ্য খাদ্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:39.681Z'::timestamp
WHERE "id" = 99118;
UPDATE "Question" SET
  "question" = 'যা চুষে খাওয়া হয়-',
  "options" = '["লেহ্য","চুষ্য","চর্ব্য","পেয়"]'::jsonb,
  "correctAnswer" = 'চুষ্য',
  "explanation" = 'যা চুষে খাওয়া হয় তা চোষ্য বা চুষ্য বস্তু।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:39.943Z'::timestamp
WHERE "id" = 99119;
UPDATE "Question" SET
  "question" = '‘বরণের যোগ্য যিনি’ বাক্যটিকে এক কথায় প্রকাশ করুন।',
  "options" = '["বরেণ্য","বীরপুরুষ","বীর","বরণীয়"]'::jsonb,
  "correctAnswer" = 'বরেণ্য',
  "explanation" = 'বরণের যোগ্য যিনি তাকে বরেণ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:40.320Z'::timestamp
WHERE "id" = 99120;
UPDATE "Question" SET
  "question" = 'যা বলা হয়েছে- এক কথায় প্রকাশ করলে হবে-',
  "options" = '["বক্তব্য","বক্তৃতা","উক্ত","বিবৃতি"]'::jsonb,
  "correctAnswer" = 'উক্ত',
  "explanation" = 'যা বলা হয়েছে তা হলো ''উক্ত''।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:40.841Z'::timestamp
WHERE "id" = 99121;
UPDATE "Question" SET
  "question" = '‘যা বলা উচিত নয়’- কোন শব্দে বিধৃত?',
  "options" = '["কুকথ্য","অকথ্য","অসত্য","অযোগ্য"]'::jsonb,
  "correctAnswer" = 'অকথ্য',
  "explanation" = 'যা মুখে বলা উচিত নয় বা যা অকথ্য ভাষা তাকে অকথ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:41.419Z'::timestamp
WHERE "id" = 99123;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘দিন ও রাতের সন্ধিক্ষণ’',
  "options" = '["পূর্বাহ্ণ","সায়াহ্ণ","সন্ধ্যা","গোধূলি","অপরাহ্ণ"]'::jsonb,
  "correctAnswer" = 'গোধূলি',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:42.604Z'::timestamp
WHERE "id" = 99125;
UPDATE "Question" SET
  "question" = '‘দিনের আলো ও সন্ধ্যার আলোর মিলন’ এক কথায় -',
  "options" = '["সায়াহ্ণ","প্রদোষ","অপরাহ্ণ","গোধূলি"]'::jsonb,
  "correctAnswer" = 'গোধূলি',
  "explanation" = 'দিন ও সন্ধ্যার আলোর মিলনকালকে গোধূলি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:42.875Z'::timestamp
WHERE "id" = 99126;
UPDATE "Question" SET
  "question" = '‘যিনি ভালো ব্যাকরণ জানেন’- এক কথায় কী হয়?',
  "options" = '["ব্যাকরণবিদ","ব্যাকরণ বিশেষজ্ঞ","বৈয়াকরণ","বৈয়াকরণিক"]'::jsonb,
  "correctAnswer" = 'বৈয়াকরণ',
  "explanation" = 'যিনি ব্যাকরণ জানেন বা পণ্ডিত তাকে বৈয়াকরণ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:43.160Z'::timestamp
WHERE "id" = 99127;
UPDATE "Question" SET
  "question" = 'যিনি স্মৃতিশাস্ত্র জানেন, তাকে এক কথায় বলে-',
  "options" = '["স্মরুক","নির্ভয়","নৈয়ায়িক","স্মার্ত"]'::jsonb,
  "correctAnswer" = 'স্মার্ত',
  "explanation" = 'যিনি স্মৃতিশাস্ত্র জানেন বা চর্চা করেন তাকে স্মার্ত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:43.695Z'::timestamp
WHERE "id" = 99129;
UPDATE "Question" SET
  "question" = 'যে প্রবীণ নয়- তাকে এক কথায় কী বলে?',
  "options" = '["বৃদ্ধ","নবীন","শিশু","যুবতী"]'::jsonb,
  "correctAnswer" = 'নবীন',
  "explanation" = 'যা প্রবীণ বা প্রাচীন নয়, তাকে নবীন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:44.082Z'::timestamp
WHERE "id" = 99130;
UPDATE "Question" SET
  "question" = 'ইতিহাস বিষয়ে অভিজ্ঞ যিনি/ যিনি ইতিহাস জানেন -',
  "options" = '["ইতিহাসবেত্তা","ঐতিহাসিক","ইতিহাসবিদ","ইতিহাস রচয়িতা"]'::jsonb,
  "correctAnswer" = 'ইতিহাসবেত্তা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:44.431Z'::timestamp
WHERE "id" = 99131;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘ইতিহাস রচনা করেন যিনি’ -',
  "options" = '["ইতিহাসবেত্তা","ঐতিহাসিক","ইতিহাসবিদ","উপরের সবগুলো","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'ঐতিহাসিক',
  "explanation" = 'যিনি ইতিহাস রচনা করেন তাকে ঐতিহাসিক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:44.844Z'::timestamp
WHERE "id" = 99132;
UPDATE "Question" SET
  "question" = '‘ছন্দে নিপুণ যিনি’ এক কথায় কী হবে?',
  "options" = '["কবি","ছান্দসিক","ছন্দবেত্তা","ছন্দদাতা"]'::jsonb,
  "correctAnswer" = 'ছান্দসিক',
  "explanation" = 'ছন্দে যিনি নিপুণ তাকে ছান্দসিক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:45.254Z'::timestamp
WHERE "id" = 99133;
UPDATE "Question" SET
  "question" = '‘কৃতঘ্ন’ অর্থ কী?',
  "options" = '["যে উপকারীর অপকার করে","যে উপকারীর উপকার করে না","যে উপকারীর উপকার স্বীকার করে না","যে উপকারীর অপকার করে না"]'::jsonb,
  "correctAnswer" = 'যে উপকারীর উপকার স্বীকার করে না',
  "explanation" = 'যে ব্যক্তির উপকার স্বীকার করা হয় না বা অকৃতজ্ঞ, তাকে কৃতঘ্ন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:45.618Z'::timestamp
WHERE "id" = 99134;
UPDATE "Question" SET
  "question" = '‘বাঘের চামড়া’কে এক কথায় কী বলে-',
  "options" = '["অজিন","শিঞ্জন","কৃতি","কুতি"]'::jsonb,
  "correctAnswer" = 'অজিন',
  "explanation" = 'বাঘ বা পশুর চামড়াকে অজিন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:46.285Z'::timestamp
WHERE "id" = 99136;
UPDATE "Question" SET
  "question" = '‘একই গুরুর শিষ্য’ এক কথায় প্রকাশ কী?',
  "options" = '["সৈনদল","সতীর্থ","কামুক","আমগাছ"]'::jsonb,
  "correctAnswer" = 'সতীর্থ',
  "explanation" = 'একই গুরুর অধীনে যারা পড়াশোনা বা শিক্ষাগ্রহণ করে তাদের সতীর্থ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:46.644Z'::timestamp
WHERE "id" = 99137;
UPDATE "Question" SET
  "question" = 'চক্রের প্রান্তভাগকে এককথায় বলে-',
  "options" = '["চক্রেশ","চক্রসীমা","চক্রধারা","চক্রবিন্দু"]'::jsonb,
  "correctAnswer" = 'চক্রসীমা',
  "explanation" = 'চক্র বা বৃত্তের শেষ প্রান্তসীমাকে চক্রসীমা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:47.287Z'::timestamp
WHERE "id" = 99139;
UPDATE "Question" SET
  "question" = 'ফল পাকলে যে গাছ মারা যায়-',
  "options" = '["ঔষধি","ওষবধী","ঔষখী","ওষধি"]'::jsonb,
  "correctAnswer" = 'ওষধি',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:47.666Z'::timestamp
WHERE "id" = 99140;
UPDATE "Question" SET
  "question" = 'যে গাছে ফল ধরে কিন্তু ফুল ধরে না, তাকে এক কথায় কী বলে?',
  "options" = '["পরগাছা","আগাছা","বর্ণচোরা","বনস্পতি"]'::jsonb,
  "correctAnswer" = 'বনস্পতি',
  "explanation" = 'যে গাছগুলোর ফুল দেখা যায় না কিন্তু সরাসরি ফল ধরে তাদের বনস্পতি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:48.341Z'::timestamp
WHERE "id" = 99142;
UPDATE "Question" SET
  "question" = '‘একই সময়ে’ -এর সমার্থক -',
  "options" = '["সমসাময়িক","যুগপৎ","যুগংপত","বর্তমান"]'::jsonb,
  "correctAnswer" = 'যুগপৎ',
  "explanation" = 'একই সময়ে বা যুগপৎ সংঘটিত ঘটনা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:48.689Z'::timestamp
WHERE "id" = 99143;
UPDATE "Question" SET
  "question" = '‘যুগপৎ’ শব্দের অর্থ কী?',
  "options" = '["যুক্ত পথ","একই সময়ে","এক যুগের পর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'একই সময়ে',
  "explanation" = 'যুগপৎ অর্থ একই সময়ে বা একসাথে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:48.955Z'::timestamp
WHERE "id" = 99144;
UPDATE "Question" SET
  "question" = '‘একই সময়ে বর্তমান’ এ বাক্যের এক কথায় প্রকাশ হলো-',
  "options" = '["সমসাময়িক","যুগপৎ","সতীর্থ","যুগল"]'::jsonb,
  "correctAnswer" = 'সমসাময়িক',
  "explanation" = 'একই সময়ে বর্তমান বা বিদ্যমান থাকাকে সমসাময়িক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:49.224Z'::timestamp
WHERE "id" = 99145;
UPDATE "Question" SET
  "question" = 'যে ব্যক্তি কেবল নিজের বিষয়টিই চিন্তা করে তাকে বলা হয়-',
  "options" = '["আত্মভোলা","আত্মকেন্দ্রিক","আস্তিক","আত্মসর্বস্ব"]'::jsonb,
  "correctAnswer" = 'আত্মকেন্দ্রিক',
  "explanation" = 'যে নিজের স্বার্থ ও বিষয় নিয়ে ব্যস্ত থাকে তাকে আত্মকেন্দ্রিক বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:49.580Z'::timestamp
WHERE "id" = 99146;
UPDATE "Question" SET
  "question" = '‘পরকে প্রতিপালন করে যে’ এককথায় হবে-',
  "options" = '["পরভূত","পরভূৎ","প্রতিপালক","প্রতিপোষক"]'::jsonb,
  "correctAnswer" = 'পরভূৎ',
  "explanation" = 'অন্যকে প্রতিপালন করে বা অন্যের দ্বারা পোষিত হয় যা তাকে পরভূৎ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:50.298Z'::timestamp
WHERE "id" = 99147;
UPDATE "Question" SET
  "question" = 'যে স্ত্রীলোক/নারী প্রিয় কথা বলে, তাকে বলা হয়-',
  "options" = '["প্রিয়ংবদা","অবীরা","মধুকর","কেকা"]'::jsonb,
  "correctAnswer" = 'প্রিয়ংবদা',
  "explanation" = 'মিষ্টি বা প্রিয়ভাষিণী নারীকে এক কথায় প্রিয়ংবদা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:50.564Z'::timestamp
WHERE "id" = 99148;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন - ‘যে নারীর হাসি সুন্দর’',
  "options" = '["সরোজ","সুস্মিতা","অনসূয়া","সাবিত্রী"]'::jsonb,
  "correctAnswer" = 'সুস্মিতা',
  "explanation" = 'যার হাসি সুন্দর তাকে সুস্মিতা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:50.942Z'::timestamp
WHERE "id" = 99149;
UPDATE "Question" SET
  "question" = '‘যে রমণী/ নারীর স্বামী বিদেশে থাকে’ তাকে বলা হয়-',
  "options" = '["প্রোষিতভর্তৃকা","প্রহিতভর্তৃকা","প্রোষিতভার্য","প্রোষিতভর্তুকা"]'::jsonb,
  "correctAnswer" = 'প্রোষিতভর্তৃকা',
  "explanation" = 'প্রবাসে স্বামী অবস্থান করছে এমন নারীকে প্রোষিতভর্তৃকা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:51.587Z'::timestamp
WHERE "id" = 99151;
UPDATE "Question" SET
  "question" = 'যে স্বামীর স্ত্রী প্রবাসে থাকে- তাকে কী বলে?',
  "options" = '["প্রোষিতভর্তৃকা","প্রোষিতা","প্রবাসিনী","প্রোষিতপত্নীক"]'::jsonb,
  "correctAnswer" = 'প্রোষিতপত্নীক',
  "explanation" = 'যে পুরুষের স্ত্রী প্রবাসে থাকেন তাকে প্রোষিতপত্নীক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:51.850Z'::timestamp
WHERE "id" = 99152;
UPDATE "Question" SET
  "question" = 'সূর্যও যে নারীর মুখ দেখতে পারে না, তাকে এক কথায় কী বলে?',
  "options" = '["অদৃষ্টসূর্য","অসূর্যম্পশ্যা","অসূর্যদ্বষ্টা","অসূর্যপ্রেক্ষা"]'::jsonb,
  "correctAnswer" = 'অসূর্যম্পশ্যা',
  "explanation" = 'যে নারী সূর্যের আলো বা পুরুষের চোখের আড়ালে অন্দরমহলে থাকে তাকে অসূর্যম্পশ্যা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:52.909Z'::timestamp
WHERE "id" = 99153;
UPDATE "Question" SET
  "question" = 'যে নারীর সন্তান বাঁচে না, এক কথায় কী বলে?',
  "options" = '["মৃতমা","মৃত জননী","মৃতবৎসা","কাক বন্ধ্যা"]'::jsonb,
  "correctAnswer" = 'মৃতবৎসা',
  "explanation" = 'যে মায়ের সন্তান জন্ম নেওয়ার পরেই মারা যায় তাকে মৃতবৎসা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:53.194Z'::timestamp
WHERE "id" = 99154;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন, “যার স্ত্রী মারা গিয়েছে”?',
  "options" = '["বিধবা","বিপত্নীক","সপত্নীক","বিপদাঢ্য"]'::jsonb,
  "correctAnswer" = 'বিপত্নীক',
  "explanation" = 'যার স্ত্রী মারা গেছে তাকে বিপত্নীক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:53.474Z'::timestamp
WHERE "id" = 99155;
UPDATE "Question" SET
  "question" = '‘যে নারীর পতি নেই, পুত্রও নেই’ এককথায় কী হবে?',
  "options" = '["বিধবা","অবীরা","কাকবন্ধ্যা","পতিপুত্রহীনী"]'::jsonb,
  "correctAnswer" = 'অবীরা',
  "explanation" = 'স্বামী ও সন্তানহীন নারীকে অবীরা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:53.738Z'::timestamp
WHERE "id" = 99156;
UPDATE "Question" SET
  "question" = '‘পুরুষের কর্ণভূষণ’ এর সংকুচিত রূপ কোনটি?',
  "options" = '["পুরুষকর্ণ","পুরুষশালী","বীরবোলি","বীরবল"]'::jsonb,
  "correctAnswer" = 'পুরুষশালী',
  "explanation" = 'পুরুষের কানের বিশেষ ভূষণ বা কর্ণভূষণকে পুরুষশালী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:54.003Z'::timestamp
WHERE "id" = 99157;
UPDATE "Question" SET
  "question" = '‘যে ভবিষ্যৎ না ভেবেই কাজ করে’- একে এক পদে পরিণত করলে কোনটি হবে?',
  "options" = '["অপরিণামদর্শী","অবিবেচক","অবিমৃষ্যকারী","অকালজ্ঞানী"]'::jsonb,
  "correctAnswer" = 'অপরিণামদর্শী',
  "explanation" = 'পরিণাম বা ভবিষ্যৎ না ভেবে কাজ করে যে তাকে অপরিণামদর্শী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:54.628Z'::timestamp
WHERE "id" = 99159;
UPDATE "Question" SET
  "question" = 'ইন্দ্রিয়কে জয় করেছে যে -',
  "options" = '["ইন্দ্রজিৎ","জিতেন্দ্রিয়","সন্ন্যাসী","সন্যাসী"]'::jsonb,
  "correctAnswer" = 'জিতেন্দ্রিয়',
  "explanation" = 'যিনি নিজের ইন্দ্রিয় বা মনকে সংযত বা জয় করেছেন তাকে জিতেন্দ্রিয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:55.250Z'::timestamp
WHERE "id" = 99161;
UPDATE "Question" SET
  "question" = 'জয় সূচনা করে এরূপ তিথি-',
  "options" = '["শুভ তিথি","জয়োৎসব","জয়তিথি","জয়ন্তী"]'::jsonb,
  "correctAnswer" = 'শুভ তিথি',
  "explanation" = 'জয় বা শুভ সূচনার তিথিকে শুভ তিথি বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:56.353Z'::timestamp
WHERE "id" = 99163;
UPDATE "Question" SET
  "question" = 'ডায়মন্ড জুবলি (Diamond Jubilee) কত বছরে অনুষ্ঠিত হয়?',
  "options" = '["৫০ বছর","৬০ বছর","৮০ বছর","৭৫ বছর"]'::jsonb,
  "correctAnswer" = '৭৫ বছর',
  "explanation" = '৭৫ বছর পূর্তিতে ডায়মন্ড জুবলি বা হীরক জয়ন্তী উদযাপিত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:56.676Z'::timestamp
WHERE "id" = 99164;
UPDATE "Question" SET
  "question" = 'ষাট বছর পূর্ণ হওয়ার উৎসবকে এককথায় বলে:',
  "options" = '["হীরক জয়ন্তী","সুবর্ণ জয়ন্তী","রজত জয়ন্তী","প্ল্যাটিনাম জয়ন্তী"]'::jsonb,
  "correctAnswer" = 'রজত জয়ন্তী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:56.940Z'::timestamp
WHERE "id" = 99165;
UPDATE "Question" SET
  "question" = 'সুবর্ণ জয়ন্তী কত বছর পূর্তিতে পালিত হয়?',
  "options" = '["২৫ বছর","৫০ বছর","৬০ বছর","৭৫ বছর"]'::jsonb,
  "correctAnswer" = '৫০ বছর',
  "explanation" = '৫০ বছর পূর্তি উপলক্ষে সুবর্ণ জয়ন্তী পালিত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:57.214Z'::timestamp
WHERE "id" = 99166;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘এক থেকে শুরু করে ক্রমান্বয়ে’-',
  "options" = '["ক্রমাগত","একাদিক্রমে","ক্রমবিন্যাস","ক্রমিক","ক্রমবিকাশ"]'::jsonb,
  "correctAnswer" = 'একাদিক্রমে',
  "explanation" = 'এক থেকে শুরু করে ক্রমান্বয়ে বা একাদিক্রমে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:57.483Z'::timestamp
WHERE "id" = 99167;
UPDATE "Question" SET
  "question" = '‘প্রেক্ষিত’ শব্দের অর্থ -',
  "options" = '["দৃষ্টিকোণ","পর্যবেক্ষণ","প্রেক্ষাপট","দর্শন করা হয়েছে এমন"]'::jsonb,
  "correctAnswer" = 'দর্শন করা হয়েছে এমন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:57.750Z'::timestamp
WHERE "id" = 99168;
UPDATE "Question" SET
  "question" = 'দু’বার জন্ম যার -',
  "options" = '["দ্বিজ","আজন্ম্যা","দ্বিজন্যা","পুনর্জন্ম"]'::jsonb,
  "correctAnswer" = 'দ্বিজ',
  "explanation" = 'যার দুবার জন্ম হয়েছে (যেমন পাখি, ব্রাহ্মণ বা দাঁত) তাকে দ্বিজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:58.110Z'::timestamp
WHERE "id" = 99169;
UPDATE "Question" SET
  "question" = '‘পশ্চাতে জন্মেছে যে’ - তাকে এক কথায় কী বলে?',
  "options" = '["ছোট ভাই","সহোদর","অনুজ","সবকটি"]'::jsonb,
  "correctAnswer" = 'অনুজ',
  "explanation" = 'পরে বা পশ্চাতে জন্মগ্রহণ করেছে যে অর্থাৎ ছোট ভাই তাকে অনুজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:58.683Z'::timestamp
WHERE "id" = 99171;
UPDATE "Question" SET
  "question" = 'জন্মহীন-মৃত্যুহীন -',
  "options" = '["আমৃত্যু","অজ","অজেয়","অয়"]'::jsonb,
  "correctAnswer" = 'অজ',
  "explanation" = 'যার জন্ম ও মৃত্যু নেই তাকে অজ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:59.131Z'::timestamp
WHERE "id" = 99172;
UPDATE "Question" SET
  "question" = '‘শুভক্ষণে জন্ম যার’- বাক্যটিকে এককথায় কী বলে?',
  "options" = '["শুভজন্মা","ক্ষণজন্মা","বৃহস্পতিতে জন্ম","সুলক্ষণা"]'::jsonb,
  "correctAnswer" = 'ক্ষণজন্মা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:59.438Z'::timestamp
WHERE "id" = 99173;
UPDATE "Question" SET
  "question" = '‘পূর্বের জন্মের কথা স্মরণ আছে যার’ এককথায় বলা হয়-',
  "options" = '["পূর্বসূরী","জাতিস্মর","পাণ্ডিত্যস","তীক্ষ্ণধী"]'::jsonb,
  "correctAnswer" = 'জাতিস্মর',
  "explanation" = 'যার পূর্বজন্মের কথা মনে বা স্মরণ আছে তাকে জাতিস্মর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:59.700Z'::timestamp
WHERE "id" = 99174;
UPDATE "Question" SET
  "question" = '‘কর্মে যাহার ক্লান্তি নাই’ এই বাক্যাংশের সংক্ষিপ্ত রূপ কী?',
  "options" = '["ক্লান্তিহীন","অক্লান্ত","অক্লান্তকর্মী","অবিশ্রাম"]'::jsonb,
  "correctAnswer" = 'অক্লান্ত',
  "explanation" = 'কর্মে যার ক্লান্তি বা অবসাদ নেই তাকে অক্লান্ত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:39:59.961Z'::timestamp
WHERE "id" = 99175;
UPDATE "Question" SET
  "question" = '‘যাহা বপন করা হইয়াছে’- এটি নিম্ন কোন শব্দটিতে সংক্ষিপ্ত হয়েছে?',
  "options" = '["সুপ্ত","উক্ত","গুপ্ত","লুপ্ত"]'::jsonb,
  "correctAnswer" = 'উক্ত',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:00.261Z'::timestamp
WHERE "id" = 99176;
UPDATE "Question" SET
  "question" = '‘শহীদ’ শব্দের অর্থ কী?',
  "options" = '["বলি","আল্লাহ প্রদত্ত দ্বীন তথা ইসলাম কায়েম এবং রক্ষার জন্য যিনি যুদ্ধে নিহত হন","মৃত","খুন"]'::jsonb,
  "correctAnswer" = 'আল্লাহ প্রদত্ত দ্বীন তথা ইসলাম কায়েম এবং রক্ষার জন্য যিনি যুদ্ধে নিহত হন',
  "explanation" = 'ইসলামের বা দেশের তরে আত্মোৎসর্গকারীকে শহীদ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:00.538Z'::timestamp
WHERE "id" = 99177;
UPDATE "Question" SET
  "question" = '‘পা দুইবার জল’ সংকোচন করলে কী হয়?',
  "options" = '["পঙ্কজ","প্রিয়ংবদা","পাদপ","পাদা"]'::jsonb,
  "correctAnswer" = 'পাদা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:01.388Z'::timestamp
WHERE "id" = 99178;
UPDATE "Question" SET
  "question" = '‘যার কিছু নেই’ এক কথায় প্রকাশ করলে হবে-',
  "options" = '["ভিখারী","দরিদ্র","অসংস্কৃত","হৃতসর্বস্ব","অকিঞ্চন"]'::jsonb,
  "correctAnswer" = 'হৃতসর্বস্ব',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:02.008Z'::timestamp
WHERE "id" = 99180;
UPDATE "Question" SET
  "question" = '‘যা আঘাত পায়নি।’ বাক্যের এক পদে প্রকাশ রূপ কী?',
  "options" = '["অনঘাত","অনিরুদ্ধ","অনাঘাত","অনাহত"]'::jsonb,
  "correctAnswer" = 'অনাহত',
  "explanation" = 'যা আঘাত বা প্রতিঘাত পায়নি তাকে অনাহত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:02.617Z'::timestamp
WHERE "id" = 99182;
UPDATE "Question" SET
  "question" = '‘সম্পূর্ণরূপে বিবেচনা করা হয় নাই এমন’ এটিকে এক শব্দে প্রকাশ করা যায় কোন শব্দে?',
  "options" = '["অসামাপ্ত","অসমীক্ষিত","অসম্পূর্ণ","অসমর্থিত"]'::jsonb,
  "correctAnswer" = 'অসমীক্ষিত',
  "explanation" = 'ভালোভাবে বিচার বা বিবেচনা করা হয়নি যা তাকে অসমীক্ষিত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:02.879Z'::timestamp
WHERE "id" = 99183;
UPDATE "Question" SET
  "question" = 'যা অবশ্যই ঘটবে-',
  "options" = '["সম্ভাবনাময়","দুর্নিবার","সম্ভাব্য","অবশ্যম্ভাবী"]'::jsonb,
  "correctAnswer" = 'অবশ্যম্ভাবী',
  "explanation" = 'যা অনিবার্য বা অবশ্যই ঘটবে তাকে অবশ্যম্ভাবী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:03.239Z'::timestamp
WHERE "id" = 99184;
UPDATE "Question" SET
  "question" = '‘আশীতিপর’ শব্দের অর্থ কী?',
  "options" = '["শীত সহ্য করতে অক্ষম ব্যক্তি","আশি বছরের বেশি বয়সী ব্যক্তি","শীতে কাতর নয় এমন ব্যক্তি","প্রাচীন ধ্যান ধারণায় বিশ্বাসী ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'আশি বছরের বেশি বয়সী ব্যক্তি',
  "explanation" = 'আশীতিপর বলতে সাধারণত ৮০ বছরের বেশি বয়স্ক ব্যক্তিকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:03.550Z'::timestamp
WHERE "id" = 99185;
UPDATE "Question" SET
  "question" = 'যে লেখক অন্যের ভাব, ভাষা প্রভৃতি চুরি করে নিজের নামে চালায়, তাকে বলা হয়-',
  "options" = '["লিপিকার","কুসীদজীবী","নকলবাজ","কুম্ভিলক"]'::jsonb,
  "correctAnswer" = 'কুম্ভিলক',
  "explanation" = 'অন্যের লেখা বা ভাব চুরি করে নিজের নামে চালিয়ে দেওয়া ব্যক্তিকে কুম্ভিলক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:03.857Z'::timestamp
WHERE "id" = 99186;
UPDATE "Question" SET
  "question" = 'রচয়িতার মূল গ্রন্থ হতে যারা প্রাচীন পাণ্ডুলিপি লিপিবদ্ধ করতেন, তাদের বলা হতো-',
  "options" = '["অনুবাদক","লিপিকার","লেখক","নকলনবিশ"]'::jsonb,
  "correctAnswer" = 'লিপিকার',
  "explanation" = 'মূল গ্রন্থ বা প্রাচীন পাণ্ডুলিপি যারা নকল করে বা হাতে লিখে সংরক্ষণ করতেন তাদের লিপিকার বলা হতো।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:04.165Z'::timestamp
WHERE "id" = 99187;
UPDATE "Question" SET
  "question" = '‘কর্ম সম্পাদনে পরিশ্রমী/অতিশয় দক্ষ’ বাক্যের সংকুচিত রূপ-',
  "options" = '["কর্মী","কর্মনিষ্ঠ","কর্মঠ","কর্মোদ্যমী"]'::jsonb,
  "correctAnswer" = 'কর্মঠ',
  "explanation" = 'কর্মে বা কাজে অত্যন্ত পারদর্শী বা পরিশ্রমীকে কর্মঠ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:04.475Z'::timestamp
WHERE "id" = 99188;
UPDATE "Question" SET
  "question" = 'উপস্থিত বুদ্ধি আছে যার-',
  "options" = '["বুদ্ধিমান","বুদ্ধিমতী","বিচক্ষণ","প্রত্যুৎপন্নমতি"]'::jsonb,
  "correctAnswer" = 'প্রত্যুৎপন্নমতি',
  "explanation" = 'যার তাৎক্ষণিক বা উপস্থিত বুদ্ধি রয়েছে তাকে প্রত্যুৎপন্নমতি বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:04.784Z'::timestamp
WHERE "id" = 99189;
UPDATE "Question" SET
  "question" = '‘নদী সিকস্তি’ কারা?',
  "options" = '["নদীর চর জাগলে যারা চর দখল করতে যায়","পূজা-পার্বণে যারা নদীতে স্নান করতে যায়","নদীতে জাল দিয়ে মাছ ধরার কাজে নিয়োজিত জনগণ","নদীর ভাঙনে সর্বস্বান্ত জনগণ"]'::jsonb,
  "correctAnswer" = 'নদীর ভাঙনে সর্বস্বান্ত জনগণ',
  "explanation" = 'নদীর ভাঙনে সর্বস্বান্ত বা ভিটেমাটি হারানো মানুষকে নদী সিকস্তি বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:05.087Z'::timestamp
WHERE "id" = 99190;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘সম্মুখে অগ্রসর হয়ে অভ্যর্থনা’?',
  "options" = '["সংবর্ধনা","অভিনন্দন","প্রত্যুদগমন","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'প্রত্যুদগমন',
  "explanation" = 'সামনে এগিয়ে গিয়ে কাউকে সংবর্ধনা বা অভ্যর্থনা জানানোকে প্রত্যুদগমন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:05.401Z'::timestamp
WHERE "id" = 99191;
UPDATE "Question" SET
  "question" = '‘শোনা যায় এমন’ এক কথায় প্রকাশ করুন।',
  "options" = '["শ্রুতিগ্রাহ্য","শ্রুতিমধুর","শ্রুতিযোগ্য","শ্রুতিধর"]'::jsonb,
  "correctAnswer" = 'শ্রুতিগ্রাহ্য',
  "explanation" = 'যা সহজে শোনা যায় বা শ্রবণযোগ্য তাকে শ্রুতিগ্রাহ্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:05.709Z'::timestamp
WHERE "id" = 99192;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ কর : ‘যে শুনেই মনে রাখতে পারে।’',
  "options" = '["মেধাবী","অশ্রুতপূর্ব","শ্রুতিধর","জাতিস্মর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'শ্রুতিধর',
  "explanation" = 'একবার শুনেই বা শুনেই মনে রাখতে পারে যে তাকে শ্রুতিধর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:06.118Z'::timestamp
WHERE "id" = 99193;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন : ‘শোনা মাত্র স্মরণ রাখতে পারে যে’-',
  "options" = '["শ্রুতিধর","অশ্রুতপূর্ব","মেধাবী","জাতিস্মর","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'শ্রুতিধর',
  "explanation" = 'শোনার সাথে সাথে মনে রাখতে পারে এমন ব্যক্তিকে শ্রুতিধর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:06.380Z'::timestamp
WHERE "id" = 99194;
UPDATE "Question" SET
  "question" = 'গাছে উঠতে পটু যে- এককথায় কী হবে?',
  "options" = '["গাছো","গাছী","গেছো","আরোহী"]'::jsonb,
  "correctAnswer" = 'গেছো',
  "explanation" = 'গাছে চড়তে বা উঠতে পারদর্শী যে তাকে গেছো বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:06.643Z'::timestamp
WHERE "id" = 99195;
UPDATE "Question" SET
  "question" = '‘যিনি বক্তৃতা দানে পটু’ তাকে বলে-',
  "options" = '["বাকপটু","বাগ্মী","সুবক্তা","অনলবর্ষী"]'::jsonb,
  "correctAnswer" = 'বাগ্মী',
  "explanation" = 'যিনি সুন্দর ও সাবলীলভাবে বক্তৃতা দিতে পারেন তাকে বাগ্মী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:07.121Z'::timestamp
WHERE "id" = 99196;
UPDATE "Question" SET
  "question" = 'যার দুই হাত সমান চলে, তাকে কী বলে?',
  "options" = '["দু’হাতি","সমান তালী","সব্যসাচী","তবলা বাদক"]'::jsonb,
  "correctAnswer" = 'সব্যসাচী',
  "explanation" = 'দুই হাতেই সমান দক্ষতায় কাজ করতে পারে যে তাকে সব্যসাচী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:07.457Z'::timestamp
WHERE "id" = 99197;
UPDATE "Question" SET
  "question" = '‘যে সকল অত্যাচারই সয়ে যায়’ এক কথায় কী হবে?',
  "options" = '["সর্বসহা","সর্বসহকারী","সহকারী","অত্যাচারী"]'::jsonb,
  "correctAnswer" = 'সর্বসহা',
  "explanation" = 'সকল প্রকার নির্যাতন বা অত্যাচার নিঃশব্দে সহ্য করে যে তাকে সর্বসহা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:07.838Z'::timestamp
WHERE "id" = 99198;
UPDATE "Question" SET
  "question" = '‘সাপের খোলস’- বাক্য সংকোচন কী হবে?',
  "options" = '["নির্মোক","উরগ","কৃপ্তি","প্রাবক"]'::jsonb,
  "correctAnswer" = 'নির্মোক',
  "explanation" = 'সাপের খোলস ত্যাগ করা অংশকে নির্মোক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:08.177Z'::timestamp
WHERE "id" = 99199;
UPDATE "Question" SET
  "question" = '‘যার বাসস্থান নেই’- বাক্যের এক কথায় প্রকাশ কী?',
  "options" = '["অনিকেতন","উদাত্ত","অনুজ","একাহার"]'::jsonb,
  "correctAnswer" = 'অনিকেতন',
  "explanation" = 'যার স্থায়ী কোনো বাসস্থান বা ঘরবাড়ি নেই তাকে অনিকেতন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:09.512Z'::timestamp
WHERE "id" = 99201;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘যা লাফিয়ে চলে’-',
  "options" = '["উল্লম্ফ","লাফবাজ","দড়াবাজ","প্লবঙ্গ","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'প্লবঙ্গ',
  "explanation" = 'যা লাফিয়ে লাফিয়ে চলে (যেমন বানর বা ব্যাঙ) তাকে প্লবঙ্গ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:09.886Z'::timestamp
WHERE "id" = 99202;
UPDATE "Question" SET
  "question" = 'যা নিন্দার যোগ্য নয়-',
  "options" = '["নিন্দনীয়","প্রশংসনীয়","অনিন্দ্য","প্রশংসার যোগ্য"]'::jsonb,
  "correctAnswer" = 'অনিন্দ্য',
  "explanation" = 'যার কোনো নিন্দা বা ত্রুটি নেই অর্থাৎ যা নিন্দার যোগ্য নয় তা অনিন্দ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:10.232Z'::timestamp
WHERE "id" = 99203;
UPDATE "Question" SET
  "question" = '‘নৌকা চলাচলের যোগ্যে’কে এক কথায় কী বলে?',
  "options" = '["নাব্য","গভীর","নব্য","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'নাব্য',
  "explanation" = 'নৌকা চলাচলের উপযোগী নদী বা জলপথকে নাব্য নদী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:10.497Z'::timestamp
WHERE "id" = 99204;
UPDATE "Question" SET
  "question" = '‘রাত্রির শেষ ভাগ’ এক কথায়-',
  "options" = '["পররাত্র","মহানিশা","যামিনী","রাত্রিশেষ"]'::jsonb,
  "correctAnswer" = 'মহানিশা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:10.857Z'::timestamp
WHERE "id" = 99205;
UPDATE "Question" SET
  "question" = '‘কোনোভাবেই যা নিবারণ করা যায় না’- এক কথায় কী হবে?',
  "options" = '["অনিবার্য","অনন্যোপায়","অদম্য","অসম্ভব"]'::jsonb,
  "correctAnswer" = 'অনিবার্য',
  "explanation" = 'যা কোনোভাবেই আটকানো বা নিবারণ করা যায় না তা অনিবার্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:11.127Z'::timestamp
WHERE "id" = 99206;
UPDATE "Question" SET
  "question" = '‘যা অধ্যয়ন করা হয়েছে’- এক কথায় কী হবে?',
  "options" = '["পঠিত","অধীত","অধ্যয়িত","অধ্যায়িত"]'::jsonb,
  "correctAnswer" = 'অধীত',
  "explanation" = 'যা ইতিমধ্যে পড়া বা অধ্যয়ন করা হয়েছে তাকে অধীত বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:11.877Z'::timestamp
WHERE "id" = 99207;
UPDATE "Question" SET
  "question" = '‘যা কষ্টে জয় করা যায়’- এক কথায় কী হবে?',
  "options" = '["কষ্টার্জিত","পরিশ্রমলব্ধ","দুর্জেয়","দুর্লভ"]'::jsonb,
  "correctAnswer" = 'দুর্জেয়',
  "explanation" = 'যাকে সহজে জয় করা যায় না বা কষ্টে জয় করতে হয় তা দুর্জেয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:12.242Z'::timestamp
WHERE "id" = 99208;
UPDATE "Question" SET
  "question" = '‘যাহা কষ্টে অর্জন করা যায়’ তাকে এক কথায় বলে-',
  "options" = '["দুর্জেয়","অদম্য","কষ্টার্জিত","পরিশ্রমলব্ধ"]'::jsonb,
  "correctAnswer" = 'কষ্টার্জিত',
  "explanation" = 'অনেক কষ্টে যা অর্জন করা হয় তা কষ্টার্জিত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:12.521Z'::timestamp
WHERE "id" = 99209;
UPDATE "Question" SET
  "question" = 'যা কষ্টে লাভ করা যায়-',
  "options" = '["অলভ্য","দুর্লভ","দুর্জেয়","কষ্টসাধ্য"]'::jsonb,
  "correctAnswer" = 'দুর্লভ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:12.904Z'::timestamp
WHERE "id" = 99210;
UPDATE "Question" SET
  "question" = '‘কর দান করে যে’-এক কথায়-',
  "options" = '["অধীন","আশ্রিত","করদ","প্রজা"]'::jsonb,
  "correctAnswer" = 'করদ',
  "explanation" = 'অন্য রাজ্য বা প্রভুকে যারা নিয়মিত কর বা খাজনা দেয় তাদের করদ রাজ্য বা করদ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:13.349Z'::timestamp
WHERE "id" = 99211;
UPDATE "Question" SET
  "question" = 'দান গ্রহণ করা উচিত নয় যার থেকে- তাকে এক কথায় কী বলে?',
  "options" = '["অচ্ছুত","অপ্রতিনিগ্রহ","দুহ","অবাচী"]'::jsonb,
  "correctAnswer" = 'অপ্রতিনিগ্রহ',
  "explanation" = 'যার কাছ থেকে দান গ্রহণ করা বারণ বা উচিত নয় তাকে অপ্রতিনিগ্রহ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:13.616Z'::timestamp
WHERE "id" = 99212;
UPDATE "Question" SET
  "question" = '‘যিনি অধিক কথা বলেন না’- এক কথায় কী হবে?',
  "options" = '["সংযত","মিতভাষী","অল্পভাষী","সন্ন্যাসী"]'::jsonb,
  "correctAnswer" = 'মিতভাষী',
  "explanation" = 'যিনি মেপে বা কম কথা বলেন তাকে মিতভাষী বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:13.896Z'::timestamp
WHERE "id" = 99213;
UPDATE "Question" SET
  "question" = '‘আমস্তক জলে নেমে স্নান’- এক কথায় কী হবে?',
  "options" = '["স্নান","প্রক্ষালন","অবগাহন","পদধৌত"]'::jsonb,
  "correctAnswer" = 'অবগাহন',
  "explanation" = 'জলে সম্পূর্ণ ডুবিয়ে বা নদী-পুষ্করিণীতে নেমে স্নান করাকে অবগাহন বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:14.259Z'::timestamp
WHERE "id" = 99214;
UPDATE "Question" SET
  "question" = '‘যে বহু বিষয় জানে’ এক কথায়-',
  "options" = '["বহুদর্শী","সর্বজ্ঞ","সবজান্তা","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'বহুদর্শী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:14.675Z'::timestamp
WHERE "id" = 99215;
UPDATE "Question" SET
  "question" = '‘নষ্ট হওয়া স্বভাব যার’ তাকে কী বলে?',
  "options" = '["নষ্ট স্বভাব","ফেলনা","নশ্বর","ওপরের কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'নশ্বর',
  "explanation" = 'যার বিনষ্ট হওয়া স্বভাব তাকে নশ্বর বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:15.315Z'::timestamp
WHERE "id" = 99216;
UPDATE "Question" SET
  "question" = 'যা পূর্বে ছিল এখন নেই- তাকে কী বলে?',
  "options" = '["অভূতপূর্ব","ভূতপূর্ব","অদৃষ্টপূর্ব","অনিবার্য"]'::jsonb,
  "correctAnswer" = 'ভূতপূর্ব',
  "explanation" = 'যা অতীতে ছিল কিন্তু বর্তমানে নেই তাকে ভূতপূর্ব বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:16.225Z'::timestamp
WHERE "id" = 99219;
UPDATE "Question" SET
  "question" = '‘খেয়া পার করে যে’ এর এক কথায় প্রকাশ কোনটি?',
  "options" = '["মাঝি","পাটনী","ঘাটাল","কর্ণধার"]'::jsonb,
  "correctAnswer" = 'পাটনী',
  "explanation" = 'খেয়াঘাটে নৌকা পারাপারকারীকে পাটনী বা মাঝি বলা হয় (এখানে পাটনী বিশেষভাবে প্রচলিত)।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:16.849Z'::timestamp
WHERE "id" = 99220;
UPDATE "Question" SET
  "question" = 'যে পুরুষের এ যাবৎ দাড়ি-গোঁফ গজায়নি তাকে কী বলে?',
  "options" = '["অজাতশত্রু","অজাতমিত্র","অজাতশ্মশ্রু","বর্ণচোরা"]'::jsonb,
  "correctAnswer" = 'অজাতশ্মশ্রু',
  "explanation" = 'যার এখনো মুখে দাড়ি-গোঁফ গজায়নি তাকে অজাতশ্মশ্রু বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:17.235Z'::timestamp
WHERE "id" = 99221;
UPDATE "Question" SET
  "question" = 'যা চিরস্থায়ী নয়-',
  "options" = '["অস্থায়ী","চিরন্তন","ক্ষণস্থায়ী","নশ্বর"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:17.566Z'::timestamp
WHERE "id" = 99222;
UPDATE "Question" SET
  "question" = '‘আমার তুল্য’ এর বাক্য সংকোচন-',
  "options" = '["ঈদৃশ","তাদৃশ","মাদৃশ","তিদৃশ"]'::jsonb,
  "correctAnswer" = 'মাদৃশ',
  "explanation" = 'আমার মতো বা আমার তুল্য অর্থে ''মাদৃশ'' ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:17.948Z'::timestamp
WHERE "id" = 99223;
UPDATE "Question" SET
  "question" = '‘অকালে যাকে জাগরণ করা হয়’- এক কথায়-',
  "options" = '["অকুতোভয়","অনন্য সাধারণ","অঘটনঘটনপটীয়সী","অকালবোধন"]'::jsonb,
  "correctAnswer" = 'অকালবোধন',
  "explanation" = 'অসময়ে বা অকালে কোনো কিছু আহ্বান বা জাগরণ করাকে অকালবোধন বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:18.290Z'::timestamp
WHERE "id" = 99224;
UPDATE "Question" SET
  "question" = 'যার আগমনের কোনো তিথি নেই - এক কথায় কী?',
  "options" = '["ভিখারী","অতিথি","শরণার্থী","একাদশে বৃহস্পতি"]'::jsonb,
  "correctAnswer" = 'অতিথি',
  "explanation" = 'আগমনের নির্দিষ্ট দিন বা তিথি নেই যার তিনি অতিথি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:18.663Z'::timestamp
WHERE "id" = 99225;
UPDATE "Question" SET
  "question" = 'যে ব্যক্তি এক ঘর থেকে অন্য ঘরে ভিক্ষা করে বেড়ায় তাকে এক কথায় বলা হয়-',
  "options" = '["মাধুকরী","পরিব্রাজক","মধুকর","পরগাছা"]'::jsonb,
  "correctAnswer" = 'মাধুকরী',
  "explanation" = 'বাড়ি বাড়ি ঘুরে ভিক্ষা করে জীবন ধারণ করাকে মাধুকরী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:18.999Z'::timestamp
WHERE "id" = 99226;
UPDATE "Question" SET
  "question" = '‘জানবার ইচ্ছা’- এ বাক্যটির বাক্য সংকোচন কী?',
  "options" = '["জিগীষা","জিজ্ঞাসা","জিঘাংসা","জুগুপ্সা"]'::jsonb,
  "correctAnswer" = 'জিজ্ঞাসা',
  "explanation" = 'কোনো কিছু জানার প্রবল ইচ্ছাকে জিজ্ঞাসা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:19.575Z'::timestamp
WHERE "id" = 99228;
UPDATE "Question" SET
  "question" = '‘গোপন করার ইচ্ছা’ এক কথায় প্রকাশকে কী বলে?',
  "options" = '["জিঘাংসা","জিগীষা","দিদৃক্ষা","জুগুপ্সা","লুকানো"]'::jsonb,
  "correctAnswer" = 'জুগুপ্সা',
  "explanation" = 'গোপন বা ঘৃণা করার ইচ্ছাকে জুগুপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:20.451Z'::timestamp
WHERE "id" = 99229;
UPDATE "Question" SET
  "question" = 'কোন বাক্যটির সংকোচন রূপ ‘জিগীষা’?',
  "options" = '["জানিবার ইচ্ছা","জয় করিবার ইচ্ছা","হনন করিবার ইচ্ছা","যুদ্ধ করিবার ইচ্ছা"]'::jsonb,
  "correctAnswer" = 'জয় করিবার ইচ্ছা',
  "explanation" = 'জয় করার তীব্র ইচ্ছাকে এক কথায় জিগীষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:20.714Z'::timestamp
WHERE "id" = 99230;
UPDATE "Question" SET
  "question" = '‘ভোজন করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["পেটুক","ভোজনবিলাসী","বুভুক্ষা","খাদক"]'::jsonb,
  "correctAnswer" = 'বুভুক্ষা',
  "explanation" = 'খাওয়ার ইচ্ছাকে বুভুক্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:20.978Z'::timestamp
WHERE "id" = 99231;
UPDATE "Question" SET
  "question" = '‘বলার ইচ্ছা’ কে এক কথায় কী বলে?',
  "options" = '["বিলেচ্ছা","বলেচ্ছা","বলব","বিবক্ষা"]'::jsonb,
  "correctAnswer" = 'বিবক্ষা',
  "explanation" = 'কিছু বলার ইচ্ছাকে এক কথায় বিবক্ষা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:21.242Z'::timestamp
WHERE "id" = 99232;
UPDATE "Question" SET
  "question" = '‘হনন করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["হননেচ্ছা","জিঘাংসা","হত্যা","অদম্য"]'::jsonb,
  "correctAnswer" = 'জিঘাংসা',
  "explanation" = 'কাউকে হত্যা বা হনন করার ইচ্ছাকে জিঘাংসা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:21.506Z'::timestamp
WHERE "id" = 99233;
UPDATE "Question" SET
  "question" = '‘নিন্দা করার ইচ্ছা’- এর এক কথায় প্রকাশ কী হবে?',
  "options" = '["নিন্দার্য","নিদ্দিচ্ছা","জুগুপ্সা","কোনোটিই নয়","নিন্দনীয়"]'::jsonb,
  "correctAnswer" = 'জুগুপ্সা',
  "explanation" = 'নিন্দা বা ঘৃণা করার ইচ্ছাকে জুগুপ্সা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:21.802Z'::timestamp
WHERE "id" = 99234;
UPDATE "Question" SET
  "question" = '‘বিশ্বজনের হিতকর’ -এককথায় কী হবে?',
  "options" = '["বিশ্বজনীন","সর্বজনীন","সার্বজনীন","হিতৈষী"]'::jsonb,
  "correctAnswer" = 'বিশ্বজনীন',
  "explanation" = 'সমগ্র বিশ্বের জন্য হিতকর যা তা বিশ্বজনীন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:22.087Z'::timestamp
WHERE "id" = 99235;
UPDATE "Question" SET
  "question" = '‘সর্বজনের হিতকর’ -এককথায় কী বলে? অথবা, ‘সকলের জন্য প্রযোজ্য’ এককথায় কী হবে?',
  "options" = '["সর্বজনীন","সার্বজনীন","বিশ্বজনীন","সর্বহিতকর"]'::jsonb,
  "correctAnswer" = 'সর্বজনীন',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:22.355Z'::timestamp
WHERE "id" = 99236;
UPDATE "Question" SET
  "question" = '‘যা নিবারণ করা যায় না’- এর কথায় কী হবে?',
  "options" = '["নিবারিত","নির্বাণ","নিবারণযোগ্য","দুর্নিবার"]'::jsonb,
  "correctAnswer" = 'দুর্নিবার',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:22.617Z'::timestamp
WHERE "id" = 99237;
UPDATE "Question" SET
  "question" = '‘যা বলা হয়নি’- এক কথায় হবে-',
  "options" = '["অবহিত","অনুক্ত","অবাচ্য","উল্লেখিত"]'::jsonb,
  "correctAnswer" = 'অনুক্ত',
  "explanation" = 'যা পূর্বে বলা হয়নি বা ব্যক্ত করা হয়নি তা অনুক্ত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:22.985Z'::timestamp
WHERE "id" = 99238;
UPDATE "Question" SET
  "question" = '‘যার কোনো উপায় নেই’ এক কথায় কী হবে?',
  "options" = '["নাচার","নিরুপায়","অনন্যোপায়","অনুপায়"]'::jsonb,
  "correctAnswer" = 'নিরুপায়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:23.863Z'::timestamp
WHERE "id" = 99241;
UPDATE "Question" SET
  "question" = '‘এক বিষয়ে যার চিত্ত নিবিষ্ট’ এক কথায় হবে-',
  "options" = '["একাগ্রচিত্ত","একমনা","অন্যমনো","মনোযোগী"]'::jsonb,
  "correctAnswer" = 'একাগ্রচিত্ত',
  "explanation" = 'এক জায়গায় মন বা চিত্ত যার নিবিষ্ট তাকে একাগ্রচিত্ত বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:24.398Z'::timestamp
WHERE "id" = 99243;
UPDATE "Question" SET
  "question" = '‘যে বিষয়ে কোনো বিতর্ক নেই’-',
  "options" = '["নির্বাক","হতবাক","কোনোটিই নয়","অবিতর্কিত"]'::jsonb,
  "correctAnswer" = 'অবিতর্কিত',
  "explanation" = 'যার ওপর কোনো বিতর্ক বা দ্বিমত নেই তা অবিতর্কিত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:24.659Z'::timestamp
WHERE "id" = 99244;
UPDATE "Question" SET
  "question" = '‘যা দমন করা যায় না’ এক কথায় হবে-',
  "options" = '["দুর্দমনীয়","দুর্দম","অদম্য","অসম্ভব"]'::jsonb,
  "correctAnswer" = 'অদম্য',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:25.199Z'::timestamp
WHERE "id" = 99246;
UPDATE "Question" SET
  "question" = '‘আপনাকে পণ্ডিত মনে করে যে’- এক কথায় কী হবে?',
  "options" = '["অতিপণ্ডিত","মহাপণ্ডিত","পণ্ডিত নেতা","পণ্ডিতমন্য"]'::jsonb,
  "correctAnswer" = 'পণ্ডিতমন্য',
  "explanation" = 'নিজে খুব পণ্ডিত এমন ভাব করে যে তাকে পণ্ডিতমন্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:25.479Z'::timestamp
WHERE "id" = 99247;
UPDATE "Question" SET
  "question" = '‘ইহা লোকে যা সামান্য নয়’- এক কথায় কী হবে?',
  "options" = '["অনন্যসাধারণ","অলৌকসামান্য","অলৌকিকসামান্য","আলোলসামান্য"]'::jsonb,
  "correctAnswer" = 'অনন্যসাধারণ',
  "explanation" = 'যা সাধারণের চেয়ে সম্পূর্ণ আলাদা ও অসাধারণ তাকে অনন্যসাধারণ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:25.859Z'::timestamp
WHERE "id" = 99248;
UPDATE "Question" SET
  "question" = '‘স্থায়ী ঠিকানা নেই যার’ এক কথায় প্রকাশ কোনটি?',
  "options" = '["বাস্তুবাসী","ঠিকানাবিহীন","টোকাই","উদাস্তু"]'::jsonb,
  "correctAnswer" = 'উদাস্তু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:26.651Z'::timestamp
WHERE "id" = 99249;
UPDATE "Question" SET
  "question" = '‘যে বাস্তু থেকে উচ্ছেদ হয়েছে’- এক কথায় কী হবে?',
  "options" = '["উদাস্তু","বস্তিহীন","সর্বহারা","কাঙাল"]'::jsonb,
  "correctAnswer" = 'উদাস্তু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:27.297Z'::timestamp
WHERE "id" = 99250;
UPDATE "Question" SET
  "question" = 'যে ভূমিতে ফসল জন্মায় না- এক কথায় কী হবে?',
  "options" = '["পতিত","বন্ধ্যা","অনুর্বর","উর্বর"]'::jsonb,
  "correctAnswer" = 'অনুর্বর',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:27.878Z'::timestamp
WHERE "id" = 99252;
UPDATE "Question" SET
  "question" = 'মাটির মত রং যার-',
  "options" = '["মেটো","মাটিয়া","মেটে","খাকি"]'::jsonb,
  "correctAnswer" = 'মেটে',
  "explanation" = 'মাটির রঙের মতো বোঝাতে মেটে রং বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:28.221Z'::timestamp
WHERE "id" = 99253;
UPDATE "Question" SET
  "question" = 'বাক্য সংকোচন করুন : ‘মৃত্তিকা দিয়ে তৈরি’',
  "options" = '["মৃণ্ময়","মেটেল","চিন্ময়","মন্ময়"]'::jsonb,
  "correctAnswer" = 'মৃণ্ময়',
  "explanation" = 'মাটি দিয়ে তৈরি যেকোনো মূর্তিকে মৃণ্ময় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:28.526Z'::timestamp
WHERE "id" = 99254;
UPDATE "Question" SET
  "question" = '‘যা মূল্য দিয়ে বিচার করা যায় না’- এক কথায় প্রকাশ কী হবে?',
  "options" = '["দামি","অমূল্য","মূল্যবান","মূল্যতুল্য"]'::jsonb,
  "correctAnswer" = 'অমূল্য',
  "explanation" = 'যার কোনো নির্দিষ্ট মূল্য নির্ধারণ করা যায় না বা অত্যন্ত মূল্যবান তাকে অমূল্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:28.837Z'::timestamp
WHERE "id" = 99255;
UPDATE "Question" SET
  "question" = '‘যার প্রকৃত বর্ণ ধরা যায় না’- বাক্যটির এক কথায় প্রকাশ নিচের কোন শব্দটি দ্বারা?',
  "options" = '["বর্ণহীন","বর্ণচোরা","বর্ণলোভা","বর্ণক্ষীণ"]'::jsonb,
  "correctAnswer" = 'বর্ণচোরা',
  "explanation" = 'যার আসল রূপ বা চরিত্র বোঝা যায় না তাকে বর্ণচোরা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:29.106Z'::timestamp
WHERE "id" = 99256;
UPDATE "Question" SET
  "question" = '‘চৈত্র মাসের ফসল’- এর বাক্য সংকোচন কী?',
  "options" = '["চৈত্রী","ত্রিফসলা","চৈতালি","চৈফসলী"]'::jsonb,
  "correctAnswer" = 'চৈতালি',
  "explanation" = 'চৈত্র মাসে যে ফসল কাটা হয় তাকে চৈতালি ফসল বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:29.455Z'::timestamp
WHERE "id" = 99257;
UPDATE "Question" SET
  "question" = '‘ঋষির ন্যায়’ - এক শব্দে প্রকাশ?',
  "options" = '["ঋষিক","ঋষিতুল্য","ঋষিকল্প","ঋষিভজ"]'::jsonb,
  "correctAnswer" = 'ঋষিতুল্য',
  "explanation" = 'ঋষির মতো বা ঋষির ন্যায় গুণসম্পন্নকে ঋষিতুল্য বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:29.762Z'::timestamp
WHERE "id" = 99258;
UPDATE "Question" SET
  "question" = '‘শত্রুকে দমন করে যে’ এক কথায় প্রকাশ করুন।',
  "options" = '["শত্রুঘ্ন","অরিদম","শত্রুহন্তা","কতুম্ব"]'::jsonb,
  "correctAnswer" = 'অরিদম',
  "explanation" = 'শত্রুকে দমনকারীকে অরিদম বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:30.068Z'::timestamp
WHERE "id" = 99259;
UPDATE "Question" SET
  "question" = '‘যদি হয় সুজন তেঁতুল পাতায় ন’ জন’- প্রবচনটির অর্থ কি?',
  "options" = '["সৃজনেরা তেঁতুল পছন্দ করে","আসলে মুষল নেই, ঢেকিম্বরে চাঁদোয়া","সাজনে ডাটায় নুন জোটে না, মশূর ডালে ঘি","মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়"]'::jsonb,
  "correctAnswer" = 'মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়',
  "explanation" = 'মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়—এটাই ‘যদি হয় সুজন তেঁতুল পাতায় ন’ জন’ প্রবচনটির মূল অর্থ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:08.288Z'::timestamp
WHERE "id" = 99261;
UPDATE "Question" SET
  "question" = '‘পড়েছি মোগলের হাতে, খানা খেতে হবে সাথে।’ - প্রবচনটির অর্থ কি?',
  "options" = '["ভদ্র ব্যক্তির সঙ্গে খাদ্য খাওয়া","মোগলের সাথে বসে খাদ্য খাওয়া","সুদিন হঠাৎ ফিরে আসা","বিপদে পড়ে কাজ করা"]'::jsonb,
  "correctAnswer" = 'বিপদে পড়ে কাজ করা',
  "explanation" = 'বিপদে পড়ে কোনো কাজ করা বা বাধ্য হয়ে কোনো কিছু মেনে নেওয়া বোঝাতে এই প্রবচনটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:08.850Z'::timestamp
WHERE "id" = 99262;
UPDATE "Question" SET
  "question" = '‘অল্প বিদ্যা ভয়ংকরী’ - কোন শ্রেণির অন্তর্গত?',
  "options" = '["বাগধারা","প্রবাদ","বিশিষ্টার্থ শব্দ","বাগবিচিত্রা"]'::jsonb,
  "correctAnswer" = 'প্রবাদ',
  "explanation" = '‘অল্প বিদ্যা ভয়ংকরী’ একটি জনপ্রিয় প্রবাদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:09.692Z'::timestamp
WHERE "id" = 99264;
UPDATE "Question" SET
  "question" = '‘উভয় কুল রক্ষা’ অর্থে ব্যবহৃত প্রবচন কোনটি?',
  "options" = '["চাল না চুলো, ঢেঁকী না কুলো","কারো পৌষ মাস, কারও সর্বনাশ","বোঝার ওপর শাকের আঁটি","সাপও মরে, লাঠিও না ভাঙে"]'::jsonb,
  "correctAnswer" = 'সাপও মরে, লাঠিও না ভাঙে',
  "explanation" = '‘সাপও মরে, লাঠিও না ভাঙে’ প্রবচনটি উভয় কুল রক্ষা বা উভয়পক্ষ অক্ষুণ্ণ রাখার ক্ষেত্রে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:10.268Z'::timestamp
WHERE "id" = 99266;
UPDATE "Question" SET
  "question" = '‘উচিত কথায় মামা বেজার’- এটি যে শ্রেণির প্রবাদ-',
  "options" = '["সমালোচনামূলক","অভিজ্ঞতাবাচক","নীতিমূলক","ব্যঙ্গাত্মক"]'::jsonb,
  "correctAnswer" = 'সমালোচনামূলক',
  "explanation" = 'সত্যি বা উচিত কথা বললে অনেকে বেজার হয়, যা সমালোচনামূলক প্রবাদের অন্তর্ভুক্ত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:10.542Z'::timestamp
WHERE "id" = 99267;
UPDATE "Question" SET
  "question" = '‘ঘরের শত্রু বিভীষণ’ বাগধারাটির অর্থ-',
  "options" = '["বন্ধুভাবাপন্ন","শত্রু","রাবণের ভাই","যে গৃহ বিবাদ করে"]'::jsonb,
  "correctAnswer" = 'যে গৃহ বিবাদ করে',
  "explanation" = 'ঘরের ভেতরে থেকে যারা গোপন শত্রুতা বা গৃহবিবাদ সৃষ্টি করে, তাদের ‘ঘরের শত্রু বিভীষণ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:10.809Z'::timestamp
WHERE "id" = 99268;
UPDATE "Question" SET
  "question" = '‘জুতো সেলাই থেকে চণ্ডীপাঠ’ কথাটি কি অর্থে ব্যবহৃত হয়?',
  "options" = '["ছোটবড় যাবতীয় কাজ করা","ভাগ্য চিরসঙ্গী","কারো সুসময়, কারো দুঃসময়","সুযোগের সদ্ব্যবহার করা"]'::jsonb,
  "correctAnswer" = 'ছোটবড় যাবতীয় কাজ করা',
  "explanation" = 'ছোট থেকে শুরু করে যেকোনো বড় বা সব ধরনের কাজ করা বোঝাতে এই প্রবচনটি আসে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:11.075Z'::timestamp
WHERE "id" = 99269;
UPDATE "Question" SET
  "question" = '‘ঝিকে মেরে বৌকে শেখানো’- বাক্যটির অর্থ কি?',
  "options" = '["বৌ ও ঝিকে একই সাথে মারা","একজনকে বকা দিয়ে অপরকে শিক্ষা দেওয়া","স্ত্রীকে কিছু না বলে মেয়েকে মারা","কাজের মেয়েকে শাস্তি দিয়ে স্ত্রীকে শেখানো"]'::jsonb,
  "correctAnswer" = 'একজনকে বকা দিয়ে অপরকে শিক্ষা দেওয়া',
  "explanation" = 'পরোক্ষভাবে কাউকে ভর্ৎসনা করে আসল ব্যক্তিকে শিক্ষা দেওয়া বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:11.341Z'::timestamp
WHERE "id" = 99270;
UPDATE "Question" SET
  "question" = '‘ধরি মাছ না ছুঁই পানি’ বাগধারাটির সঠিক অর্থ কি?',
  "options" = '["পানিতে হাত না দিয়ে মাছ ধরা","কৌশলে কার্যোদ্ধার","বিপদ এড়ানো","নিজেকে চালাক মনে করা"]'::jsonb,
  "correctAnswer" = 'কৌশলে কার্যোদ্ধার',
  "explanation" = 'কোনো ঝুঁকি না নিয়ে বা অত্যন্ত কৌশলে নিজের কাজ হাসিল করাকে ‘ধরি মাছ না ছুঁই পানি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:11.897Z'::timestamp
WHERE "id" = 99272;
UPDATE "Question" SET
  "question" = '‘কৌশলে কার্যোদ্ধার’- কোনটির অর্থ?',
  "options" = '["গাছে তুলে মই কাড়া","এক ক্ষুরে মাথা মোড়ানো","ধরি মাছ না ছুঁই পানি","আকাশের চাঁদ হাতে পাওয়া"]'::jsonb,
  "correctAnswer" = 'ধরি মাছ না ছুঁই পানি',
  "explanation" = 'অত্যন্ত কৌশলে কাজ উদ্ধার করা বোঝাতে ''ধরি মাছ না ছুঁই পানি'' বাগধারাটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:12.161Z'::timestamp
WHERE "id" = 99273;
UPDATE "Question" SET
  "question" = '“পাপের ধন প্রায়শ্চিত্তে যায়”-এই প্রবাদটির অর্থ কি?',
  "options" = '["অসদুপায়ে অর্জিত ধন অসদুপায়েই নষ্ট হয়","বোঝার ওপর শাকের আঁটি","নাচতে না জানলে উঠান বাঁকা","যম, জামাই, ভাগিনা-এই তিন নয় আপনা"]'::jsonb,
  "correctAnswer" = 'অসদুপায়ে অর্জিত ধন অসদুপায়েই নষ্ট হয়',
  "explanation" = 'অন্যায্য বা পাপের মাধ্যমে উপার্জিত অর্থ শেষ পর্যন্ত অপচয় বা বাড়ে না, বরং ক্ষতির মাধ্যমেই শেষ হয়ে যায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:12.428Z'::timestamp
WHERE "id" = 99274;
UPDATE "Question" SET
  "question" = '‘পর্বতের মুষিক প্রসব’ প্রবচনের অর্থ-',
  "options" = '["বিপুল উদ্যোগে তুচ্ছ অর্জন","বহু প্রত্যাশিত অর্জন","বিরাট আয়োজন","গুরুতর বিষয় খুঁজে পাওয়া"]'::jsonb,
  "correctAnswer" = 'বিপুল উদ্যোগে তুচ্ছ অর্জন',
  "explanation" = 'বিরাট আয়োজন বা বড় আয়োজনের বিপরীতে সামান্য বা তুচ্ছ ফল পাওয়াকে ‘পর্বতের মুষিক প্রসব’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:12.696Z'::timestamp
WHERE "id" = 99275;
UPDATE "Question" SET
  "question" = '“বনেরা বনে সুন্দর, শিশুরা মাতৃক্রোড়ে” উক্তিটির প্রকৃত তাৎপর্য হচ্ছে-',
  "options" = '["বনের পশু বনে থাকতেই ভালোবাসে","আদিবাসী মানুষ অরণ্য জনপদে বাস করে","জীবমাত্রই স্বাভাবিক অবস্থানে সুন্দর","প্রকৃতির রূপ-সৌন্দর্য আদি ও অকৃত্রিম"]'::jsonb,
  "correctAnswer" = 'জীবমাত্রই স্বাভাবিক অবস্থানে সুন্দর',
  "explanation" = 'এই প্রবচন বা উক্তির মূল তাৎপর্য হলো প্রত্যেক জীব তার নিজ নিজ স্বাভাবিক পরিবেশে সবচেয়ে সুন্দর দেখায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:12.977Z'::timestamp
WHERE "id" = 99276;
UPDATE "Question" SET
  "question" = '‘দশচক্রে ভগবান ভূত’ প্রবাদে ভগবান কে?',
  "options" = '["ঈশ্বর","কৃষ্ণ","ভগবানের প্রেত","ভগবান নামের এক ভৃত্য"]'::jsonb,
  "correctAnswer" = 'ঈশ্বর',
  "explanation" = 'লোকমুখে প্রচলিত বিশ্বাস অনুযায়ী বহু মানুষের চক্রান্তে সত্য বা ঈশ্বরতুল্য ব্যক্তিও কলঙ্কিত হতে পারে অর্থে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:13.251Z'::timestamp
WHERE "id" = 99277;
UPDATE "Question" SET
  "question" = '‘দশচক্রে ভগবান ভূত’ প্রবাদটি কি অর্থ বোঝায়?',
  "options" = '["একতাই শক্তি, একা অসম্ভব","দশ জনের চক্রান্তে ন্যায়কে অন্যায় করা","প্রয়োজনে নিকৃষ্ট জিনিসের ব্যবহার","দশ জনের চক্রান্তে ভগবানকে মিথ্যা প্রমাণ করা"]'::jsonb,
  "correctAnswer" = 'দশ জনের চক্রান্তে ন্যায়কে অন্যায় করা',
  "explanation" = 'চক্রান্ত বা কুৎসার মাধ্যমে সত্যকে মিথ্যা বা ন্যায়কে অন্যায় হিসেবে প্রতিষ্ঠিত করা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:13.519Z'::timestamp
WHERE "id" = 99278;
UPDATE "Question" SET
  "question" = '‘সময়ের কাজে না লাগালে অসময়ে পথে ফেরানো কঠিন’—এই অর্থের সাথে প্রযোজ্য প্রবচন কোনটি?',
  "options" = '["নির্গুণ পুরুষের ভোজন সার, করেন সদাই মার মার","উঠতি মূলো পত্তনেই চেনা যায়","নদী, নারী, শৃঙ্খধারী- এ তিনে না বিশ্বাস করি","কাঁচায় না নোয়ালে বাঁশ, পাকলে করে ঠাস ঠাস"]'::jsonb,
  "correctAnswer" = 'কাঁচায় না নোয়ালে বাঁশ, পাকলে করে ঠাস ঠাস',
  "explanation" = 'সময়মতো সঠিক শিক্ষা বা শোধন না করলে পরবর্তীতে তা আর সংশোধন করা যায় না।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:13.787Z'::timestamp
WHERE "id" = 99279;
UPDATE "Question" SET
  "question" = '‘ধর্মের কল বাতাসে নড়ে’ অর্থ বৈশিষ্ট্যের দিক থেকে কোন ধরনের প্রবাদ?',
  "options" = '["সাধারণ অভিজ্ঞতা বাচক","নীতিমূলক","ইতিকথামূলক","মানবচরিত্র সমালোচনামূলক"]'::jsonb,
  "correctAnswer" = 'নীতিমূলক',
  "explanation" = 'ধর্মের সত্যতা বা ন্যায়ের জয় আপনিই প্রকাশ পায়, যা নীতিমূলক প্রবাদের অংশ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:14.094Z'::timestamp
WHERE "id" = 99280;
UPDATE "Question" SET
  "question" = '‘গুণহীনের বৃথা আস্ফালন’ - এর অর্থ নিচের কোন প্রবাদের সাহায্যে বোঝানো যায়?',
  "options" = '["কানা ছেলের নাম পদ্মলোচন","অসার লোকের তর্জন গর্জন সার","ঘুঘু দেখেছ, ফাঁদ দেখনি","আসলে মুষল নেই, টেঁকি ঘরে চাঁদোয়া"]'::jsonb,
  "correctAnswer" = 'অসার লোকের তর্জন গর্জন সার',
  "explanation" = 'গুণহীন বা জ্ঞানহীন মানুষের বড় বড় কথা বা আস্ফালন বোঝাতে এই প্রবাদটি খাটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:14.363Z'::timestamp
WHERE "id" = 99281;
UPDATE "Question" SET
  "question" = '‘কপাল গুঁতো গোপাল ঠাকুর’ প্রবাদটির অর্থ হলো-',
  "options" = '["অসঙ্গতকে বেমানানভাবে সাজানো বা প্রসাধন করা","অযোগ্যের ভাগ্যগুণে বড় হওয়া","ভালো কথার খারাপ ব্যাখ্যা","মূর্খ জ্ঞানীর কদর বোঝে না"]'::jsonb,
  "correctAnswer" = 'অযোগ্যের ভাগ্যগুণে বড় হওয়া',
  "explanation" = 'অযোগ্য ব্যক্তি হঠাৎ ভাগ্যক্রমে বড় কিছু পেয়ে গেলে এই প্রবাদটি প্রযোজ্য হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:14.631Z'::timestamp
WHERE "id" = 99282;
UPDATE "Question" SET
  "question" = '‘টো টো কোম্পানির ম্যানেজার’ প্রবচনের অর্থ-',
  "options" = '["ভুয়ো প্রতিষ্ঠানের কর্তা","গোপন ব্যবসায়ের হোতা","ভবঘুরে","বহুজাতিক সংস্থার ব্যবস্থাপক"]'::jsonb,
  "correctAnswer" = 'ভবঘুরে',
  "explanation" = 'কোনো স্থায়ী কাজ না করে উদ্দেশ্যহীনভাবে ঘুরে বেড়ানো বা ভবঘুরে জীবনযাপন করাকে ‘টো টো কোম্পানির ম্যানেজার’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:14.943Z'::timestamp
WHERE "id" = 99283;
UPDATE "Question" SET
  "question" = '‘বড়র পিরিতি বালির বাঁধ ক্ষণে হাতে দড়ি, ক্ষণেকে চাঁদ’ - প্রবাদটি কি অর্থে ব্যবহৃত হয়?',
  "options" = '["বড়লোকের পিরিতি ক্ষণস্থায়ী","ঝামেলার উপর ঝামেলা","প্রয়োজনীয় কাজে যথাযথ খরচ","নিশ্চিত সাফল্য হাতছাড়া করে দেওয়া"]'::jsonb,
  "correctAnswer" = 'বড়লোকের পিরিতি ক্ষণস্থায়ী',
  "explanation" = 'গুণী বা বড় মানুষের প্রীতি বা অনুগ্রহ বালির বাঁধের মতো ক্ষণস্থায়ী ও পরিবর্তনশীল বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:15.250Z'::timestamp
WHERE "id" = 99284;
UPDATE "Question" SET
  "question" = '‘অভদ্রতার বালাই’ প্রবাদটির অর্থ-',
  "options" = '["মূর্খ","অপরাধবোধ","অকৃতজ্ঞ","সাধারণ সৌজন্যবোধ"]'::jsonb,
  "correctAnswer" = 'সাধারণ সৌজন্যবোধ',
  "explanation" = 'অতিরিক্ত বা সাধারণ শিষ্টাচার এবং সৌজন্যবোধের বিষয় বোঝাতে ‘অভদ্রতার বালাই’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:15.967Z'::timestamp
WHERE "id" = 99285;
UPDATE "Question" SET
  "question" = '‘অতি মেঘে অনাবৃষ্টি’ প্রবচনটির অর্থ-',
  "options" = '["অকারণ অনাসৃষ্টি","অতি মেঘের কারণে বিপর্যয়","অতি বৃষ্টির বিড়ম্বনা","মেঘের আড়ম্বর হলেই বৃষ্টি হয় না"]'::jsonb,
  "correctAnswer" = 'অতি মেঘের কারণে বিপর্যয়',
  "explanation" = 'অতিরিক্ত বাড়াবাড়ি বা আড়ম্বরের ফলে অনেক সময় কাজের ক্ষতি বা বিপর্যয় ঘটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:16.304Z'::timestamp
WHERE "id" = 99286;
UPDATE "Question" SET
  "question" = '‘অন্ধকে দর্পণ দেখানো’ প্রবচনটির অর্থ-',
  "options" = '["অন্ধকে আলো দেখানো","নির্বোধকে জ্ঞান দান","অতি অহংকার","অন্ধের যষ্টি"]'::jsonb,
  "correctAnswer" = 'নির্বোধকে জ্ঞান দান',
  "explanation" = 'যে বুঝতে অক্ষম তাকে উপদেশ দেওয়া বা জ্ঞান দান করা বৃথা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:16.569Z'::timestamp
WHERE "id" = 99287;
UPDATE "Question" SET
  "question" = '‘মেঘের ছায়া’ প্রবচনটির অর্থ-',
  "options" = '["অন্ধকার","ক্ষণস্থায়ী","বৃষ্টির পূর্বাভাস","অশুভ লক্ষণ"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'মেঘের ছায়ার মতো যা দ্রুত মিলিয়ে যায় বা ক্ষণস্থায়ী, তা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:17.191Z'::timestamp
WHERE "id" = 99289;
UPDATE "Question" SET
  "question" = '‘উনা বর্ষায় দুনো শীত’ প্রবচনটি যে অর্থ প্রকাশ করে, তা হলো-',
  "options" = '["বেশি বৃষ্টিতে ঠান্ডা পড়া","যে বছর কম বৃষ্টি হয় সে বছরে শীত বেশি পড়ে","শীতের বৃষ্টি দ্বিগুণ শীত আনে","শেষ বর্ষায় শীতের আভাস"]'::jsonb,
  "correctAnswer" = 'যে বছর কম বৃষ্টি হয় সে বছরে শীত বেশি পড়ে',
  "explanation" = 'এটি একটি আবহাওয়া সংক্রান্ত ঐতিহ্যগত প্রবাদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:17.538Z'::timestamp
WHERE "id" = 99290;
UPDATE "Question" SET
  "question" = '‘খিচুড়ি পাকানো’ প্রবচনটির অর্থ-',
  "options" = '["সুস্বাদু রান্না","বিশৃঙ্খলা সৃষ্টি করা","ষড়যন্ত্র করা","দলবাজি করা"]'::jsonb,
  "correctAnswer" = 'বিশৃঙ্খলা সৃষ্টি করা',
  "explanation" = 'কোনো সহজ বিষয়কে জটিল বা জগাখিচুড়ি পাকিয়ে তোলা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:17.801Z'::timestamp
WHERE "id" = 99291;
UPDATE "Question" SET
  "question" = '‘যেমন কর্ম তেমন ফল’ প্রবাদটির সমার্থক বাক্য বা বাগধারা কোনটি?',
  "options" = '["কত ধানে কত চাল","অহংকার পতনের মূল","অতি চালাকের গলায় দড়ি","ইটটি মারলে পাটকেলটি খেতে হয়"]'::jsonb,
  "correctAnswer" = 'ইটটি মারলে পাটকেলটি খেতে হয়',
  "explanation" = 'কর্ম অনুযায়ী বিপরীত বা সমপরিমাণ প্রতিক্রিয়া পাওয়ার বিষয়টি বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:18.582Z'::timestamp
WHERE "id" = 99292;
UPDATE "Question" SET
  "question" = '‘বাজারে কাটা’ প্রবাদের অর্থ কি?',
  "options" = '["মন্দভাব","বিক্রি হওয়া","লাভজনক","মন্দ ভাগ্য"]'::jsonb,
  "correctAnswer" = 'বিক্রি হওয়া',
  "explanation" = 'বাজারে পণ্য বিক্রি হয়ে যাওয়া অর্থে ‘বাজারে কাটা’ প্রবাদটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:18.863Z'::timestamp
WHERE "id" = 99293;
UPDATE "Question" SET
  "question" = '‘বিষ নেই তার কুলোপনা চক্কর’ -বাগধারাটির সঠিক অর্থ কোনটি?',
  "options" = '["যার কোনো প্রকার ক্ষমতা নেই","অন্তঃসারশূন্য অবস্থা","ক্ষমতাশালী দম্ভ প্রকাশ","অক্ষম ব্যক্তির বৃথা আস্ফালন"]'::jsonb,
  "correctAnswer" = 'অক্ষম ব্যক্তির বৃথা আস্ফালন',
  "explanation" = 'যার নিজে কোনো ক্ষমতা বা শক্তি নেই অথচ বিরাট বাহাদুরি দেখায়, তাকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:19.244Z'::timestamp
WHERE "id" = 99294;
UPDATE "Question" SET
  "question" = 'কোন বাক্যে ‘ঢাক ঢাক গুড় গুড়’ প্রবাদটির বিশেষ অর্থ পেয়েছে?',
  "options" = '["ঢাক ঢাক গুড় গুড় করে কি লাভ, কাজে লেগে যাও","ঢাক ঢাক গুড় গুড় করে কি লাভ, আসল কথাটি বল","ঢাক ঢাক গুড় গুড় করে কি লাভ, কি খাবে বলো","ঢাক ঢাক গুড় গুড় করে কি লাভ, নিজের পায়ে দাঁড়াও"]'::jsonb,
  "correctAnswer" = 'ঢাক ঢাক গুড় গুড় করে কি লাভ, আসল কথাটি বল',
  "explanation" = 'কোনো কিছু গোপন না করে স্পষ্ট করে বলা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:19.513Z'::timestamp
WHERE "id" = 99295;
UPDATE "Question" SET
  "question" = '‘পাওয়ার আগে ভোগের আয়োজন’ - এ কথাটির প্রবাদ বাক্য কোনটি?',
  "options" = '["খাল কেটে কুমির আনা","ঝোপ বুঝে কোপ মারা","ছাই ফেলতে ভাঙা কুলো","গাছে কাঁঠাল গোঁফে তেল"]'::jsonb,
  "correctAnswer" = 'গাছে কাঁঠাল গোঁফে তেল',
  "explanation" = 'প্রাপ্তির আগেই আনন্দ বা ফায়দা লোটার প্রস্তুতি নেওয়া বোঝাতে ‘গাছে কাঁঠাল গোঁফে তেল’ প্রবাদটি খাটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:20.305Z'::timestamp
WHERE "id" = 99298;
UPDATE "Question" SET
  "question" = '‘সামান্য আঘাতে কাতর হওয়া’ এ বাক্যটির প্রবাদ হলো-',
  "options" = '["পেয়াদার আবার শ্বশুরবাড়ি","পরের মুখে ঝাল দেয়","ফুলের ঘায়ে মূর্ছা যাওয়া","পরকাল ঝরঝরে করে দেয়"]'::jsonb,
  "correctAnswer" = 'ফুলের ঘায়ে মূর্ছা যাওয়া',
  "explanation" = 'সামান্য কষ্টে বা আঘাতেই কাবু হয়ে যাওয়া বোঝাতে ‘ফুলের ঘায়ে মূর্ছা যাওয়া’ প্রবাদটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:20.571Z'::timestamp
WHERE "id" = 99299;
UPDATE "Question" SET
  "question" = '‘যদি হয় সুজন তেঁতুল পাতায় ন’ জন’- প্রবচনটির অর্থ কি?',
  "options" = '["সৃজনেরা তেঁতুল পছন্দ করে","আসলে মুষল নেই, ঢেকিম্বরে চাঁদোয়া","সাজনে ডাটায় নুন জোটে না, মশূর ডালে ঘি","মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়"]'::jsonb,
  "correctAnswer" = 'মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়',
  "explanation" = 'মিলেমিশে কাজ করলে অসম্ভবকে সম্ভব করা যায়—এটাই ‘যদি হয় সুজন তেঁতুল পাতায় ন’ জন’ প্রবচনটির মূল অর্থ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:54.208Z'::timestamp
WHERE "id" = 99300;
UPDATE "Question" SET
  "question" = '‘পড়েছি মোগলের হাতে, খানা খেতে হবে সাথে।’ - প্রবচনটির অর্থ কি?',
  "options" = '["ভদ্র ব্যক্তির সঙ্গে খাদ্য খাওয়া","মোগলের সাথে বসে খাদ্য খাওয়া","সুদিন হঠাৎ ফিরে আসা","বিপদে পড়ে কাজ করা"]'::jsonb,
  "correctAnswer" = 'বিপদে পড়ে কাজ করা',
  "explanation" = 'বিপদে পড়ে কোনো কাজ করা বা বাধ্য হয়ে কোনো কিছু মেনে নেওয়া বোঝাতে এই প্রবচনটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:55.031Z'::timestamp
WHERE "id" = 99301;
UPDATE "Question" SET
  "question" = '‘অল্প বিদ্যা ভয়ংকরী’ - কোন শ্রেণির অন্তর্গত?',
  "options" = '["বাগধারা","প্রবাদ","বিশিষ্টার্থ শব্দ","বাগবিচিত্রা"]'::jsonb,
  "correctAnswer" = 'প্রবাদ',
  "explanation" = '‘অল্প বিদ্যা ভয়ংকরী’ একটি জনপ্রিয় প্রবাদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:56.150Z'::timestamp
WHERE "id" = 99303;
UPDATE "Question" SET
  "question" = '‘উভয় কুল রক্ষা’ অর্থে ব্যবহৃত প্রবচন কোনটি?',
  "options" = '["চাল না চুলো, ঢেঁকী না কুলো","কারো পৌষ মাস, কারও সর্বনাশ","বোঝার ওপর শাকের আঁটি","সাপও মরে, লাঠিও না ভাঙে"]'::jsonb,
  "correctAnswer" = 'সাপও মরে, লাঠিও না ভাঙে',
  "explanation" = '‘সাপও মরে, লাঠিও না ভাঙে’ প্রবচনটি উভয় কুল রক্ষা বা উভয়পক্ষ অক্ষুণ্ণ রাখার ক্ষেত্রে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:56.764Z'::timestamp
WHERE "id" = 99305;
UPDATE "Question" SET
  "question" = '‘উচিত কথায় মামা বেজার’- এটি যে শ্রেণির প্রবাদ-',
  "options" = '["সমালোচনামূলক","অভিজ্ঞতাবাচক","নীতিমূলক","ব্যঙ্গাত্মক"]'::jsonb,
  "correctAnswer" = 'সমালোচনামূলক',
  "explanation" = 'সত্যি বা উচিত কথা বললে অনেকে বেজার হয়, যা সমালোচনামূলক প্রবাদের অন্তর্ভুক্ত।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:57.071Z'::timestamp
WHERE "id" = 99306;
UPDATE "Question" SET
  "question" = '‘ঘরের শত্রু বিভীষণ’ বাগধারাটির অর্থ-',
  "options" = '["বন্ধুভাবাপন্ন","শত্রু","রাবণের ভাই","যে গৃহ বিবাদ করে"]'::jsonb,
  "correctAnswer" = 'যে গৃহ বিবাদ করে',
  "explanation" = 'ঘরের ভেতরে থেকে যারা গোপন শত্রুতা বা গৃহবিবাদ সৃষ্টি করে, তাদের ‘ঘরের শত্রু বিভীষণ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:57.336Z'::timestamp
WHERE "id" = 99307;
UPDATE "Question" SET
  "question" = '‘জুতো সেলাই থেকে চণ্ডীপাঠ’ কথাটি কি অর্থে ব্যবহৃত হয়?',
  "options" = '["ছোটবড় যাবতীয় কাজ করা","ভাগ্য চিরসঙ্গী","কারো সুসময়, কারো দুঃসময়","সুযোগের সদ্ব্যবহার করা"]'::jsonb,
  "correctAnswer" = 'ছোটবড় যাবতীয় কাজ করা',
  "explanation" = 'ছোট থেকে শুরু করে যেকোনো বড় বা সব ধরনের কাজ করা বোঝাতে এই প্রবচনটি আসে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:57.677Z'::timestamp
WHERE "id" = 99308;
UPDATE "Question" SET
  "question" = '‘ঝিকে মেরে বৌকে শেখানো’- বাক্যটির অর্থ কি?',
  "options" = '["বৌ ও ঝিকে একই সাথে মারা","একজনকে বকা দিয়ে অপরকে শিক্ষা দেওয়া","স্ত্রীকে কিছু না বলে মেয়েকে মারা","কাজের মেয়েকে শাস্তি দিয়ে স্ত্রীকে শেখানো"]'::jsonb,
  "correctAnswer" = 'একজনকে বকা দিয়ে অপরকে শিক্ষা দেওয়া',
  "explanation" = 'পরোক্ষভাবে কাউকে ভর্ৎসনা করে আসল ব্যক্তিকে শিক্ষা দেওয়া বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:57.997Z'::timestamp
WHERE "id" = 99309;
UPDATE "Question" SET
  "question" = '‘ধরি মাছ না ছুঁই পানি’ বাগধারাটির সঠিক অর্থ কি?',
  "options" = '["পানিতে হাত না দিয়ে মাছ ধরা","কৌশলে কার্যোদ্ধার","বিপদ এড়ানো","নিজেকে চালাক মনে করা"]'::jsonb,
  "correctAnswer" = 'কৌশলে কার্যোদ্ধার',
  "explanation" = 'কোনো ঝুঁকি না নিয়ে বা অত্যন্ত কৌশলে নিজের কাজ হাসিল করাকে ‘ধরি মাছ না ছুঁই পানি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:58.610Z'::timestamp
WHERE "id" = 99311;
UPDATE "Question" SET
  "question" = '‘কৌশলে কার্যোদ্ধার’- কোনটির অর্থ?',
  "options" = '["গাছে তুলে মই কাড়া","এক ক্ষুরে মাথা মোড়ানো","ধরি মাছ না ছুঁই পানি","আকাশের চাঁদ হাতে পাওয়া"]'::jsonb,
  "correctAnswer" = 'ধরি মাছ না ছুঁই পানি',
  "explanation" = 'অত্যন্ত কৌশলে কাজ উদ্ধার করা বোঝাতে ''ধরি মাছ না ছুঁই পানি'' বাগধারাটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:58.893Z'::timestamp
WHERE "id" = 99312;
UPDATE "Question" SET
  "question" = '“পাপের ধন প্রায়শ্চিত্তে যায়”-এই প্রবাদটির অর্থ কি?',
  "options" = '["অসদুপায়ে অর্জিত ধন অসদুপায়েই নষ্ট হয়","বোঝার ওপর শাকের আঁটি","নাচতে না জানলে উঠান বাঁকা","যম, জামাই, ভাগিনা-এই তিন নয় আপনা"]'::jsonb,
  "correctAnswer" = 'অসদুপায়ে অর্জিত ধন অসদুপায়েই নষ্ট হয়',
  "explanation" = 'অন্যায্য বা পাপের মাধ্যমে উপার্জিত অর্থ শেষ পর্যন্ত অপচয় বা বাড়ে না, বরং ক্ষতির মাধ্যমেই শেষ হয়ে যায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:59.223Z'::timestamp
WHERE "id" = 99313;
UPDATE "Question" SET
  "question" = '‘পর্বতের মুষিক প্রসব’ প্রবচনের অর্থ-',
  "options" = '["বিপুল উদ্যোগে তুচ্ছ অর্জন","বহু প্রত্যাশিত অর্জন","বিরাট আয়োজন","গুরুতর বিষয় খুঁজে পাওয়া"]'::jsonb,
  "correctAnswer" = 'বিপুল উদ্যোগে তুচ্ছ অর্জন',
  "explanation" = 'বিরাট আয়োজন বা বড় আয়োজনের বিপরীতে সামান্য বা তুচ্ছ ফল পাওয়াকে ‘পর্বতের মুষিক প্রসব’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:59.532Z'::timestamp
WHERE "id" = 99314;
UPDATE "Question" SET
  "question" = '“বনেরা বনে সুন্দর, শিশুরা মাতৃক্রোড়ে” উক্তিটির প্রকৃত তাৎপর্য হচ্ছে-',
  "options" = '["বনের পশু বনে থাকতেই ভালোবাসে","আদিবাসী মানুষ অরণ্য জনপদে বাস করে","জীবমাত্রই স্বাভাবিক অবস্থানে সুন্দর","প্রকৃতির রূপ-সৌন্দর্য আদি ও অকৃত্রিম"]'::jsonb,
  "correctAnswer" = 'জীবমাত্রই স্বাভাবিক অবস্থানে সুন্দর',
  "explanation" = 'এই প্রবচন বা উক্তির মূল তাৎপর্য হলো প্রত্যেক জীব তার নিজ নিজ স্বাভাবিক পরিবেশে সবচেয়ে সুন্দর দেখায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:59.840Z'::timestamp
WHERE "id" = 99315;
UPDATE "Question" SET
  "question" = '‘দশচক্রে ভগবান ভূত’ প্রবাদে ভগবান কে?',
  "options" = '["ঈশ্বর","কৃষ্ণ","ভগবানের প্রেত","ভগবান নামের এক ভৃত্য"]'::jsonb,
  "correctAnswer" = 'ঈশ্বর',
  "explanation" = 'লোকমুখে প্রচলিত বিশ্বাস অনুযায়ী বহু মানুষের চক্রান্তে সত্য বা ঈশ্বরতুল্য ব্যক্তিও কলঙ্কিত হতে পারে অর্থে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:00.144Z'::timestamp
WHERE "id" = 99316;
UPDATE "Question" SET
  "question" = '‘দশচক্রে ভগবান ভূত’ প্রবাদটি কি অর্থ বোঝায়?',
  "options" = '["একতাই শক্তি, একা অসম্ভব","দশ জনের চক্রান্তে ন্যায়কে অন্যায় করা","প্রয়োজনে নিকৃষ্ট জিনিসের ব্যবহার","দশ জনের চক্রান্তে ভগবানকে মিথ্যা প্রমাণ করা"]'::jsonb,
  "correctAnswer" = 'দশ জনের চক্রান্তে ন্যায়কে অন্যায় করা',
  "explanation" = 'চক্রান্ত বা কুৎসার মাধ্যমে সত্যকে মিথ্যা বা ন্যায়কে অন্যায় হিসেবে প্রতিষ্ঠিত করা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:00.491Z'::timestamp
WHERE "id" = 99317;
UPDATE "Question" SET
  "question" = '‘সময়ের কাজে না লাগালে অসময়ে পথে ফেরানো কঠিন’—এই অর্থের সাথে প্রযোজ্য প্রবচন কোনটি?',
  "options" = '["নির্গুণ পুরুষের ভোজন সার, করেন সদাই মার মার","উঠতি মূলো পত্তনেই চেনা যায়","নদী, নারী, শৃঙ্খধারী- এ তিনে না বিশ্বাস করি","কাঁচায় না নোয়ালে বাঁশ, পাকলে করে ঠাস ঠাস"]'::jsonb,
  "correctAnswer" = 'কাঁচায় না নোয়ালে বাঁশ, পাকলে করে ঠাস ঠাস',
  "explanation" = 'সময়মতো সঠিক শিক্ষা বা শোধন না করলে পরবর্তীতে তা আর সংশোধন করা যায় না।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:00.864Z'::timestamp
WHERE "id" = 99318;
UPDATE "Question" SET
  "question" = '‘ধর্মের কল বাতাসে নড়ে’ অর্থ বৈশিষ্ট্যের দিক থেকে কোন ধরনের প্রবাদ?',
  "options" = '["সাধারণ অভিজ্ঞতা বাচক","নীতিমূলক","ইতিকথামূলক","মানবচরিত্র সমালোচনামূলক"]'::jsonb,
  "correctAnswer" = 'নীতিমূলক',
  "explanation" = 'ধর্মের সত্যতা বা ন্যায়ের জয় আপনিই প্রকাশ পায়, যা নীতিমূলক প্রবাদের অংশ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:01.172Z'::timestamp
WHERE "id" = 99319;
UPDATE "Question" SET
  "question" = '‘গুণহীনের বৃথা আস্ফালন’ - এর অর্থ নিচের কোন প্রবাদের সাহায্যে বোঝানো যায়?',
  "options" = '["কানা ছেলের নাম পদ্মলোচন","অসার লোকের তর্জন গর্জন সার","ঘুঘু দেখেছ, ফাঁদ দেখনি","আসলে মুষল নেই, টেঁকি ঘরে চাঁদোয়া"]'::jsonb,
  "correctAnswer" = 'অসার লোকের তর্জন গর্জন সার',
  "explanation" = 'গুণহীন বা জ্ঞানহীন মানুষের বড় বড় কথা বা আস্ফালন বোঝাতে এই প্রবাদটি খাটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:01.479Z'::timestamp
WHERE "id" = 99320;
UPDATE "Question" SET
  "question" = '‘কপাল গুঁতো গোপাল ঠাকুর’ প্রবাদটির অর্থ হলো-',
  "options" = '["অসঙ্গতকে বেমানানভাবে সাজানো বা প্রসাধন করা","অযোগ্যের ভাগ্যগুণে বড় হওয়া","ভালো কথার খারাপ ব্যাখ্যা","মূর্খ জ্ঞানীর কদর বোঝে না"]'::jsonb,
  "correctAnswer" = 'অযোগ্যের ভাগ্যগুণে বড় হওয়া',
  "explanation" = 'অযোগ্য ব্যক্তি হঠাৎ ভাগ্যক্রমে বড় কিছু পেয়ে গেলে এই প্রবাদটি প্রযোজ্য হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:01.786Z'::timestamp
WHERE "id" = 99321;
UPDATE "Question" SET
  "question" = '‘টো টো কোম্পানির ম্যানেজার’ প্রবচনের অর্থ-',
  "options" = '["ভুয়ো প্রতিষ্ঠানের কর্তা","গোপন ব্যবসায়ের হোতা","ভবঘুরে","বহুজাতিক সংস্থার ব্যবস্থাপক"]'::jsonb,
  "correctAnswer" = 'ভবঘুরে',
  "explanation" = 'কোনো স্থায়ী কাজ না করে উদ্দেশ্যহীনভাবে ঘুরে বেড়ানো বা ভবঘুরে জীবনযাপন করাকে ‘টো টো কোম্পানির ম্যানেজার’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:02.063Z'::timestamp
WHERE "id" = 99322;
UPDATE "Question" SET
  "question" = '‘বড়র পিরিতি বালির বাঁধ ক্ষণে হাতে দড়ি, ক্ষণেকে চাঁদ’ - প্রবাদটি কি অর্থে ব্যবহৃত হয়?',
  "options" = '["বড়লোকের পিরিতি ক্ষণস্থায়ী","ঝামেলার উপর ঝামেলা","প্রয়োজনীয় কাজে যথাযথ খরচ","নিশ্চিত সাফল্য হাতছাড়া করে দেওয়া"]'::jsonb,
  "correctAnswer" = 'বড়লোকের পিরিতি ক্ষণস্থায়ী',
  "explanation" = 'গুণী বা বড় মানুষের প্রীতি বা অনুগ্রহ বালির বাঁধের মতো ক্ষণস্থায়ী ও পরিবর্তনশীল বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:02.327Z'::timestamp
WHERE "id" = 99323;
UPDATE "Question" SET
  "question" = '‘অভদ্রতার বালাই’ প্রবাদটির অর্থ-',
  "options" = '["মূর্খ","অপরাধবোধ","অকৃতজ্ঞ","সাধারণ সৌজন্যবোধ"]'::jsonb,
  "correctAnswer" = 'সাধারণ সৌজন্যবোধ',
  "explanation" = 'অতিরিক্ত বা সাধারণ শিষ্টাচার এবং সৌজন্যবোধের বিষয় বোঝাতে ‘অভদ্রতার বালাই’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:02.707Z'::timestamp
WHERE "id" = 99324;
UPDATE "Question" SET
  "question" = '‘অতি মেঘে অনাবৃষ্টি’ প্রবচনটির অর্থ-',
  "options" = '["অকারণ অনাসৃষ্টি","অতি মেঘের কারণে বিপর্যয়","অতি বৃষ্টির বিড়ম্বনা","মেঘের আড়ম্বর হলেই বৃষ্টি হয় না"]'::jsonb,
  "correctAnswer" = 'অতি মেঘের কারণে বিপর্যয়',
  "explanation" = 'অতিরিক্ত বাড়াবাড়ি বা আড়ম্বরের ফলে অনেক সময় কাজের ক্ষতি বা বিপর্যয় ঘটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:03.011Z'::timestamp
WHERE "id" = 99325;
UPDATE "Question" SET
  "question" = '‘অন্ধকে দর্পণ দেখানো’ প্রবচনটির অর্থ-',
  "options" = '["অন্ধকে আলো দেখানো","নির্বোধকে জ্ঞান দান","অতি অহংকার","অন্ধের যষ্টি"]'::jsonb,
  "correctAnswer" = 'নির্বোধকে জ্ঞান দান',
  "explanation" = 'যে বুঝতে অক্ষম তাকে উপদেশ দেওয়া বা জ্ঞান দান করা বৃথা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:03.301Z'::timestamp
WHERE "id" = 99326;
UPDATE "Question" SET
  "question" = '‘মেঘের ছায়া’ প্রবচনটির অর্থ-',
  "options" = '["অন্ধকার","ক্ষণস্থায়ী","বৃষ্টির পূর্বাভাস","অশুভ লক্ষণ"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'মেঘের ছায়ার মতো যা দ্রুত মিলিয়ে যায় বা ক্ষণস্থায়ী, তা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:03.981Z'::timestamp
WHERE "id" = 99328;
UPDATE "Question" SET
  "question" = '‘উনা বর্ষায় দুনো শীত’ প্রবচনটি যে অর্থ প্রকাশ করে, তা হলো-',
  "options" = '["বেশি বৃষ্টিতে ঠান্ডা পড়া","যে বছর কম বৃষ্টি হয় সে বছরে শীত বেশি পড়ে","শীতের বৃষ্টি দ্বিগুণ শীত আনে","শেষ বর্ষায় শীতের আভাস"]'::jsonb,
  "correctAnswer" = 'যে বছর কম বৃষ্টি হয় সে বছরে শীত বেশি পড়ে',
  "explanation" = 'এটি একটি আবহাওয়া সংক্রান্ত ঐতিহ্যগত প্রবাদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:04.618Z'::timestamp
WHERE "id" = 99329;
UPDATE "Question" SET
  "question" = '‘খিচুড়ি পাকানো’ প্রবচনটির অর্থ-',
  "options" = '["সুস্বাদু রান্না","বিশৃঙ্খলা সৃষ্টি করা","ষড়যন্ত্র করা","দলবাজি করা"]'::jsonb,
  "correctAnswer" = 'বিশৃঙ্খলা সৃষ্টি করা',
  "explanation" = 'কোনো সহজ বিষয়কে জটিল বা জগাখিচুড়ি পাকিয়ে তোলা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:04.958Z'::timestamp
WHERE "id" = 99330;
UPDATE "Question" SET
  "question" = '‘যেমন কর্ম তেমন ফল’ প্রবাদটির সমার্থক বাক্য বা বাগধারা কোনটি?',
  "options" = '["কত ধানে কত চাল","অহংকার পতনের মূল","অতি চালাকের গলায় দড়ি","ইটটি মারলে পাটকেলটি খেতে হয়"]'::jsonb,
  "correctAnswer" = 'ইটটি মারলে পাটকেলটি খেতে হয়',
  "explanation" = 'কর্ম অনুযায়ী বিপরীত বা সমপরিমাণ প্রতিক্রিয়া পাওয়ার বিষয়টি বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:05.265Z'::timestamp
WHERE "id" = 99331;
UPDATE "Question" SET
  "question" = '‘বাজারে কাটা’ প্রবাদের অর্থ কি?',
  "options" = '["মন্দভাব","বিক্রি হওয়া","লাভজনক","মন্দ ভাগ্য"]'::jsonb,
  "correctAnswer" = 'বিক্রি হওয়া',
  "explanation" = 'বাজারে পণ্য বিক্রি হয়ে যাওয়া অর্থে ‘বাজারে কাটা’ প্রবাদটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:05.575Z'::timestamp
WHERE "id" = 99332;
UPDATE "Question" SET
  "question" = '‘বিষ নেই তার কুলোপনা চক্কর’ -বাগধারাটির সঠিক অর্থ কোনটি?',
  "options" = '["যার কোনো প্রকার ক্ষমতা নেই","অন্তঃসারশূন্য অবস্থা","ক্ষমতাশালী দম্ভ প্রকাশ","অক্ষম ব্যক্তির বৃথা আস্ফালন"]'::jsonb,
  "correctAnswer" = 'অক্ষম ব্যক্তির বৃথা আস্ফালন',
  "explanation" = 'যার নিজে কোনো ক্ষমতা বা শক্তি নেই অথচ বিরাট বাহাদুরি দেখায়, তাকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:05.879Z'::timestamp
WHERE "id" = 99333;
UPDATE "Question" SET
  "question" = 'কোন বাক্যে ‘ঢাক ঢাক গুড় গুড়’ প্রবাদটির বিশেষ অর্থ পেয়েছে?',
  "options" = '["ঢাক ঢাক গুড় গুড় করে কি লাভ, কাজে লেগে যাও","ঢাক ঢাক গুড় গুড় করে কি লাভ, আসল কথাটি বল","ঢাক ঢাক গুড় গুড় করে কি লাভ, কি খাবে বলো","ঢাক ঢাক গুড় গুড় করে কি লাভ, নিজের পায়ে দাঁড়াও"]'::jsonb,
  "correctAnswer" = 'ঢাক ঢাক গুড় গুড় করে কি লাভ, আসল কথাটি বল',
  "explanation" = 'কোনো কিছু গোপন না করে স্পষ্ট করে বলা বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:06.142Z'::timestamp
WHERE "id" = 99334;
UPDATE "Question" SET
  "question" = '‘পাওয়ার আগে ভোগের আয়োজন’ - এ কথাটির প্রবাদ বাক্য কোনটি?',
  "options" = '["খাল কেটে কুমির আনা","ঝোপ বুঝে কোপ মারা","ছাই ফেলতে ভাঙা কুলো","গাছে কাঁঠাল গোঁফে তেল"]'::jsonb,
  "correctAnswer" = 'গাছে কাঁঠাল গোঁফে তেল',
  "explanation" = 'প্রাপ্তির আগেই আনন্দ বা ফায়দা লোটার প্রস্তুতি নেওয়া বোঝাতে ‘গাছে কাঁঠাল গোঁফে তেল’ প্রবাদটি খাটে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:07.107Z'::timestamp
WHERE "id" = 99337;
UPDATE "Question" SET
  "question" = '‘সামান্য আঘাতে কাতর হওয়া’ এ বাক্যটির প্রবাদ হলো-',
  "options" = '["পেয়াদার আবার শ্বশুরবাড়ি","পরের মুখে ঝাল দেয়","ফুলের ঘায়ে মূর্ছা যাওয়া","পরকাল ঝরঝরে করে দেয়"]'::jsonb,
  "correctAnswer" = 'ফুলের ঘায়ে মূর্ছা যাওয়া',
  "explanation" = 'সামান্য কষ্টে বা আঘাতেই কাবু হয়ে যাওয়া বোঝাতে ‘ফুলের ঘায়ে মূর্ছা যাওয়া’ প্রবাদটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:38:07.823Z'::timestamp
WHERE "id" = 99338;
UPDATE "Question" SET
  "question" = 'কোন প্রবচন বাক্য ব্যবহারিক দিক হতে সঠিক?',
  "options" = '["যত গর্জে তত বৃষ্টি হয়","অধিক সন্ন্যাসীতে গাজন নষ্ট","নাচতে না জানলে উঠোন সোজা","যেখানে বাঘের ভয় সেখানে দিন হয়"]'::jsonb,
  "correctAnswer" = 'অধিক সন্ন্যাসীতে গাজন নষ্ট',
  "explanation" = '‘অধিক সন্ন্যাসীতে গাজন নষ্ট’ একটি সঠিক ও প্রচলিত প্রবচন। অন্য বিকল্পগুলোতে ভুল প্রয়োগ রয়েছে (যেমন: ''উঠোন বাঁকা'' এর স্থানে ''সোজা'', ''রাত হয়'' এর স্থানে ''দিন হয়'' এবং ''তত বৃষ্টি হয় না'' এর স্থানে ''তত বৃষ্টি হয়'')।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:31:09.405Z'::timestamp
WHERE "id" = 99342;
UPDATE "Question" SET
  "question" = 'কোন প্রবচন বাক্য ব্যবহারিক দিক হতে সঠিক?',
  "options" = '["যত গর্জে তত বৃষ্টি হয়","অধিক সন্ন্যাসীতে গাজন নষ্ট","নাচতে না জানলে উঠোন সোজা","যেখানে বাঘের ভয় সেখানে দিন হয়"]'::jsonb,
  "correctAnswer" = 'অধিক সন্ন্যাসীতে গাজন নষ্ট',
  "explanation" = '‘অধিক সন্ন্যাসীতে গাজন নষ্ট’ একটি সঠিক ও প্রচলিত প্রবচন। অন্য বিকল্পগুলোতে ভুল প্রয়োগ রয়েছে (যেমন: ''উঠোন বাঁকা'' এর স্থানে ''সোজা'', ''রাত হয়'' এর স্থানে ''দিন হয়'' এবং ''তত বৃষ্টি হয় না'' এর স্থানে ''তত বৃষ্টি হয়'')।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:55.799Z'::timestamp
WHERE "id" = 99382;
UPDATE "Question" SET
  "question" = '‘হত্যা করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["জিঘাংসা","বুভুক্ষা","জিগীষা","জিজীবিষা"]'::jsonb,
  "correctAnswer" = 'জিঘাংসা',
  "explanation" = 'কাউকে হত্যা বা হনন করার ইচ্ছাকে এক কথায় জিঘাংসা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:32:13.889Z'::timestamp
WHERE "id" = 99541;
UPDATE "Question" SET
  "question" = '‘অমাবস্যার চাঁদ’ বাগধারাটির অর্থ কি?',
  "options" = '["সহজলভ্য","দুর্লভ বস্তু","লুকিয়ে থাকা","অমাবস্যার রাতে চাঁদ"]'::jsonb,
  "correctAnswer" = 'দুর্লভ বস্তু',
  "explanation" = '‘অমাবস্যার চাঁদ’ অর্থ যা সহজে দেখা যায় না অর্থাৎ দুর্লভ বস্তু।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:33:55.054Z'::timestamp
WHERE "id" = 99673;
UPDATE "Question" SET
  "question" = '‘উানের কৈ’ – এই বাগধারার অর্থ কি?',
  "options" = '["বিরাট আয়োজন","সহজলভ্য","অপদার্থ","সামান্য পার্থক্য"]'::jsonb,
  "correctAnswer" = 'সহজলভ্য',
  "explanation" = 'খুব সহজে প্রাপ্ত বা হাতের কাছের জিনিসকে ‘উানের কৈ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:03.975Z'::timestamp
WHERE "id" = 99688;
UPDATE "Question" SET
  "question" = '‘উনপাঁজুরে’ শব্দের অর্থ –',
  "options" = '["সৌভাগ্যবান","লোভী","কর্মঠ","হতভাগ্য"]'::jsonb,
  "correctAnswer" = 'হতভাগ্য',
  "explanation" = 'দুর্বল, হতভাগ্য বা অপদার্থ প্রকৃতির মানুষকে ‘উনপাঁজুরে’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:07.593Z'::timestamp
WHERE "id" = 99692;
UPDATE "Question" SET
  "question" = '‘আক্কেল সেলামি’-এর প্রকৃত অর্থ কোনটি?',
  "options" = '["অত্যন্ত বুদ্ধিমান","অতি চালাক","ফাঁদরাম","নির্বুদ্ধিতার দণ্ড"]'::jsonb,
  "correctAnswer" = 'নির্বুদ্ধিতার দণ্ড',
  "explanation" = 'বোকামি বা নির্বুদ্ধিতার কারণে যে শাস্তি বা মাশুল দিতে হয় তাকে ‘আক্কেল সেলামি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:13.906Z'::timestamp
WHERE "id" = 99702;
UPDATE "Question" SET
  "question" = '‘আকাশ ভেঙে পড়া’ বাগধারাটির সঠিক অর্থ কোনটি?',
  "options" = '["মন্দভাগ্য","আশ্চর্য হওয়া","হঠাৎ বিপদ হওয়া","কঠিন পরীক্ষা"]'::jsonb,
  "correctAnswer" = 'হঠাৎ বিপদ হওয়া',
  "explanation" = 'হঠাৎ করে বড় কোনো বিপদ উপস্থিত হওয়াকে ‘আকাশ ভেঙে পড়া’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:14.520Z'::timestamp
WHERE "id" = 99703;
UPDATE "Question" SET
  "question" = '‘আকাশ কুসুম’ বাগধারার অর্থ নির্ণয় কর।',
  "options" = '["অলীক ভাবালুতা","সুদূরদর্শী","সুন্দর ফুল","আকাশ কুসুম"]'::jsonb,
  "correctAnswer" = 'অলীক ভাবালুতা',
  "explanation" = '‘আকাশ কুসুম’ অর্থ অসম্ভব কল্পনা বা অলীক ভাবনা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:15.168Z'::timestamp
WHERE "id" = 99704;
UPDATE "Question" SET
  "question" = '‘আকাশ কুসুম’ শব্দের অর্থ কোনটি?',
  "options" = '["অলীক ভাবনা","অদ্ভুত জিনিস","সুন্দর কল্পনা","স্বপ্ন"]'::jsonb,
  "correctAnswer" = 'অলীক ভাবনা',
  "explanation" = 'যা বাস্তবে ঘটার নয় বা অলীক ভাবনা, তাকে ‘আকাশ কুসুম’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:15.704Z'::timestamp
WHERE "id" = 99705;
UPDATE "Question" SET
  "question" = '‘আকাশ পাতাল’ বাগধারাটির অর্থ কি?',
  "options" = '["বিশৃঙ্খলা","শত্রুতা","প্রচুর ব্যবধান","অবান্তর"]'::jsonb,
  "correctAnswer" = 'প্রচুর ব্যবধান',
  "explanation" = 'আকাশ ও পাতালের মতো বিস্তর ফারাক বা প্রচুর ব্যবধান বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:16.365Z'::timestamp
WHERE "id" = 99706;
UPDATE "Question" SET
  "question" = '‘আষাঢ়ে গল্প’ বলতে কী বোঝায়?',
  "options" = '["আষাঢ় মাসের গল্প","বৃষ্টির গল্প","গাজাখুরি গল্প","রূপকথার গল্প"]'::jsonb,
  "correctAnswer" = 'গাজাখুরি গল্প',
  "explanation" = '‘আষাঢ়ে গল্প’ অর্থ অবাস্তব বা বানিয়ে বলা গাজাখুরি গল্প।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:16.968Z'::timestamp
WHERE "id" = 99707;
UPDATE "Question" SET
  "question" = 'আষাঢ়ে গল্প বলতে বোঝায়—',
  "options" = '["আষাঢ় মাসের গল্প","কাল্পনিক আখ্যান","বৃষ্টিদিনের গল্প","অবাস্তব গল্প"]'::jsonb,
  "correctAnswer" = 'অবাস্তব গল্প',
  "explanation" = '‘আষাঢ়ে গল্প’ বলতে অবাস্তব কাল্পনিক গল্প বোঝায়, এর সাথে নির্দিষ্ট মাসের সম্পর্ক নেই।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:17.503Z'::timestamp
WHERE "id" = 99708;
UPDATE "Question" SET
  "question" = '‘আট কপালে’ বাগধারার অর্থ -',
  "options" = '["হতভাগ্য","ভাগ্যবান","সরু কপাল","চওড়া কপাল"]'::jsonb,
  "correctAnswer" = 'হতভাগ্য',
  "explanation" = 'যার ভাগ্য মন্দ বা পোড়াকপাল, তাকে ‘আট কপালে’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:18.157Z'::timestamp
WHERE "id" = 99709;
UPDATE "Question" SET
  "question" = 'কোন প্রবচনটি ‘হতভাগ্য’ অর্থে ব্যবহৃত?',
  "options" = '["আট কপালে","উড়নচণ্ডী","ছ-পোশা","ভূষণ্ডীর কাক"]'::jsonb,
  "correctAnswer" = 'আট কপালে',
  "explanation" = '‘আট কপালে’ বাগধারাটি হতভাগ্য বা মন্দভাগ্য অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:18.687Z'::timestamp
WHERE "id" = 99710;
UPDATE "Question" SET
  "question" = '‘আমড়া কাঠের টেঁকি’ বলতে কী বোঝায়?',
  "options" = '["নরম","অপদার্থ","বোকা","অসম্ভব বস্তু"]'::jsonb,
  "correctAnswer" = 'অপদার্থ',
  "explanation" = 'অকর্মা বা সম্পূর্ণ অপদার্থ ব্যক্তিকে ‘আমড়া কাঠের টেঁকি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:19.284Z'::timestamp
WHERE "id" = 99711;
UPDATE "Question" SET
  "question" = '‘কুঁড়ে স্বভাব’ কোন বাগধারা দ্বারা বোঝানো হয়?',
  "options" = '["উনপঞ্চাশ বায়ু","আঠারো মাসে বছর","অকাল কুষ্মাণ্ড","অল্পবিদ্যা ভয়ংকরী"]'::jsonb,
  "correctAnswer" = 'আঠারো মাসে বছর',
  "explanation" = 'অত্যন্ত ধীরগতি বা কুঁড়ে স্বভাব বোঝাতে ‘আঠারো মাসে বছর’ বাগধারাটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:19.846Z'::timestamp
WHERE "id" = 99712;
UPDATE "Question" SET
  "question" = '‘ইঁদুর কপালে’ কী?',
  "options" = '["প্রবাদ","বাগধারা","সমস্তপদ","ব্যাসবাক্য"]'::jsonb,
  "correctAnswer" = 'বাগধারা',
  "explanation" = '‘ইঁদুর কপালে’ একটি জনপ্রিয় বাংলা বাগধারা যার অর্থ অত্যন্ত মন্দভাগ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:20.382Z'::timestamp
WHERE "id" = 99713;
UPDATE "Question" SET
  "question" = '‘ইঁদুর কপালে’ এর সমার্থক বাগধারা কোনটি?',
  "options" = '["উনপাঁজুরে","কাক জোছনা","আট কপালে","কেউকেটা"]'::jsonb,
  "correctAnswer" = 'আট কপালে',
  "explanation" = '‘ইঁদুর কপালে’ এবং ‘আট কপালে’ উভয়েই হতভাগ্য বা মন্দভাগ্য অর্থ প্রকাশ করে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:21.969Z'::timestamp
WHERE "id" = 99716;
UPDATE "Question" SET
  "question" = '‘ইতর’ শব্দ বা ভাব কোনটি প্রকাশ করে?',
  "options" = '["বদমেজাজী","হতছাড়া","গোঁজানো","নিম্ন স্তরের"]'::jsonb,
  "correctAnswer" = 'বদমেজাজী',
  "explanation" = 'প্রসঙ্গ অনুযায়ী ইতর বা মেজাজহীন ভাব প্রকাশ করতে বদমেজাজী ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:22.844Z'::timestamp
WHERE "id" = 99717;
UPDATE "Question" SET
  "question" = '‘উপরোধে ঢেঁকি গেলা’ বাগধারার সঠিক অর্থ হচ্ছে-',
  "options" = '["অনুরোধে পড়ে অসাধ্য সাধন করা","অনুরোধে অনিচ্ছা সত্ত্বেও কিছু করা","চাপে পড়ে অন্যায় কাজ করে ফেলা","অনুরোধে ঢেঁকি গিলে ফেলা"]'::jsonb,
  "correctAnswer" = 'অনুরোধে অনিচ্ছা সত্ত্বেও কিছু করা',
  "explanation" = 'কারও অনুরোধে পড়ে না চাইলেও অনিচ্ছা সত্ত্বেও কোনো কঠিন কাজ করতে বাধ্য হওয়াকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:23.918Z'::timestamp
WHERE "id" = 99719;
UPDATE "Question" SET
  "question" = '‘উড়ে এসে জুড়ে বসে’ এর অর্থ কি?',
  "options" = '["হঠাৎ আবির্ভাব","দূর থেকে আসা","অনধিকার চর্চা","অধিকার প্রতিষ্ঠা করা"]'::jsonb,
  "correctAnswer" = 'অনধিকার চর্চা',
  "explanation" = 'অধিকার না থাকলেও হঠাৎ এসে জাঁকিয়ে বসা বা অনধিকার চর্চা করাকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:24.538Z'::timestamp
WHERE "id" = 99720;
UPDATE "Question" SET
  "question" = '‘উত্তম মধ্যম’ বলতে কি বোঝায়?',
  "options" = '["সম্মান","মাঝামাঝি","ওপর-নিচে","প্রহার"]'::jsonb,
  "correctAnswer" = 'প্রহার',
  "explanation" = '‘উত্তম মধ্যম’ বাগধারার অর্থ প্রহার করা বা মারধর করা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:25.072Z'::timestamp
WHERE "id" = 99721;
UPDATE "Question" SET
  "question" = 'কোন বাগধারাটি ভিন্নার্থক?',
  "options" = '["অহি-নকুল","উত্তম-মধ্যম","সাপে-নেউলে","আদায়-কাঁচকলায়"]'::jsonb,
  "correctAnswer" = 'উত্তম-মধ্যম',
  "explanation" = 'অহি-নকুল, সাপে-নেউলে ও আদায়-কাঁচকলায় সবই শত্রুতা বোঝায়, কিন্তু ‘উত্তম-মধ্যম’ মারধর বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:25.601Z'::timestamp
WHERE "id" = 99722;
UPDATE "Question" SET
  "question" = '‘উড়নচণ্ডী’ বাগধারাটির অর্থ নির্ণয় কর।',
  "options" = '["অমিতব্যয়ী","উচ্ছৃঙ্খল","কৃপণ","অবাধ্য"]'::jsonb,
  "correctAnswer" = 'অমিতব্যয়ী',
  "explanation" = 'যে খুব বেশি বা বেহিসেবি খরচ করে অর্থাৎ অমিতব্যয়ী তাকে ‘উড়নচণ্ডী’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:26.277Z'::timestamp
WHERE "id" = 99723;
UPDATE "Question" SET
  "question" = '‘উলুবনে মুক্তা ছড়ানো’ - এর সঠিক অর্থ -',
  "options" = '["অজায়গায় গমন করা","অপাত্রে সম্প্রদান করা","অপাত্রে অনুসন্ধান করা","স্থানে যোগাযোগ করা"]'::jsonb,
  "correctAnswer" = 'অপাত্রে সম্প্রদান করা',
  "explanation" = 'অযোগ্য বা অপাত্রে মূল্যবান বস্তু দান করাকে ‘উলুবনে মুক্তা ছড়ানো’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:26.843Z'::timestamp
WHERE "id" = 99724;
UPDATE "Question" SET
  "question" = '‘চোখের বালি’ বাগধারাটির অর্থ কোনটি?',
  "options" = '["শত্রু","চক্ষুরোগ","শুভাকাঙ্ক্ষী","বন্ধু"]'::jsonb,
  "correctAnswer" = 'শত্রু',
  "explanation" = '‘চোখের বালি’ বাগধারার অর্থ শত্রু বা অপ্রিয় ব্যক্তি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:34:50.326Z'::timestamp
WHERE "id" = 99760;
UPDATE "Question" SET
  "question" = 'বাগধারা যুগলদের মধ্যে কোন জোড়া সর্বাধিক সমার্থকবোধক?',
  "options" = '["বুদ্ধির ঢেঁকি : গোবর গণেশ","খয়ের খাঁ : ঢাকের কাঠি","বিড়াল তপস্বী : সুসময়ের বন্ধু","গদাইলস্করী চাল : দূরদর্শী"]'::jsonb,
  "correctAnswer" = 'বুদ্ধির ঢেঁকি : গোবর গণেশ',
  "explanation" = '‘বুদ্ধির ঢেঁকি’ ও ‘গোবর গণেশ’ উভয় বাগধারাই নিরেট বোকা বা অপদার্থ অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:35:36.271Z'::timestamp
WHERE "id" = 99829;
UPDATE "Question" SET
  "question" = '‘নিরর্থক অপব্যয়’ প্রকাশ করে কোনটি?',
  "options" = '["মশা মারতে কামান দাগানো","ভস্মে ঘি ঢালা","অধিক সন্ন্যাসীতে গাজন নষ্ট","গরু মেরে জুতা দান"]'::jsonb,
  "correctAnswer" = 'ভস্মে ঘি ঢালা',
  "explanation" = 'নিষ্ফল বা অপাত্রে কোনো কিছু দান/অপচয় করাকে ‘ভস্মে ঘি ঢালা’ বা নিরর্থক অপব্যয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:35:41.817Z'::timestamp
WHERE "id" = 99836;
UPDATE "Question" SET
  "question" = '‘অমাবস্যার চাঁদ’ বাগধারাটির অর্থ কি?',
  "options" = '["সহজলভ্য","দুর্লভ বস্তু","লুকিয়ে থাকা","অমাবস্যার রাতে চাঁদ"]'::jsonb,
  "correctAnswer" = 'দুর্লভ বস্তু',
  "explanation" = '‘অমাবস্যার চাঁদ’ অর্থ যা সহজে দেখা যায় না অর্থাৎ দুর্লভ বস্তু।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:36.874Z'::timestamp
WHERE "id" = 99851;
UPDATE "Question" SET
  "question" = '‘উানের কৈ’ – এই বাগধারার অর্থ কি?',
  "options" = '["বিরাট আয়োজন","সহজলভ্য","অপদার্থ","সামান্য পার্থক্য"]'::jsonb,
  "correctAnswer" = 'সহজলভ্য',
  "explanation" = 'খুব সহজে প্রাপ্ত বা হাতের কাছের জিনিসকে ‘উানের কৈ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:41.413Z'::timestamp
WHERE "id" = 99866;
UPDATE "Question" SET
  "question" = '‘উনপাঁজুরে’ শব্দের অর্থ –',
  "options" = '["সৌভাগ্যবান","লোভী","কর্মঠ","হতভাগ্য"]'::jsonb,
  "correctAnswer" = 'হতভাগ্য',
  "explanation" = 'দুর্বল, হতভাগ্য বা অপদার্থ প্রকৃতির মানুষকে ‘উনপাঁজুরে’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:42.978Z'::timestamp
WHERE "id" = 99870;
UPDATE "Question" SET
  "question" = '‘আক্কেল সেলামি’-এর প্রকৃত অর্থ কোনটি?',
  "options" = '["অত্যন্ত বুদ্ধিমান","অতি চালাক","ফাঁদরাম","নির্বুদ্ধিতার দণ্ড"]'::jsonb,
  "correctAnswer" = 'নির্বুদ্ধিতার দণ্ড',
  "explanation" = 'বোকামি বা নির্বুদ্ধিতার কারণে যে শাস্তি বা মাশুল দিতে হয় তাকে ‘আক্কেল সেলামি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:47.703Z'::timestamp
WHERE "id" = 99880;
UPDATE "Question" SET
  "question" = '‘আকাশ ভেঙে পড়া’ বাগধারাটির সঠিক অর্থ কোনটি?',
  "options" = '["মন্দভাগ্য","আশ্চর্য হওয়া","হঠাৎ বিপদ হওয়া","কঠিন পরীক্ষা"]'::jsonb,
  "correctAnswer" = 'হঠাৎ বিপদ হওয়া',
  "explanation" = 'হঠাৎ করে বড় কোনো বিপদ উপস্থিত হওয়াকে ‘আকাশ ভেঙে পড়া’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:47.972Z'::timestamp
WHERE "id" = 99881;
UPDATE "Question" SET
  "question" = '‘আকাশ কুসুম’ বাগধারার অর্থ নির্ণয় কর।',
  "options" = '["অলীক ভাবালুতা","সুদূরদর্শী","সুন্দর ফুল","আকাশ কুসুম"]'::jsonb,
  "correctAnswer" = 'অলীক ভাবালুতা',
  "explanation" = '‘আকাশ কুসুম’ অর্থ অসম্ভব কল্পনা বা অলীক ভাবনা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:48.259Z'::timestamp
WHERE "id" = 99882;
UPDATE "Question" SET
  "question" = '‘আকাশ কুসুম’ শব্দের অর্থ কোনটি?',
  "options" = '["অলীক ভাবনা","অদ্ভুত জিনিস","সুন্দর কল্পনা","স্বপ্ন"]'::jsonb,
  "correctAnswer" = 'অলীক ভাবনা',
  "explanation" = 'যা বাস্তবে ঘটার নয় বা অলীক ভাবনা, তাকে ‘আকাশ কুসুম’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:48.523Z'::timestamp
WHERE "id" = 99883;
UPDATE "Question" SET
  "question" = '‘আকাশ পাতাল’ বাগধারাটির অর্থ কি?',
  "options" = '["বিশৃঙ্খলা","শত্রুতা","প্রচুর ব্যবধান","অবান্তর"]'::jsonb,
  "correctAnswer" = 'প্রচুর ব্যবধান',
  "explanation" = 'আকাশ ও পাতালের মতো বিস্তর ফারাক বা প্রচুর ব্যবধান বোঝাতে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:48.874Z'::timestamp
WHERE "id" = 99884;
UPDATE "Question" SET
  "question" = '‘আষাঢ়ে গল্প’ বলতে কী বোঝায়?',
  "options" = '["আষাঢ় মাসের গল্প","বৃষ্টির গল্প","গাজাখুরি গল্প","রূপকথার গল্প"]'::jsonb,
  "correctAnswer" = 'গাজাখুরি গল্প',
  "explanation" = '‘আষাঢ়ে গল্প’ অর্থ অবাস্তব বা বানিয়ে বলা গাজাখুরি গল্প।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:49.179Z'::timestamp
WHERE "id" = 99885;
UPDATE "Question" SET
  "question" = 'আষাঢ়ে গল্প বলতে বোঝায়—',
  "options" = '["আষাঢ় মাসের গল্প","কাল্পনিক আখ্যান","বৃষ্টিদিনের গল্প","অবাস্তব গল্প"]'::jsonb,
  "correctAnswer" = 'অবাস্তব গল্প',
  "explanation" = '‘আষাঢ়ে গল্প’ বলতে অবাস্তব কাল্পনিক গল্প বোঝায়, এর সাথে নির্দিষ্ট মাসের সম্পর্ক নেই।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:49.442Z'::timestamp
WHERE "id" = 99886;
UPDATE "Question" SET
  "question" = '‘আট কপালে’ বাগধারার অর্থ -',
  "options" = '["হতভাগ্য","ভাগ্যবান","সরু কপাল","চওড়া কপাল"]'::jsonb,
  "correctAnswer" = 'হতভাগ্য',
  "explanation" = 'যার ভাগ্য মন্দ বা পোড়াকপাল, তাকে ‘আট কপালে’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:49.714Z'::timestamp
WHERE "id" = 99887;
UPDATE "Question" SET
  "question" = 'কোন প্রবচনটি ‘হতভাগ্য’ অর্থে ব্যবহৃত?',
  "options" = '["আট কপালে","উড়নচণ্ডী","ছ-পোশা","ভূষণ্ডীর কাক"]'::jsonb,
  "correctAnswer" = 'আট কপালে',
  "explanation" = '‘আট কপালে’ বাগধারাটি হতভাগ্য বা মন্দভাগ্য অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:49.977Z'::timestamp
WHERE "id" = 99888;
UPDATE "Question" SET
  "question" = '‘আমড়া কাঠের টেঁকি’ বলতে কী বোঝায়?',
  "options" = '["নরম","অপদার্থ","বোকা","অসম্ভব বস্তু"]'::jsonb,
  "correctAnswer" = 'অপদার্থ',
  "explanation" = 'অকর্মা বা সম্পূর্ণ অপদার্থ ব্যক্তিকে ‘আমড়া কাঠের টেঁকি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:50.309Z'::timestamp
WHERE "id" = 99889;
UPDATE "Question" SET
  "question" = '‘কুঁড়ে স্বভাব’ কোন বাগধারা দ্বারা বোঝানো হয়?',
  "options" = '["উনপঞ্চাশ বায়ু","আঠারো মাসে বছর","অকাল কুষ্মাণ্ড","অল্পবিদ্যা ভয়ংকরী"]'::jsonb,
  "correctAnswer" = 'আঠারো মাসে বছর',
  "explanation" = 'অত্যন্ত ধীরগতি বা কুঁড়ে স্বভাব বোঝাতে ‘আঠারো মাসে বছর’ বাগধারাটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:50.616Z'::timestamp
WHERE "id" = 99890;
UPDATE "Question" SET
  "question" = '‘ইঁদুর কপালে’ কী?',
  "options" = '["প্রবাদ","বাগধারা","সমস্তপদ","ব্যাসবাক্য"]'::jsonb,
  "correctAnswer" = 'বাগধারা',
  "explanation" = '‘ইঁদুর কপালে’ একটি জনপ্রিয় বাংলা বাগধারা যার অর্থ অত্যন্ত মন্দভাগ্য।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:51.038Z'::timestamp
WHERE "id" = 99891;
UPDATE "Question" SET
  "question" = '‘ইঁদুর কপালে’ এর সমার্থক বাগধারা কোনটি?',
  "options" = '["উনপাঁজুরে","কাক জোছনা","আট কপালে","কেউকেটা"]'::jsonb,
  "correctAnswer" = 'আট কপালে',
  "explanation" = '‘ইঁদুর কপালে’ এবং ‘আট কপালে’ উভয়েই হতভাগ্য বা মন্দভাগ্য অর্থ প্রকাশ করে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:52.425Z'::timestamp
WHERE "id" = 99894;
UPDATE "Question" SET
  "question" = '‘ইতর’ শব্দ বা ভাব কোনটি প্রকাশ করে?',
  "options" = '["বদমেজাজী","হতছাড়া","গোঁজানো","নিম্ন স্তরের"]'::jsonb,
  "correctAnswer" = 'বদমেজাজী',
  "explanation" = 'প্রসঙ্গ অনুযায়ী ইতর বা মেজাজহীন ভাব প্রকাশ করতে বদমেজাজী ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:52.704Z'::timestamp
WHERE "id" = 99895;
UPDATE "Question" SET
  "question" = '‘উপরোধে ঢেঁকি গেলা’ বাগধারার সঠিক অর্থ হচ্ছে-',
  "options" = '["অনুরোধে পড়ে অসাধ্য সাধন করা","অনুরোধে অনিচ্ছা সত্ত্বেও কিছু করা","চাপে পড়ে অন্যায় কাজ করে ফেলা","অনুরোধে ঢেঁকি গিলে ফেলা"]'::jsonb,
  "correctAnswer" = 'অনুরোধে অনিচ্ছা সত্ত্বেও কিছু করা',
  "explanation" = 'কারও অনুরোধে পড়ে না চাইলেও অনিচ্ছা সত্ত্বেও কোনো কঠিন কাজ করতে বাধ্য হওয়াকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:53.397Z'::timestamp
WHERE "id" = 99897;
UPDATE "Question" SET
  "question" = '‘উড়ে এসে জুড়ে বসে’ এর অর্থ কি?',
  "options" = '["হঠাৎ আবির্ভাব","দূর থেকে আসা","অনধিকার চর্চা","অধিকার প্রতিষ্ঠা করা"]'::jsonb,
  "correctAnswer" = 'অনধিকার চর্চা',
  "explanation" = 'অধিকার না থাকলেও হঠাৎ এসে জাঁকিয়ে বসা বা অনধিকার চর্চা করাকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:53.667Z'::timestamp
WHERE "id" = 99898;
UPDATE "Question" SET
  "question" = '‘উত্তম মধ্যম’ বলতে কি বোঝায়?',
  "options" = '["সম্মান","মাঝামাঝি","ওপর-নিচে","প্রহার"]'::jsonb,
  "correctAnswer" = 'প্রহার',
  "explanation" = '‘উত্তম মধ্যম’ বাগধারার অর্থ প্রহার করা বা মারধর করা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:53.993Z'::timestamp
WHERE "id" = 99899;
UPDATE "Question" SET
  "question" = 'কোন বাগধারাটি ভিন্নার্থক?',
  "options" = '["অহি-নকুল","উত্তম-মধ্যম","সাপে-নেউলে","আদায়-কাঁচকলায়"]'::jsonb,
  "correctAnswer" = 'উত্তম-মধ্যম',
  "explanation" = 'অহি-নকুল, সাপে-নেউলে ও আদায়-কাঁচকলায় সবই শত্রুতা বোঝায়, কিন্তু ‘উত্তম-মধ্যম’ মারধর বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:54.301Z'::timestamp
WHERE "id" = 99900;
UPDATE "Question" SET
  "question" = '‘উড়নচণ্ডী’ বাগধারাটির অর্থ নির্ণয় কর।',
  "options" = '["অমিতব্যয়ী","উচ্ছৃঙ্খল","কৃপণ","অবাধ্য"]'::jsonb,
  "correctAnswer" = 'অমিতব্যয়ী',
  "explanation" = 'যে খুব বেশি বা বেহিসেবি খরচ করে অর্থাৎ অমিতব্যয়ী তাকে ‘উড়নচণ্ডী’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:54.596Z'::timestamp
WHERE "id" = 99901;
UPDATE "Question" SET
  "question" = '‘উলুবনে মুক্তা ছড়ানো’ - এর সঠিক অর্থ -',
  "options" = '["অজায়গায় গমন করা","অপাত্রে সম্প্রদান করা","অপাত্রে অনুসন্ধান করা","স্থানে যোগাযোগ করা"]'::jsonb,
  "correctAnswer" = 'অপাত্রে সম্প্রদান করা',
  "explanation" = 'অযোগ্য বা অপাত্রে মূল্যবান বস্তু দান করাকে ‘উলুবনে মুক্তা ছড়ানো’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:36:54.940Z'::timestamp
WHERE "id" = 99902;
UPDATE "Question" SET
  "question" = '‘চোখের বালি’ বাগধারাটির অর্থ কোনটি?',
  "options" = '["শত্রু","চক্ষুরোগ","শুভাকাঙ্ক্ষী","বন্ধু"]'::jsonb,
  "correctAnswer" = 'শত্রু',
  "explanation" = '‘চোখের বালি’ বাগধারার অর্থ শত্রু বা অপ্রিয় ব্যক্তি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:08.760Z'::timestamp
WHERE "id" = 99938;
UPDATE "Question" SET
  "question" = 'যার কোনো মূল্য নেই, তাকে বাগধারা দিয়ে প্রকাশ করলে কোনটা হবে?',
  "options" = '["ঢাকাবুকা","তুলসী বনের বাঘ","তামার বিষ","ঢাকের বায়া"]'::jsonb,
  "correctAnswer" = 'ঢাকের বায়া',
  "explanation" = 'মূল্যহীন বা অকেজো বস্তুকে ঢাকের বায়া বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:14.924Z'::timestamp
WHERE "id" = 99958;
UPDATE "Question" SET
  "question" = '‘ঢাকের কাঠি’ বাগধারার অর্থ-',
  "options" = '["সাহায্যকারী","তোষামুদে","বাদক","স্বাস্থ্যহীন লোক"]'::jsonb,
  "correctAnswer" = 'তোষামুদে',
  "explanation" = 'তোষামোদকারী বা চাটুকার ব্যক্তিকে ‘ঢাকের কাঠি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:15.701Z'::timestamp
WHERE "id" = 99959;
UPDATE "Question" SET
  "question" = '‘তামার বিষ’ বাগধারার সঠিক অর্থ কি?',
  "options" = '["ভীষণ বিষাক্ত","নির্দয়","অর্থের কু প্রভাব","তামা থেকে উৎপন্ন বিষ"]'::jsonb,
  "correctAnswer" = 'অর্থের কু প্রভাব',
  "explanation" = 'অর্থের প্রভাবে কুপ্রভাব বা চরিত্র নষ্ট হওয়াকে ‘তামার বিষ’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:16.338Z'::timestamp
WHERE "id" = 99961;
UPDATE "Question" SET
  "question" = '‘তেলও কম ভাজা ও মুখমুচে’ বাগধারার বিশিষ্ট অর্থ-',
  "options" = '["অভাবে সান্ত্বনা","অল্প উপচাকরণে ভাল ব্যবস্থা","অল্প সন্তুষ্ট","তেলে ভাজা"]'::jsonb,
  "correctAnswer" = 'অল্প উপচাকরণে ভাল ব্যবস্থা',
  "explanation" = 'সামান্য উপকরণে চমৎকার বা ভালো ব্যবস্থা করাকে বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:16.649Z'::timestamp
WHERE "id" = 99962;
UPDATE "Question" SET
  "question" = 'সঠিক অর্থ কোনটি? ‘তালপাতার সেপাই’',
  "options" = '["অত্যন্ত ভদ্র","পক্ষপাতদুষ্ট","অত্যন্ত আদুরে","অত্যন্ত দুর্বল"]'::jsonb,
  "correctAnswer" = 'অত্যন্ত দুর্বল',
  "explanation" = 'স্বাস্থ্যহীন ও দুর্বল প্রকৃতির মানুষকে ‘তালপাতার সেপাই’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:17.037Z'::timestamp
WHERE "id" = 99963;
UPDATE "Question" SET
  "question" = '‘তাসের ঘর’-এর অর্থ কি?',
  "options" = '["বিশৃঙ্খলা","এলোমেলো","ক্ষণস্থায়ী","তাসের খেলার ঘর"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'যা সহজে ভেঙে যায় বা ক্ষণস্থায়ী তাকে ‘তাসের ঘর’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:17.733Z'::timestamp
WHERE "id" = 99964;
UPDATE "Question" SET
  "question" = 'ত্রিশঙ্কুদর্শা--',
  "options" = '["বিপর্যয় হওয়া","অবাক হওয়া","দোটানা অবস্থা হওয়া","মাত্রাজ্ঞানহীন হওয়া"]'::jsonb,
  "correctAnswer" = 'দোটানা অবস্থা হওয়া',
  "explanation" = 'কোনো অবস্থাতেই স্থির থাকতে না পেরে মাঝপথে ঝুলে থাকাকে ‘ত্রিশঙ্কু দশা’ বা দোটানা অবস্থা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:18.395Z'::timestamp
WHERE "id" = 99966;
UPDATE "Question" SET
  "question" = '‘দুকান কাটা’ বাগধারার অর্থ --',
  "options" = '["বেহায়া","দাগি আসামি","নিরীহ ব্যক্তি","অসুস্থ ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'বেহায়া',
  "explanation" = 'নির্লজ্জ বা বেহায়া ব্যক্তিকে ‘দুকান কাটা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:18.678Z'::timestamp
WHERE "id" = 99967;
UPDATE "Question" SET
  "question" = '‘দুধের মাছি’ বাগধারার অর্থ-',
  "options" = '["দুধ খাওয়া মাছি","দুধে বসা মাছি","সুসময়ের বন্ধু","অসময়ের বন্ধু"]'::jsonb,
  "correctAnswer" = 'সুসময়ের বন্ধু',
  "explanation" = 'সুসময়ের চাটুকার বা সুসময়ের বন্ধুকে ‘দুধের মাছি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:19.512Z'::timestamp
WHERE "id" = 99968;
UPDATE "Question" SET
  "question" = 'বাগধারাটির অর্থ নির্ণয় করুন- ‘ধামাধরা’',
  "options" = '["কপট গাম্ভীর্য","চাটুকারিতা","পরিপাটি করা","মিথ্যা বলা"]'::jsonb,
  "correctAnswer" = 'চাটুকারিতা',
  "explanation" = 'তোষামোদ বা চাটুকারিতা করা অর্থে ‘ধামাধরা’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:20.332Z'::timestamp
WHERE "id" = 99971;
UPDATE "Question" SET
  "question" = '‘ধর্মের ষাঁড়’ বাগধারার অর্থ কি?',
  "options" = '["সুসময়ের বন্ধু","স্বার্থপর","বেহায়া","অকর্মণ্য","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'অকর্মণ্য',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:20.595Z'::timestamp
WHERE "id" = 99972;
UPDATE "Question" SET
  "question" = '‘স্বেচ্ছাচারী ব্যক্তি’ বাগধারা দিয়ে বোঝানো হয়েছে?',
  "options" = '["ধর্মের ষাঁড়","পোয়াবারো","রানুর দশা","বুদ্ধির টেকি"]'::jsonb,
  "correctAnswer" = 'ধর্মের ষাঁড়',
  "explanation" = 'কোনো নিয়মকানুনের তোয়াক্কা না করে স্বেচ্ছাচারে ঘুরে বেড়ানো ব্যক্তিকে ‘ধর্মের ষাঁড়’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:20.924Z'::timestamp
WHERE "id" = 99973;
UPDATE "Question" SET
  "question" = '‘নদের চাঁদ’ বাগধারাটির অর্থ কি?',
  "options" = '["অতি আকাঙ্ক্ষিত বস্তু","অহমিকাপূর্ণ নির্গুণ ব্যক্তি","অদৃষ্টের পরিহাস","বিশেষ সম্মানিত ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'অহমিকাপূর্ণ নির্গুণ ব্যক্তি',
  "explanation" = 'অযোগ্য অথচ নিজেকে খুব বড় ভাবা অহমিকাযুক্ত ব্যক্তিকে ‘নদের চাঁদ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:21.232Z'::timestamp
WHERE "id" = 99974;
UPDATE "Question" SET
  "question" = '‘নদের চাঁদ’ বাগধারাটি যে অর্থ প্রকাশ করে-',
  "options" = '["কুৎসিত ব্যক্তি অথচ কর্মপটু","দুর্বল ও ব্যক্তিত্বহীন","সুন্দর ব্যক্তি অথচ অপদার্থ","গম্ভীর অথচ কর্মপটু"]'::jsonb,
  "correctAnswer" = 'সুন্দর ব্যক্তি অথচ অপদার্থ',
  "explanation" = 'দেখতে সুন্দর অথচ ভেতরের যোগ্যতা শূন্য এমন মানুষকে ‘নদের চাঁদ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:21.497Z'::timestamp
WHERE "id" = 99975;
UPDATE "Question" SET
  "question" = '‘নিরানব্বইয়ের ধাক্কা’ বাগধারাটির অর্থ কি?',
  "options" = '["তীরে পৌঁছার ঝুকি","আসন্ন বিপদ","সঞ্চয়ের প্রবৃত্তি","মুমূর্ষু অবস্থা"]'::jsonb,
  "correctAnswer" = 'সঞ্চয়ের প্রবৃত্তি',
  "explanation" = 'এক লক্ষ টাকা পূর্ণ করতে আর মাত্র এক কম থাকা বা আরও বেশি সঞ্চয় করার প্রবল প্রবৃত্তিকেই ‘নিরানব্বইয়ের ধাক্কা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:21.766Z'::timestamp
WHERE "id" = 99976;
UPDATE "Question" SET
  "question" = '‘নখ নাড়া’ বাগধারাটির অর্থ -',
  "options" = '["ক্ষোভ প্রকাশ","নিন্দা করা","তুষ্ট করা","অহংকার প্রকাশ"]'::jsonb,
  "correctAnswer" = 'অহংকার প্রকাশ',
  "explanation" = 'অহংকার বা বড়াই প্রকাশ করা অর্থে ‘নখ নাড়া’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:22.030Z'::timestamp
WHERE "id" = 99977;
UPDATE "Question" SET
  "question" = '‘নয়ছয়’ বাগধারার অর্থ কি?',
  "options" = '["অতিরিক্ত খরচ করা","বেহিসেবী","অপচয়","অবিশ্বাস"]'::jsonb,
  "correctAnswer" = 'অপচয়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:22.357Z'::timestamp
WHERE "id" = 99978;
UPDATE "Question" SET
  "question" = '‘নেই আঁকড়া’ - এর সঠিক অর্থ কোনটি?',
  "options" = '["দ্বন্দ্ব","সত্যতা","একগুঁয়ে","রগচটা"]'::jsonb,
  "correctAnswer" = 'একগুঁয়ে',
  "explanation" = 'একগুঁয়ে বা নাছোড়বান্দা স্বভাবের মানুষকে ‘নেই আঁকড়া’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:22.668Z'::timestamp
WHERE "id" = 99979;
UPDATE "Question" SET
  "question" = '‘নয় ছয়’ বাগধারার অর্থ কোনটি?',
  "options" = '["গুছিয়ে রাখা","ফেলে দেওয়া","এলোমেলো","এর কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'ফেলে দেওয়া',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:23.033Z'::timestamp
WHERE "id" = 99980;
UPDATE "Question" SET
  "question" = '‘নাটকের গুরু’ বাগধারার অর্থ-',
  "options" = '["খলনায়ক","নাট্যগুরু","মূলনায়ক","গুরু"]'::jsonb,
  "correctAnswer" = 'মূলনায়ক',
  "explanation" = 'কোনো ঘটনার মূল চালিকাশক্তি বা মূলনায়ককে ‘নাটকের গুরু’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:23.382Z'::timestamp
WHERE "id" = 99981;
UPDATE "Question" SET
  "question" = '‘পটল তোলা’ এই বাগধারাটির সঠিক অর্থ কোনটি?',
  "options" = '["পটল গাছ হতে পটল তোলা","পরীক্ষায় ফেল করা","মারা যাওয়া","পটল খাওয়া"]'::jsonb,
  "correctAnswer" = 'মারা যাওয়া',
  "explanation" = '‘পটল তোলা’ বাগধারার বিশিষ্ট অর্থ হলো মারা যাওয়া বা মৃত্যু হওয়া।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:24.180Z'::timestamp
WHERE "id" = 99984;
UPDATE "Question" SET
  "question" = '‘পায়াভাবী’ কথাটির অর্থ কি?',
  "options" = '["অহংকার","বেকেয়াদা","বেহায়াপনা","নির্দয়"]'::jsonb,
  "correctAnswer" = 'অহংকার',
  "explanation" = '‘পায়াভাবী’ বা পা ভারী হওয়া অর্থ অহংকার প্রকাশ পাওয়া।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:24.442Z'::timestamp
WHERE "id" = 99985;
UPDATE "Question" SET
  "question" = '‘পাথরে পাঁচ কিল’ বাগধারাটির সঠিক অর্থ কি?',
  "options" = '["অতিরিক্ত সুবিধা","সর্বস্বান্ত হওয়া","সুখের সময়","ধাক্কা সামলানো"]'::jsonb,
  "correctAnswer" = 'সুখের সময়',
  "explanation" = '‘পাথরে পাঁচ কিল’ বা পাঁচ কিলে পড়া অর্থ অত্যন্ত সুখের সময় বা সৌভাগের দিন আসা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:24.816Z'::timestamp
WHERE "id" = 99986;
UPDATE "Question" SET
  "question" = '‘পুকুর চুরি’ বাগধারাটির অর্থ-',
  "options" = '["অবাস্তব বস্তু","বড় ধরনের চুরি","পুকুর চুরি করা","লোপাট"]'::jsonb,
  "correctAnswer" = 'বড় ধরনের চুরি',
  "explanation" = 'বড় বা মারাত্মক ধরনের দুর্নীতি বা চুরি করাকে ‘পুকুর চুরি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:25.481Z'::timestamp
WHERE "id" = 99988;
UPDATE "Question" SET
  "question" = '‘পঞ্চমুখ’ কথাটির অর্থ হলো-',
  "options" = '["পাঁচ জনের প্রশংসিত মুখ","পাঁচটি মুখের সমাহার","প্রশংসায় মুখরিত হওয়া","উপরের কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'প্রশংসায় মুখরিত হওয়া',
  "explanation" = 'কোনো বিষয়ে অত্যন্ত প্রশংসা করা বা মুখর হওয়া অর্থে ‘পঞ্চমুখ’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:25.914Z'::timestamp
WHERE "id" = 99989;
UPDATE "Question" SET
  "question" = '‘ফপর দালালি’ সঠিক অর্থ কোনটি?',
  "options" = '["জ্ঞান দান করা","অন্যায় আবদার করা","ক্ষমতার বাহাদুরি","অনাহুত ব্যক্তির মাতব্বরি","চক্রান্ত করা"]'::jsonb,
  "correctAnswer" = 'অনাহুত ব্যক্তির মাতব্বরি',
  "explanation" = 'অপ্রয়োজনে বা না ডেকে অন্য বিষয়ে মাতব্বরি করাকে ‘ফপর দালালি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:26.269Z'::timestamp
WHERE "id" = 99990;
UPDATE "Question" SET
  "question" = '‘ফেল্লু পার্টি’ বাগধারাটির অর্থ কি?',
  "options" = '["ক্ষমতাসীম পার্টি","বিরোধী পার্টি","কদরহীন লোক","নিকৃষ্ট লোক"]'::jsonb,
  "correctAnswer" = 'কদরহীন লোক',
  "explanation" = 'গুরুত্বহীন বা অবহেলিত লোকজনকে ‘ফেল্লু পার্টি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:27.275Z'::timestamp
WHERE "id" = 99991;
UPDATE "Question" SET
  "question" = '‘ব্যাঙের আধুলি’ এই বাগধারার অন্তর্নিহিত অর্থ হলো-',
  "options" = '["সামান্য ধনে অহংকার","অসম্ভব ঘটনা","কৃপণের ধন","যার কোনো মূল্য নেই"]'::jsonb,
  "correctAnswer" = 'সামান্য ধনে অহংকার',
  "explanation" = 'অল্প ধন বা সামান্য পুঁজি নিয়ে বড়াই করাকে ‘ব্যাঙের আধুলি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:27.667Z'::timestamp
WHERE "id" = 99992;
UPDATE "Question" SET
  "question" = '‘ব্যাঙের সর্দি’ বলতে কি বোঝায়?',
  "options" = '["রোগ বিশেষ","অসম্ভব ঘটনা","প্রতারণা","সম্ভাব্য ঘটনা"]'::jsonb,
  "correctAnswer" = 'অসম্ভব ঘটনা',
  "explanation" = 'যা কোনোভাবেই ঘটার নয় বা অবাস্তব কল্পনা, তাকে ‘ব্যাঙের সর্দি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:28.573Z'::timestamp
WHERE "id" = 99993;
UPDATE "Question" SET
  "question" = 'বাগধারার অর্থ নির্ণয় করুন- ‘বাঘের চোখ’',
  "options" = '["দুঃসাধ্য বস্তু","भयानक বস্তু","অমূল্য সম্পদ","অসম্ভব বস্তু","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'দুঃসাধ্য বস্তু',
  "explanation" = '‘বাঘের চোখ’ অর্থ অত্যন্ত কঠিন বা দুঃসাধ্য কোনো বস্তু অর্জন করা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:37:28.910Z'::timestamp
WHERE "id" = 99994;
UPDATE "Question" SET
  "question" = '‘বাঘের মাসি’ বাগধারাটির অর্থ কি?',
  "options" = '["ভয়াতুর","ধনী ব্যক্তি","গরীব মানুষ","আরাম প্রিয় ব্যক্তি","নির্ভীক"]'::jsonb,
  "correctAnswer" = 'আরাম প্রিয় ব্যক্তি',
  "explanation" = 'বিড়ালকে বাঘের মাসি বলা হয় এবং বিড়াল ও অলস প্রকৃতির আরামপ্রিয় জীব অর্থে এটি ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:29.218Z'::timestamp
WHERE "id" = 99995;
UPDATE "Question" SET
  "question" = '‘বক দেখানো’ বাগধারাটির অর্থ কি?',
  "options" = '["কথায় পটু","পড়ুয়া","অশোভনভাবে বিদ্রূপ করা","মতিচ্ছন্ন হওয়া"]'::jsonb,
  "correctAnswer" = 'অশোভনভাবে বিদ্রূপ করা',
  "explanation" = 'বিদ্রূপ করা বা ভেংচি কাটা অর্থে ‘বক দেখানো’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:29.484Z'::timestamp
WHERE "id" = 99996;
UPDATE "Question" SET
  "question" = 'বাগধারার অর্থ নির্ণয় করুন : ‘বক ধার্মিক’-',
  "options" = '["অতি ধার্মিক","উশৃঙ্খল","প্রাচীনপন্থী","ভণ্ড"]'::jsonb,
  "correctAnswer" = 'ভণ্ড',
  "explanation" = 'ধার্মিকতার ভান করে যারা কুটিল কাজ করে তাদের ‘বক ধার্মিক’ বা ভণ্ড বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:29.753Z'::timestamp
WHERE "id" = 99997;
UPDATE "Question" SET
  "question" = '‘বিড়ালের আড়াই পা’ বাগধারার অর্থ কি?',
  "options" = '["বেহায়াপনা","লাফঝাঁপ","লাফালাফি","লজ্জা"]'::jsonb,
  "correctAnswer" = 'বেহায়াপনা',
  "explanation" = 'নির্লজ্জ ভাব বা বেহায়াপনা প্রকাশ করাকে ‘বিড়ালের আড়াই পা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:30.117Z'::timestamp
WHERE "id" = 99998;
UPDATE "Question" SET
  "question" = '‘বিড়াল তপস্বী’ বাগধারার অর্থ নির্ণয় কর।',
  "options" = '["ধার্মিক","ভণ্ড সাধু","প্রাচীনপন্থি","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'ভণ্ড সাধু',
  "explanation" = 'সাধু সাজার ভান করে যারা অসৎ কাজ করে তাদের ‘বিড়াল তপস্বী’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:30.471Z'::timestamp
WHERE "id" = 99999;
UPDATE "Question" SET
  "question" = '‘বালির বাঁধ’- বাগধারার প্রকৃত অর্থ কোনটি?',
  "options" = '["বালি দ্বারা নির্মিত বাঁধ","ক্ষণস্থায়ী বস্তু","খেলনা","প্রতিরোধক"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী বস্তু',
  "explanation" = 'যা খুব দ্রুত ভেঙে যায় বা স্থায়ী হয় না, তাকে ‘বালির বাঁধ’ অর্থাৎ ক্ষণস্থায়ী বস্তু বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:31.173Z'::timestamp
WHERE "id" = 100000;
UPDATE "Question" SET
  "question" = '‘বড়র পিরীতি বালির বাঁধ’ বাগধারার সঠিক অর্থ-',
  "options" = '["কোন বাধ্যবাধকতা নেই","একতরফা","চাপের মুখে ভেঙে যায়","ভঙ্গুর"]'::jsonb,
  "correctAnswer" = 'ভঙ্গুর',
  "explanation" = 'বড়লোকের বা উচ্চ স্তরের প্রেম-ভালোবাসা খুব দ্রুত ভেঙে যায় বা ভঙ্গুর হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:31.490Z'::timestamp
WHERE "id" = 100001;
UPDATE "Question" SET
  "question" = '‘বচচোরা’ বাগধারার অর্থ হলো-',
  "options" = '["পাকা আম","কপটচারী","কপটহীন ব্যক্তি","ভণ্ডসাধু"]'::jsonb,
  "correctAnswer" = 'কপটচারী',
  "explanation" = 'বাইরে ভালো সাজার ভান করে ভেতরে কুটিল মনোভাব পোষণকারীকে ‘বচচোরা’ বা কপটচারী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:31.797Z'::timestamp
WHERE "id" = 100002;
UPDATE "Question" SET
  "question" = 'নিচের কোনটি ‘সুসময়ের বন্ধু’ অর্থের প্রকাশক?',
  "options" = '["নদের চাঁদ","একাদশে বৃহস্পতি","বসন্তের কোকিল","মানিক জোড়"]'::jsonb,
  "correctAnswer" = 'বসন্তের কোকিল',
  "explanation" = 'সুসময়ে যাদের দেখা মেলে কিন্তু দুর্দিনে পাওয়া যায় না তাদের ‘বসন্তের কোকিল’ বা সুসময়ের বন্ধু বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:32.061Z'::timestamp
WHERE "id" = 100003;
UPDATE "Question" SET
  "question" = 'বাগধারা যুগলদের মধ্যে কোন জোড়া সর্বাধিক সমার্থকবাচক?',
  "options" = '["বক ধার্মিক, ভিজে বেড়াল","বক ধার্মিক, বিড়াল তপস্বী","রুই-কাতলা, কেউ কেটা","অমাবস্যার চাঁদ, আকাশ কুসুম"]'::jsonb,
  "correctAnswer" = 'বক ধার্মিক, বিড়াল তপস্বী',
  "explanation" = 'বক ধার্মিক ও বিড়াল তপস্বী উভয়ই ‘ভণ্ড’ অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:32.326Z'::timestamp
WHERE "id" = 100004;
UPDATE "Question" SET
  "question" = 'নিচের বাগধারার কোন জোড়াটি ভিন্নার্থক?',
  "options" = '["বকধার্মিক-বিড়াল তপস্বী","মণিকাঞ্চন যোগ-সোনায় সোহাগা","ব্যাঙের আধুলি-ব্যাঙের সর্দি","অন্ধের যষ্টি-অন্ধের নড়ি"]'::jsonb,
  "correctAnswer" = 'ব্যাঙের আধুলি-ব্যাঙের সর্দি',
  "explanation" = 'ব্যাঙের আধুলি অর্থ সামান্য ধন আর ব্যাঙের সর্দি অর্থ অসম্ভব ব্যাপার, তাই এরা ভিন্নার্থক।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:33.235Z'::timestamp
WHERE "id" = 100006;
UPDATE "Question" SET
  "question" = 'বাগধারা যুগলদের মধ্যে কোন জোড়া সর্বাধিক সমার্থকবোধক?',
  "options" = '["বুদ্ধির ঢেঁকি : গোবর গণেশ","খয়ের খাঁ : ঢাকের কাঠি","বিড়াল তপস্বী : সুসময়ের বন্ধু","গদাইলস্করী চাল : দূরদর্শী"]'::jsonb,
  "correctAnswer" = 'বুদ্ধির ঢেঁকি : গোবর গণেশ',
  "explanation" = '‘বুদ্ধির ঢেঁকি’ ও ‘গোবর গণেশ’ উভয় বাগধারাই নিরেট বোকা বা অপদার্থ অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:33.499Z'::timestamp
WHERE "id" = 100007;
UPDATE "Question" SET
  "question" = '‘ভিজে বিড়াল’ বাগধারাটির অর্থ-',
  "options" = '["কপট","কৃপণ","কুৎসিত","কৌতুক"]'::jsonb,
  "correctAnswer" = 'কপট',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:33.853Z'::timestamp
WHERE "id" = 100008;
UPDATE "Question" SET
  "question" = '‘ভানুগতির খেল’ প্রবচনটি বোঝায়-',
  "options" = '["চালবাজি","ভেলকিবাজি","ফোটকাবাজি","ফেরেববাজি"]'::jsonb,
  "correctAnswer" = 'ভেলকিবাজি',
  "explanation" = 'ভানুমতীর খেল বা ভানুগতির খেল অর্থ জাদুকরি ব্যাপার বা ভেলকিবাজি।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:34.117Z'::timestamp
WHERE "id" = 100009;
UPDATE "Question" SET
  "question" = '‘ভাগ্যের দোহাই দেওয়া’ বাগধারাটির সমার্থক কোনটি?',
  "options" = '["কপালে হাত দেওয়া","হাতে মাথা কাটা","হাতের লক্ষ্মী পায়ে ঠেলা","হাত কামড়ানো","হাত কচলানো"]'::jsonb,
  "correctAnswer" = 'কপালে হাত দেওয়া',
  "explanation" = 'দুর্ভাগ্য বা কপাল পোড়া অর্থে কপালে হাত দেওয়া ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:34.382Z'::timestamp
WHERE "id" = 100010;
UPDATE "Question" SET
  "question" = '‘নির্মম’- কোন বাগধারা দিয়ে বোঝানো হয়েছে?',
  "options" = '["ইঁদুর কপালে","অন্তর টিপুনি","বিষের পুতুল","মাছের মা"]'::jsonb,
  "correctAnswer" = 'মাছের মা',
  "explanation" = 'নির্মম বা হৃদয়হীন অর্থে ''মাছের মা'' বাগধারাটি আসে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:35.013Z'::timestamp
WHERE "id" = 100012;
UPDATE "Question" SET
  "question" = '‘মুখচোরা’ বাগধারাটির অর্থ কি?',
  "options" = '["লাজুক","ভীতু","স্পষ্টভাষী","বাচাল"]'::jsonb,
  "correctAnswer" = 'লাজুক',
  "explanation" = 'অতিরিক্ত লাজুক প্রকৃতির মানুষকে ‘মুখচোরা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:35.285Z'::timestamp
WHERE "id" = 100013;
UPDATE "Question" SET
  "question" = '‘নিরর্থক অপব্যয়’ প্রকাশ করে কোনটি?',
  "options" = '["মশা মারতে কামান দাগানো","ভস্মে ঘি ঢালা","অধিক সন্ন্যাসীতে গাজন নষ্ট","গরু মেরে জুতা দান"]'::jsonb,
  "correctAnswer" = 'ভস্মে ঘি ঢালা',
  "explanation" = 'নিষ্ফল বা অপাত্রে কোনো কিছু দান/অপচয় করাকে ‘ভস্মে ঘি ঢালা’ বা নিরর্থক অপব্যয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:35.550Z'::timestamp
WHERE "id" = 100014;
UPDATE "Question" SET
  "question" = '‘মাছি মারা কেরানি’- প্রবচনটির অর্থ -',
  "options" = '["মূর্খ","অগ্র-পশ্চাৎ বিবেচনাধীন","দূরদৃষ্টির অভাব","বিচারবোধহীন নকলবিশ"]'::jsonb,
  "correctAnswer" = 'বিচারবোধহীন নকলবিশ',
  "explanation" = 'অন্ধভাবে বা বিচারবুদ্ধি ছাড়াই অন্যের কাজ বা লেখা হুবহু নকল করাকে ‘মাছি মারা কেরানি’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:37.032Z'::timestamp
WHERE "id" = 100017;
UPDATE "Question" SET
  "question" = '‘মন না মতি’ বাগধারাটির অর্থ কি?',
  "options" = '["অপদার্থ","মূল্যবান","অস্থির মানব মন","অরাজক"]'::jsonb,
  "correctAnswer" = 'অস্থির মানব মন',
  "explanation" = 'যার মন স্থির নয় বা চঞ্চল প্রকৃতির, তাকে ‘মন না মতি’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:37.923Z'::timestamp
WHERE "id" = 100018;
UPDATE "Question" SET
  "question" = '‘মাও ধরা’ - বাগধারাটির অর্থ কি?',
  "options" = '["ভান করা","উভয়সংকট","দায়িত্ব নেওয়া","নেশা করা"]'::jsonb,
  "correctAnswer" = 'দায়িত্ব নেওয়া',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:38.186Z'::timestamp
WHERE "id" = 100019;
UPDATE "Question" SET
  "question" = '‘রামগুরুর ছানা’ কথাটির অর্থ-',
  "options" = '["কাল্পনিক জন্তু","মুরগি","পুরাণোক্ত পাখি","গোমড়ামুখো লোক"]'::jsonb,
  "correctAnswer" = 'গোমড়ামুখো লোক',
  "explanation" = 'যারা নিজেদের খুব গুমর বা অহংকার দেখায় এবং গম্ভীর বা গোমড়ামুখো থাকে তাদের ‘রামগুরুর ছানা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:38.457Z'::timestamp
WHERE "id" = 100020;
UPDATE "Question" SET
  "question" = '‘চির অশান্তি’ বাগধারাটি কোন অর্থে যথোপযুক্ত?',
  "options" = '["ভরাডুবি","তামার বিষ","রাবণের চিতা","আকাশ ভেঙে পড়া"]'::jsonb,
  "correctAnswer" = 'রাবণের চিতা',
  "explanation" = 'চিরকালীন বা দীর্ঘস্থায়ী অশান্তি বোঝাতে ‘রাবণের চিতা’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:39.050Z'::timestamp
WHERE "id" = 100022;
UPDATE "Question" SET
  "question" = '‘রাজঘোটক’ বাগধারাটি ব্যবহৃত হয় কোন অর্থে?',
  "options" = '["চমৎকার মিল","অন্তঃসারশূন্য","বড়লোক","পশুশ্রম"]'::jsonb,
  "correctAnswer" = 'চমৎকার মিল',
  "explanation" = 'অপ্রত্যাশিত বা অদ্ভুত অথচ চমৎকার মিল বোঝাতে ‘রাজঘোটক’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:39.356Z'::timestamp
WHERE "id" = 100023;
UPDATE "Question" SET
  "question" = '‘রাজা উজির মারা’ এর সঠিক অর্থ কোনটি?',
  "options" = '["রাজা উজিরকে মেরে ফেলা","এদিক-ওদিক বলা","যা নয় তাই বলা","লম্বা চওড়া কথা বলা"]'::jsonb,
  "correctAnswer" = 'লম্বা চওড়া কথা বলা',
  "explanation" = 'অসম্ভব বা বড় বড় গালভরা কথা বলাকে ‘রাজা উজির মারা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:40.146Z'::timestamp
WHERE "id" = 100024;
UPDATE "Question" SET
  "question" = '‘রুই কাতলা’ বলতে বোঝায়-',
  "options" = '["ক্ষমতাশালী ব্যক্তি","সম্মানিত ব্যক্তি","পদস্থ ব্যক্তি","জ্ঞানী ব্যক্তি"]'::jsonb,
  "correctAnswer" = 'ক্ষমতাশালী ব্যক্তি',
  "explanation" = 'সমাজের বড় বা প্রভাবশালী ব্যক্তিদের ‘রুই কাতলা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:40.519Z'::timestamp
WHERE "id" = 100025;
UPDATE "Question" SET
  "question" = '‘যারা বাইরের ঠাট বজায় রেখে চলে’ - এই অর্থের বাগধারা কোনটি?',
  "options" = '["দমভারী","রাসভারী","লেফাফা দুরস্ত","কেতাদুরস্ত"]'::jsonb,
  "correctAnswer" = 'লেফাফা দুরস্ত',
  "explanation" = 'বাইরের আড়ম্বর বা ঠাট বজায় রাখলেও ভেতরে শূন্যতা থাকলে তাকে ‘লেফাফা দুরস্ত’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:40.786Z'::timestamp
WHERE "id" = 100026;
UPDATE "Question" SET
  "question" = '‘লেফাফা দুরস্ত’ বাগধারাটির অর্থ কি?',
  "options" = '["চৌকস ব্যক্তি","সৌখিন ব্যক্তি","পোশাক সর্বস্ব","বাইরের ঠাট বজায় রেখে চলা"]'::jsonb,
  "correctAnswer" = 'বাইরের ঠাট বজায় রেখে চলা',
  "explanation" = 'বাহ্যিক বা ওপরের ঠাট বজায় রেখে চলাই ‘লেফাফা দুরস্ত’।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:41.098Z'::timestamp
WHERE "id" = 100027;
UPDATE "Question" SET
  "question" = '‘লম্বা পায়রা’ বাগধারার সঠিক অর্থ কোনটি?',
  "options" = '["পলায়ন করা","কুচক্রী","উল্টাফল","ফুলবাবু"]'::jsonb,
  "correctAnswer" = 'ফুলবাবু',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:41.362Z'::timestamp
WHERE "id" = 100028;
UPDATE "Question" SET
  "question" = '‘শকুনি মামা’ এর অর্থ কি?',
  "options" = '["কুৎসিত মামা","সৎ মামা","কুচক্রী লোক","পাতানো মামা"]'::jsonb,
  "correctAnswer" = 'কুচক্রী লোক',
  "explanation" = 'কুটিল বা অনিষ্টকারী আত্মীয়কে ‘শকুনি মামা’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:41.711Z'::timestamp
WHERE "id" = 100029;
UPDATE "Question" SET
  "question" = '‘শাখের করাত’ বাগধারার অর্থ কি?',
  "options" = '["ভয়ংকর বস্তু","দুদিকেই বিপদ","আসন্ন বিপদ","শুভ সংবাদ"]'::jsonb,
  "correctAnswer" = 'দুদিকেই বিপদ',
  "explanation" = 'টানলেও কাটে, ঠেললেও কাটে অর্থাৎ উভয় দিকেই বিপদ হলো ‘শাখের করাত’।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:42.283Z'::timestamp
WHERE "id" = 100030;
UPDATE "Question" SET
  "question" = 'কোনটি বাগধারা বোঝায়?',
  "options" = '["চৈত্র সংক্রান্তি","পৌষ সংক্রান্তি","শিরে-সংক্রান্তি","শিব-সংক্রান্তি"]'::jsonb,
  "correctAnswer" = 'শিরে-সংক্রান্তি',
  "explanation" = '‘শিরে-সংক্রান্তি’ একটি সুপরিচিত বাগধারা।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:42.636Z'::timestamp
WHERE "id" = 100032;
UPDATE "Question" SET
  "question" = '‘শিবরাত্রির সলতে’ বাগধারার অর্থ?',
  "options" = '["একমাত্র সন্তান","কন্যা সন্তান","পুত্র সন্তান","যমজ"]'::jsonb,
  "correctAnswer" = 'একমাত্র সন্তান',
  "explanation" = 'একমাত্র বংশধর বা একমাত্র সন্তানকে ‘শিবরাত্রির সলতে’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:42.958Z'::timestamp
WHERE "id" = 100033;
UPDATE "Question" SET
  "question" = '‘শ্রীঘর’ বাগধারার অর্থ কি?',
  "options" = '["আরামপ্রিয় ঘর","সুন্দর বসার স্থান","সাজানো গোছানো ঘর","জেলখানা"]'::jsonb,
  "correctAnswer" = 'জেলখানা',
  "explanation" = 'কারাগার বা জেলখানাকে ব্যঙ্গ করে ‘শ্রীঘর’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:43.669Z'::timestamp
WHERE "id" = 100035;
UPDATE "Question" SET
  "question" = '‘অনিষ্ট করতে গিয়ে ভাল করা’ কে কী বলে?',
  "options" = '["ভিজে বেড়াল","শাপে বর","কপাল ফেরায়","অদৃষ্টের পরিহাস"]'::jsonb,
  "correctAnswer" = 'শাপে বর',
  "explanation" = 'অমঙ্গল বা ক্ষতি করতে গিয়ে উল্টো ভালো কিছু লাভ হওয়াকে ‘শাপে বর’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:44.375Z'::timestamp
WHERE "id" = 100037;
UPDATE "Question" SET
  "question" = '‘ষোলকলা’ অর্থ-',
  "options" = '["একটাকা","সম্পূর্ণ","সুন্দর কলা","ষোলটি কলা"]'::jsonb,
  "correctAnswer" = 'সম্পূর্ণ',
  "explanation" = 'কোনো কিছু পূর্ণাঙ্গ বা সম্পূর্ণ হওয়াকে ‘ষোলকলা পূর্ণ হওয়া’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:44.649Z'::timestamp
WHERE "id" = 100038;
UPDATE "Question" SET
  "question" = '‘সাক্ষী গোপাল’ অর্থ কি?',
  "options" = '["সক্রিয় দর্শক","কর্তব্যবিমুখ","কর্তব্যপরায়ণ","নিষ্ক্রিয় দর্শক"]'::jsonb,
  "correctAnswer" = 'নিষ্ক্রিয় দর্শক',
  "explanation" = 'কোনো কার্যক্রমে সরাসরি অংশ না নিয়ে শুধু উপস্থিত থাকা দর্শককে ‘সাক্ষী গোপাল’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:44.989Z'::timestamp
WHERE "id" = 100039;
UPDATE "Question" SET
  "question" = '‘সুসময়ের বন্ধু’ - কোন বাগধারা দিয়ে বোঝানো হয়েছে?',
  "options" = '["কংস মামা","দহরম মহরম","সুখের পায়রা","লেফাফা দুরস্ত"]'::jsonb,
  "correctAnswer" = 'সুখের পায়রা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:45.296Z'::timestamp
WHERE "id" = 100040;
UPDATE "Question" SET
  "question" = 'নিচের কোন বাগধারাটি ভিন্নার্থক?',
  "options" = '["আদায়-কাঁচকলায়","দা-কুমড়া","রুই-কাতলা","অহি-নকুল"]'::jsonb,
  "correctAnswer" = 'রুই-কাতলা',
  "explanation" = 'রুই-কাতলা অর্থ প্রভাবশালী ব্যক্তি, বাকিগুলো শত্রুতা বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:47.812Z'::timestamp
WHERE "id" = 100041;
UPDATE "Question" SET
  "question" = '‘শরতের শিশির’ বাগধারাটির অর্থ কি?',
  "options" = '["সচেতন হওয়া","কাশফুলের শিশির","দুঃসময়ে","ক্ষণস্থায়ী"]'::jsonb,
  "correctAnswer" = 'ক্ষণস্থায়ী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:45.867Z'::timestamp
WHERE "id" = 100042;
UPDATE "Question" SET
  "question" = 'শরতের শিশির - বাগধারা শব্দটির অর্থ কী?',
  "options" = '["সুসময়ের বন্ধু","সুসময়ের সময়","শরতের শোভা","শরতের শিউলি ফুল"]'::jsonb,
  "correctAnswer" = 'সুসময়ের বন্ধু',
  "explanation" = '‘শরতের শিশির’ অর্থ সুসময়ের বন্ধু বা যা সহজে ফুরিয়ে যায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:46.139Z'::timestamp
WHERE "id" = 100043;
UPDATE "Question" SET
  "question" = 'সঠিক অর্থ কোনটি? ‘সাপে নেউলে’',
  "options" = '["শত্রুতা","বন্ধুত্ব","অতিশয় ভাল সম্পর্ক","মহাবিপদ"]'::jsonb,
  "correctAnswer" = 'শত্রুতা',
  "explanation" = 'চিরশত্রুতা বা তীব্র বিরোধ বোঝাতে ‘সাপে নেউলে’ সম্পর্ক বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:47.196Z'::timestamp
WHERE "id" = 100045;
UPDATE "Question" SET
  "question" = 'কোনটির অর্থ ভিন্ন?',
  "options" = '["মণিকাঞ্চন যোগ","আদায় কাঁচকলায়","সোনায় সোহাগা","আমদুধে মেশা"]'::jsonb,
  "correctAnswer" = 'আদায় কাঁচকলায়',
  "explanation" = 'আদায় কাঁচকলায় অর্থ শত্রুতা, বাকিগুলো গভীর মিল বা উপযুক্ত সংযোগ বোঝায়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:48.555Z'::timestamp
WHERE "id" = 100048;
UPDATE "Question" SET
  "question" = 'নিচের কোন দুটি সমার্থক?',
  "options" = '["অহিনকুল-দা-কুমড়া","অগ্নিশর্মা-অগ্নিপরীক্ষা","তাসের ঘর-তামার বিষ","কোনোটিই নয়"]'::jsonb,
  "correctAnswer" = 'অহিনকুল-দা-কুমড়া',
  "explanation" = 'অহিনকুল ও দা-কুমড়া উভয়ই তীব্র শত্রুতা অর্থে ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:49.199Z'::timestamp
WHERE "id" = 100049;
UPDATE "Question" SET
  "question" = '‘হাতের পাঁচ’- এর সঠিক অর্থ কোনটি?',
  "options" = '["নিকট জন","পরমাত্মীয়","বন্ধু","শেষ সম্বল"]'::jsonb,
  "correctAnswer" = 'শেষ সম্বল',
  "explanation" = 'চরম বিপদের দিনে একমাত্র অবশিষ্ট সম্বলকে ‘হাতের পাঁচ’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:50.314Z'::timestamp
WHERE "id" = 100052;
UPDATE "Question" SET
  "question" = '‘হাড় হাভাতে’-বাগধারাটির অর্থ কোনটি?',
  "options" = '["রোগা","দরিদ্র","হতভাগ্য","ক্ষুধার্ত"]'::jsonb,
  "correctAnswer" = 'হতভাগ্য',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:50.621Z'::timestamp
WHERE "id" = 100053;
UPDATE "Question" SET
  "question" = '‘হাত চালানো’ বাগধারার অর্থ কি?',
  "options" = '["মার দাও","সাহায্য চাও","দক্ষ হও","তাড়াতাড়ি করা"]'::jsonb,
  "correctAnswer" = 'তাড়াতাড়ি করা',
  "explanation" = 'দ্রুত বা দ্রুতগতিতে কাজ সম্পন্ন করাকে ‘হাত চালানো’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:51.193Z'::timestamp
WHERE "id" = 100055;
UPDATE "Question" SET
  "question" = '‘হাড় জুড়ানো’ বাগধারার অর্থ কি?',
  "options" = '["স্বস্তি লাভ করা","মারা যাওয়া","বিশ্রাম নেওয়া","আরোগ্য লাভ করা"]'::jsonb,
  "correctAnswer" = 'স্বস্তি লাভ করা',
  "explanation" = 'শান্তি বা স্বস্তি পাওয়া অর্থে ‘হাড় জুড়ানো’ ব্যবহৃত হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:51.472Z'::timestamp
WHERE "id" = 100056;
UPDATE "Question" SET
  "question" = '‘হাত কামড়ানো’ বাগধারার অর্থ কি?',
  "options" = '["আফসোস করা","চিন্তা করা","আঘাতের হুমকি দেওয়া","বদলা নেওয়া"]'::jsonb,
  "correctAnswer" = 'আফসোস করা',
  "explanation" = 'অনুশোচনা করা বা পস্তানোকে ‘হাত কামড়ানো’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:51.856Z'::timestamp
WHERE "id" = 100057;
UPDATE "Question" SET
  "question" = '‘হাত জোড়া থাকা’ বাগধারার অর্থ কি?',
  "options" = '["কর্মব্যস্ত থাকা","অলস থাকা","নিষ্ক্রিয় হয়ে যাওয়া","চিন্তায় পড়া"]'::jsonb,
  "correctAnswer" = 'কর্মব্যস্ত থাকা',
  "explanation" = 'কাজে ব্যস্ত থাকাকে ‘হাত জোড়া থাকা’ বা ফুরসত না থাকা বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:52.159Z'::timestamp
WHERE "id" = 100058;
UPDATE "Question" SET
  "question" = '‘হাত ধুয়ে বসা’ বাগধারার অর্থ কী?',
  "options" = '["খেতে বসা","আশা ত্যাগ করা","ভণ্ডামী করা","সাধু সাজা"]'::jsonb,
  "correctAnswer" = 'আশা ত্যাগ করা',
  "explanation" = 'কোনো বিষয়ে আশা ছেড়ে দেওয়া বা সম্বন্ধ বিচ্ছেদ করাকে ‘হাত ধুয়ে বসা’ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:37:52.433Z'::timestamp
WHERE "id" = 100059;
UPDATE "Question" SET
  "question" = '‘হাত টান’ বাগধারার অর্থ-',
  "options" = '["কৃপণ স্বভাব","চুরির অভ্যাস","লম্বা হাত","টাকা পয়সার অভাব"]'::jsonb,
  "correctAnswer" = 'চুরির অভ্যাস',
  "explanation" = 'সামান্য বা গোপনে চুরির বদভ্যাস থাকাকে ‘হাত টান’ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:52.774Z'::timestamp
WHERE "id" = 100060;
UPDATE "Question" SET
  "question" = '‘হালে পানি পাওয়া’ অর্থ কি?',
  "options" = '["বিপদে পতিত হওয়া","বিপদমুক্ত হওয়া","বিপদাপন্ন হওয়া","বিপদে ধৈর্য ধারণ করা"]'::jsonb,
  "correctAnswer" = 'বিপদমুক্ত হওয়া',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:37:53.355Z'::timestamp
WHERE "id" = 100062;
UPDATE "Question" SET
  "question" = '‘হত্যা করার ইচ্ছা’ - এক কথায় কী হবে?',
  "options" = '["জিঘাংসা","বুভুক্ষা","জিগীষা","জিজীবিষা"]'::jsonb,
  "correctAnswer" = 'জিঘাংসা',
  "explanation" = 'কাউকে হত্যা বা হনন করার ইচ্ছাকে এক কথায় জিঘাংসা বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:08.707Z'::timestamp
WHERE "id" = 100276;
UPDATE "Question" SET
  "question" = '‘যার আকার কুৎসিত’ এক কথায় প্রকাশ করুন।',
  "options" = '["কুশ্রী","বিশ্রী","কদর্য","কদাকার"]'::jsonb,
  "correctAnswer" = 'কদর্য',
  "explanation" = 'কুৎসিত আকার বা গঠনকে কদর্য বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:30.688Z'::timestamp
WHERE "id" = 100337;
UPDATE "Question" SET
  "question" = 'সঠিক বাক্য সংকোচন ‘বাচাল’ এর পুরো বাক্য কোনটি?',
  "options" = '["যেখানে বেশি বলা হয়েছে","যে বেশি কথা বলে","বেশি গল্প বলে","যেখানে বেশি লোক আছে"]'::jsonb,
  "correctAnswer" = 'যে বেশি কথা বলে',
  "explanation" = 'যে ব্যক্তি খুব বেশি কথা বলে তাকে বাচাল বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:30.951Z'::timestamp
WHERE "id" = 100338;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : দ্বারে থাকে যে =',
  "options" = '["দ্বাররক্ষী","দৌবারিক","দ্বারিকা","দারোয়ান"]'::jsonb,
  "correctAnswer" = 'দৌবারিক',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:31.617Z'::timestamp
WHERE "id" = 100340;
UPDATE "Question" SET
  "question" = '‘কথায় বর্ণনা করা যায় না’ – এ বাক্যের সংক্ষিপ্ত রূপ কী?',
  "options" = '["বর্ণনাতীত","অনির্বচনীয়","অবর্ণনীয়","নির্বচনীয়"]'::jsonb,
  "correctAnswer" = 'অবর্ণনীয়',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:32.145Z'::timestamp
WHERE "id" = 100342;
UPDATE "Question" SET
  "question" = '‘খেচর’ কোনটি?',
  "options" = '["জলচারী","আকাশচারী","স্থলচারী"]'::jsonb,
  "correctAnswer" = 'আকাশচারী',
  "explanation" = 'আকাশে বিচরণকারী প্রাণীকে খেচর বা আকাশচারী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:40:32.744Z'::timestamp
WHERE "id" = 100344;
UPDATE "Question" SET
  "question" = '‘জলে চরে যে’- এক কথায় প্রকাশ করুন -',
  "options" = '["জলচর","জলজ","জলীয়","জলচরা"]'::jsonb,
  "correctAnswer" = 'জলচর',
  "explanation" = 'জলে বসবাস বা বিচরণকারী প্রাণীকে জলচর বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:33.131Z'::timestamp
WHERE "id" = 100345;
UPDATE "Question" SET
  "question" = '‘শত্রুকে পীড়া দেয় যে’ - এর সঠিক বাক্য সংকোচন হলো-',
  "options" = '["শত্রুঘ্ন","শত্রুহন্তা","পরন্তপ","জিঘাংসা"]'::jsonb,
  "correctAnswer" = 'পরন্তপ',
  "explanation" = 'শত্রুকে সন্তাপ বা পীড়া দেয় যে তাকে পরন্তপ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:33.393Z'::timestamp
WHERE "id" = 100346;
UPDATE "Question" SET
  "question" = 'এক কথায় প্রকাশ করুন : ‘মর্মকে পীড়া দেয় যা’।',
  "options" = '["মর্মন্তদ","মর্মভেদী","মর্মস্পর্শী","পীড়াদায়ক"]'::jsonb,
  "correctAnswer" = 'মর্মন্তদ',
  "explanation" = 'যা মর্ম বা হৃদয়কে তীব্রভাবে আহত বা পীড়া দেয় তা মর্মন্তদ।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:33.666Z'::timestamp
WHERE "id" = 100347;
UPDATE "Question" SET
  "question" = 'পায়ে হেঁটে গমন করে না যে -',
  "options" = '["প্লবগ","ভুজগ","সবকটি","পন্নগ"]'::jsonb,
  "correctAnswer" = 'পন্নগ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:34.393Z'::timestamp
WHERE "id" = 100349;
UPDATE "Question" SET
  "question" = '‘তিন মোহনার মিলন যেখানে’ – এক কথায় কী হবে?',
  "options" = '["তিন মোহনা","ত্রয়ী","ত্রিমোহনা","তেমোহনা"]'::jsonb,
  "correctAnswer" = 'ত্রিমোহনা',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:35.033Z'::timestamp
WHERE "id" = 100351;
UPDATE "Question" SET
  "question" = '‘বুকে ভর দিয়ে চলে যে প্রাণী’ – এক কথায় প্রকাশ করুন।',
  "options" = '["পারগ","উরগ","বিহগ","মোরগ"]'::jsonb,
  "correctAnswer" = 'উরগ',
  "explanation" = 'বুকে ভর দিয়ে বা পেটে ভর দিয়ে চলে যে (যেমন সাপ) তাকে উরগ বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:35.441Z'::timestamp
WHERE "id" = 100352;
UPDATE "Question" SET
  "question" = 'যে মেয়ের বিয়ে হয়নি - এর বাক্য সংকোচন কোনটি?',
  "options" = '["মৃতবৎসা","কৃতদার","অনুজা","অনূঢ়া"]'::jsonb,
  "correctAnswer" = 'অনূঢ়া',
  "explanation" = 'যার এখনো বিয়ে হয়নি এমন কুমারী মেয়েকে অনূঢ়া বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:36.252Z'::timestamp
WHERE "id" = 100354;
UPDATE "Question" SET
  "question" = '‘অনূঢ়া’ কোনটির বাক্য সংকোচন?',
  "options" = '["যে নারীর কোনো সন্তান হয় না","যে নারী বীর সন্তান প্রসব করে","যে নারীর সন্তান বাঁচে না","যে মেয়ের বিয়ে হয়নি"]'::jsonb,
  "correctAnswer" = 'যে মেয়ের বিয়ে হয়নি',
  "explanation" = 'যার বিয়ে হয়নি তাকে অনূঢ়া বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:36.612Z'::timestamp
WHERE "id" = 100355;
UPDATE "Question" SET
  "question" = '‘বীর সন্তান প্রসব করে যে নারী’- এক কথায় তাকে কী বলে?',
  "options" = '["বীরপুত্র","রত্নগর্ভা","স্বর্ণমাতা","বীরপ্রসূ"]'::jsonb,
  "correctAnswer" = 'বীরপ্রসূ',
  "explanation" = 'বীর সন্তান জন্মদানকারী নারীকে বীরপ্রসূ বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:36.873Z'::timestamp
WHERE "id" = 100356;
UPDATE "Question" SET
  "question" = '‘মুক্তি পেতে ইচ্ছুক’ – এক কথায় কী হবে?',
  "options" = '["মুমুষু","মুমুক্ষু","মুমূর্ষু","মুমুক্ষা"]'::jsonb,
  "correctAnswer" = 'মুমুক্ষু',
  "explanation" = 'মুক্তি বা মোক্ষ লাভ করার ইচ্ছাকে মুমুক্ষু বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:37.136Z'::timestamp
WHERE "id" = 100357;
UPDATE "Question" SET
  "question" = '‘যে রোগ নির্ণয়ে হাতড়ে মরে’ – এক কথায় কী হবে?',
  "options" = '["অনভিজ্ঞ","অরিদম","হাতুড়ে","ওষধি"]'::jsonb,
  "correctAnswer" = 'হাতুড়ে',
  "explanation" = 'সঠিকভাবে চিকিৎসা বা রোগ নির্ণয় না করে আন্দাজে ওষুধ দেয় যে তাকে হাতুড়ে বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:37.405Z'::timestamp
WHERE "id" = 100358;
UPDATE "Question" SET
  "question" = 'যাদের বসতবাড়ি আছে কিন্তু কৃষি জমি নেই, তাদের কী বলে?',
  "options" = '["বর্গাচাষী","ক্ষুদ্র চাষী","ভূমিহীন চাষী","প্রান্তিক চাষী"]'::jsonb,
  "correctAnswer" = 'ক্ষুদ্র চাষী',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:37.668Z'::timestamp
WHERE "id" = 100359;
UPDATE "Question" SET
  "question" = 'আকাশ ও পৃথিবীকে এক কথায় বলে :',
  "options" = '["ক্রন্দসী","রোদসী","আমশি","অতরস্পর্শী"]'::jsonb,
  "correctAnswer" = 'ক্রন্দসী',
  "explanation" = 'আকাশ ও পৃথিবীর অন্তরাল বা মধ্যবর্তী স্থানকে ক্রন্দসী বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:38.462Z'::timestamp
WHERE "id" = 100362;
UPDATE "Question" SET
  "question" = '‘জ্ঞানপাপী’ বলে-',
  "options" = '["জ্ঞানের বড়াই করে যে","সজ্ঞানে অন্যায় করে যে","অনেক জ্ঞান আছে যার","বাস্তবে জ্ঞানের প্রয়োগ করে না যে"]'::jsonb,
  "correctAnswer" = 'সজ্ঞানে অন্যায় করে যে',
  "explanation" = 'ভালো-মন্দ বা জ্ঞান থাকা সত্ত্বেও যারা জেনেশুনে অন্যায় করে তাদের জ্ঞানপাপী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:38.733Z'::timestamp
WHERE "id" = 100363;
UPDATE "Question" SET
  "question" = 'বাক্যটি এক কথায় প্রকাশ করুন- “পরিমিত ব্যয় করে যে”-',
  "options" = '["মিতব্যয়ী","কৃপণ","অপচয়কারী","বিলাসী"]'::jsonb,
  "correctAnswer" = 'মিতব্যয়ী',
  "explanation" = 'হিসাব করে বা পরিমিত খরচ করেন যিনি তাকে মিতব্যয়ী বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:38.996Z'::timestamp
WHERE "id" = 100364;
UPDATE "Question" SET
  "question" = '‘যার কোনো কিছুতে ভয় নেই’ এক কথায় প্রকাশ কী?',
  "options" = '["অভয়","ভয়শূন্য","অকুতোভয়","নির্ভীক"]'::jsonb,
  "correctAnswer" = 'অকুতোভয়',
  "explanation" = 'কোনো কিছুতেই যার ভয় বা সংকোচ নেই তাকে অকুতোভয় বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:39.258Z'::timestamp
WHERE "id" = 100365;
UPDATE "Question" SET
  "question" = 'যে ব্যয় করতে কুণ্ঠাবোধ করে- এক কথায় প্রকাশ করলে হবে-',
  "options" = '["কৃপণ","ব্যয়কুণ্ঠ","মিতব্যয়ী","হিসেবী"]'::jsonb,
  "correctAnswer" = 'কৃপণ',
  "explanation" = 'উল্লেখিত তথ্য অনুযায়ী সঠিক উত্তর নির্বাচন করুন।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:39.644Z'::timestamp
WHERE "id" = 100366;
UPDATE "Question" SET
  "question" = '‘কী করতে হবে ভেবে পায় না’- এই অবস্থাকে কী বলে?',
  "options" = '["বিশ্বত","কিংকর্তব্যবিমূঢ়","লজ্জিত","সভাষিত"]'::jsonb,
  "correctAnswer" = 'কিংকর্তব্যবিমূঢ়',
  "explanation" = 'কী করা উচিত বা অনুচিত তা বুঝতে না পেরে দিশাহারা হয়ে পড়াকে কিংকর্তব্যবিমূঢ় বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:40.110Z'::timestamp
WHERE "id" = 100367;
UPDATE "Question" SET
  "question" = '‘আটপৌরে’ শব্দটির অর্থ কী?',
  "options" = '["যা পরা উচিত নয়","যা উৎসবে পরা উচিত","যা সবসময় পরার উপযোগী"]'::jsonb,
  "correctAnswer" = 'যা সবসময় পরার উপযোগী',
  "explanation" = 'ঘরে বা প্রতিদিন সাধারণ সময়ে পরার উপযোগী পোশাককে আটপৌরে বলে।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T20:40:41.458Z'::timestamp
WHERE "id" = 100371;
UPDATE "Question" SET
  "question" = '‘যে মদের নেশা করে’ - এক কথায় প্রকাশ করুন-',
  "options" = '["মদপ্রেমিক","মদের নেশা","মদর","মাতাল"]'::jsonb,
  "correctAnswer" = 'মাতাল',
  "explanation" = 'মদের নেশায় আসক্ত বা পানকারীকে মাতাল বলা হয়।',
  "auditStatus" = 'UNREVIEWED',
  "updatedAt" = '2026-11-04T14:40:42.336Z'::timestamp
WHERE "id" = 100372;
