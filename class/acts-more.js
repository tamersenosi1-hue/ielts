/* IELTS class activities, set 2: five more games for every skill. */
(function () {
var A = window.ACTS = window.ACTS || [];
function L(id, lines) { return { id: id, intro: '', script: lines.map(function (t) { return { w: '', t: t }; }), audio: 'audio/' + id + '.mp3' }; }
function lq(id, lines, q, o, T) { return { q: q, o: o, a: 0, blk: L(id, lines), T: T || 20 }; }

/* ---------------- LISTENING (audio games) ---------------- */
A.push({ n: 5, group: 'L', cat: 'Listening skills', icon: '✏️', title: 'Listen: Names & Numbers', blurb: 'Listen to each short clip and choose exactly what you heard. Part 1 practice.', ordered: true, listen: true, qs: [
  lq('ln01', ['My surname is Whitfield. That\'s W, H, I, T, F, I, E, L, D.'], 'How is the surname spelt?', ['Whitfield', 'Whitefield', 'Witfield', 'Whitfeld']),
  lq('ln02', ['You can call me on oh seven nine six two, four four eight, one three five.'], 'What is the phone number?', ['07962 448 135', '07962 484 135', '07692 448 135', '07962 448 153']),
  lq('ln03', ['The course costs two hundred and forty-five pounds.'], 'How much is the course?', ['£245', '£254', '£2,045', '£205']),
  lq('ln04', ['We\'re at twenty-seven Larkspur Avenue. That\'s L, A, R, K, S, P, U, R.'], 'What is the address?', ['27 Larkspur Avenue', '72 Larkspur Avenue', '27 Larksbur Avenue', '27 Larkspear Avenue']),
  lq('ln05', ['The meeting is on the thirtieth of August.'], 'When is the meeting?', ['30 August', '13 August', '30 April', '3 August']),
  lq('ln06', ['Your booking reference is G, H, seven, five, nine, Q.'], 'What is the booking reference?', ['GH759Q', 'GH795Q', 'JH759Q', 'GH759K']),
  lq('ln07', ['The train leaves at a quarter to six in the evening.'], 'What time does the train leave?', ['5.45 p.m.', '6.15 p.m.', '6.45 p.m.', '5.15 p.m.']),
  lq('ln08', ['The room holds about fifteen people, not fifty.'], 'How many people does the room hold?', ['about 15', 'about 50', 'about 115', 'about 5']),
  lq('ln09', ['My email is k dot ramos at mailbox dot com.'], 'What is the email address?', ['k.ramos@mailbox.com', 'kramos@mailbox.com', 'k.ramos@mail.box.com', 'k-ramos@mailbox.com']),
  lq('ln10', ['The postcode is E, C, two, A, four, B, B.'], 'What is the postcode?', ['EC2A 4BB', 'EC2A 4PP', 'EC24 ABB', 'EG2A 4BB'])] });
A.push({ n: 6, group: 'L', cat: 'Listening skills', icon: '🎯', title: 'Listen: The Final Answer', blurb: 'Speakers change their minds. Listen to each mini-dialogue and choose the FINAL detail.', ordered: true, listen: true, qs: [
  lq('lf01', ['Shall we meet on Monday?', 'Monday\'s difficult for me. How about Wednesday?', 'Wednesday\'s fine.'], 'Which day will they meet?', ['Wednesday', 'Monday', 'Tuesday', 'Friday']),
  lq('lf02', ['A single room is sixty pounds a night.', 'And with breakfast?', 'With breakfast, it\'s seventy-two.'], 'How much is a room with breakfast?', ['£72', '£60', '£12', '£62']),
  lq('lf03', ['I\'d like to book the large hall.', 'I\'m afraid it\'s already taken, but the garden room is free.', 'Then the garden room, please.'], 'Which room is booked?', ['the garden room', 'the large hall', 'the small hall', 'no room']),
  lq('lf04', ['We usually start at nine.', 'This week, though, we\'re starting half an hour later because of the holiday.'], 'What time do they start this week?', ['9.30', '9.00', '8.30', '10.00']),
  lq('lf05', ['I was going to take the bus, but my brother offered me a lift, so I\'ll go by car.'], 'How will the speaker travel?', ['by car', 'by bus', 'on foot', 'by train']),
  lq('lf06', ['The tour lasts two hours.', 'Does that include the boat trip?', 'No, with the boat trip it\'s three hours altogether.'], 'How long is the tour with the boat trip?', ['three hours', 'two hours', 'one hour', 'five hours']),
  lq('lf07', ['Bring your passport.', 'Actually, a driving licence is enough. You don\'t need a passport.'], 'What document is needed?', ['a driving licence', 'a passport', 'both documents', 'no document']),
  lq('lf08', ['Most visitors come for the beaches, but what makes this town special is its old market.'], 'What makes the town special?', ['the old market', 'the beaches', 'the hotels', 'the weather']),
  lq('lf09', ['The class has twenty students.', 'Two have just left, so there are eighteen now.'], 'How many students are there now?', ['18', '20', '22', '2']),
  lq('lf10', ['My number is oh one six one... sorry, oh one six two, nine eight four, three three one.'], 'How does the number start?', ['0162', '0161', '0126', '0612'])] });
A.push({ n: 7, group: 'L', cat: 'Listening skills', icon: '📣', title: 'Listen: What Comes Next?', blurb: 'Listen to a lecture signpost and predict what the speaker will do next.', ordered: true, listen: true, qs: [
  lq('lw01', ['Let me give you an example of what I mean.'], 'What comes next?', ['an example', 'a summary', 'a new topic', 'a question']),
  lq('lw02', ['So, to sum up the main points of today\'s talk.'], 'What comes next?', ['a summary', 'an example', 'the first point', 'a definition']),
  lq('lw03', ['However, not everyone agrees with this view.'], 'What comes next?', ['an opposing opinion', 'more support for the same view', 'a date', 'the conclusion']),
  lq('lw04', ['Now I\'d like to turn to the second cause.'], 'What comes next?', ['a new cause', 'the first cause again', 'a joke', 'questions from the audience']),
  lq('lw05', ['What do we actually mean by the term biodiversity?'], 'What comes next?', ['a definition', 'a list of dates', 'a story', 'the end of the lecture']),
  lq('lw06', ['As a result of these changes, several problems appeared.'], 'What comes next?', ['the consequences', 'the causes', 'an apology', 'a greeting']),
  lq('lw07', ['The most important point to remember is this.'], 'What comes next?', ['a key idea, likely tested', 'a minor detail', 'a change of speaker', 'background noise']),
  lq('lw08', ['Before I go on, let me quickly go back to something I mentioned earlier.'], 'What comes next?', ['a return to an earlier point', 'a new topic', 'the conclusion', 'a break']),
  lq('lw09', ['On the positive side, the scheme created hundreds of jobs.'], 'What will probably come later?', ['the negative side', 'a recipe', 'the speaker\'s name', 'another lecture']),
  lq('lw10', ['There are three main stages in this process. The first is collection.'], 'What comes next after collection?', ['the second stage', 'the conclusion', 'a definition of process', 'an unrelated story'])] });
A.push({ n: 8, group: 'L', cat: 'Listening skills', icon: '🧭', title: 'Know the Listening Test', blurb: 'The four parts, timing and rules of the IELTS Listening test.', qs: [
  ['How many parts are there in IELTS Listening?', 'Four', 'Three', 'Two', 'Five'],
  ['How many questions are there in total?', '40', '30', '50', '20'],
  ['Part 1 is usually…', 'a conversation in an everyday social situation', 'an academic lecture', 'a discussion between students and a tutor', 'a news report'],
  ['Part 4 is usually…', 'a lecture or talk on an academic subject', 'a phone call', 'a hotel booking', 'a conversation between friends'],
  ['Part 3 is usually…', 'a discussion in an educational context', 'a monologue about a local event', 'a form filling call', 'a song'],
  ['How many times do you hear each recording?', 'Once', 'Twice', 'Three times', 'As many as you like'],
  ['On the computer test, how long do you get to check answers at the end?', '2 minutes', '10 minutes', 'No time at all', '30 minutes'],
  ['A gap says "NO MORE THAN TWO WORDS". You write "a big garden". Result?', 'Wrong, it is three words', 'Correct', 'Half a mark', 'Correct if spelled well'],
  ['What should you do in the time before each section?', 'Read the questions and predict the answers', 'Close your eyes and relax', 'Check Part 1 answers', 'Write your name'],
  ['Which word type does this gap need? "The meeting is in the ___ hall."', 'an adjective or noun (e.g. main, sports)', 'a verb', 'an adverb', 'a number only'],
  ['Are American and Australian accents used in IELTS Listening?', 'Yes, a range of accents is used', 'No, only British', 'Only in Part 4', 'Only American'],
  ['About how many correct answers out of 40 usually give Band 7?', 'About 30', 'About 15', 'About 38', 'About 20']] });
A.push({ n: 9, group: 'L', cat: 'Listening skills', icon: '🧩', title: 'Listening Question Types', blurb: 'Match the right strategy to each Listening question type.', qs: [
  ['Form completion: what should you check after writing?', 'Spelling and the word limit', 'The colour of the form', 'Your handwriting style only', 'Nothing'],
  ['Multiple choice: the speaker mentions all three options. What should you do?', 'Listen for which one is actually chosen or confirmed', 'Choose the first one mentioned', 'Choose the last one mentioned', 'Leave it blank'],
  ['Map labelling: what helps most?', 'Following the speaker\'s route from a fixed starting point', 'Guessing the letters in order', 'Counting the buildings', 'Reading Part 4'],
  ['Matching (e.g. people to opinions): the options usually…', 'are paraphrased, not said word for word', 'are read in alphabetical order', 'are never mentioned', 'are spelled out'],
  ['Choose TWO letters: how are the two answers usually given?', 'In either order; both must be correct', 'Only the first matters', 'You get no marks for one', 'You must write them alphabetically'],
  ['Note completion in Part 4: the notes usually follow…', 'the order of the lecture', 'a random order', 'the order of difficulty', 'reverse order'],
  ['Sentence completion: your answer must…', 'fit the grammar of the sentence', 'be a full sentence', 'start with a capital', 'repeat the question'],
  ['Flow-chart completion is about…', 'stages in a process or sequence', 'people\'s names', 'a map', 'phone numbers'],
  ['Table completion: what is a good first step?', 'Look at the column headings to predict answer types', 'Read the whole Reading passage', 'Write all numbers in words', 'Skip the table'],
  ['You missed an answer. What should you do?', 'Move on to the next question immediately', 'Stop and wait', 'Rewind the audio', 'Ask the invigilator'],
  ['Plan/diagram labelling often uses words like…', 'opposite, beside, in the corner', 'however, therefore', 'firstly, finally', 'I think, I believe'],
  ['Short-answer questions: which is usually acceptable?', 'Figures like 25 instead of twenty-five', 'Abbreviations you invent', 'Arabic translation', 'Drawings']] });

/* ---------------- READING ---------------- */
var YN = ['Yes', 'No', 'Not given'];
function yn(t, s, a) { return { q: 'Writer: "' + t + '"\nStatement: ' + s, o: YN, a: a, fixed: true, T: 30 }; }
A.push({ n: 14, group: 'R', cat: 'Reading skills', icon: '💭', title: 'Yes, No or Not Given', blurb: 'Does the statement agree with the WRITER\'S views or claims?', qs: [
  yn('In my view, homework does more harm than good for young children.', 'The writer thinks homework is harmful for young children.', 0),
  yn('Electric cars are not as clean as many people assume.', 'The writer believes electric cars are completely clean.', 1),
  yn('The new museum is a welcome addition to the city.', 'The new museum was too expensive.', 2),
  yn('It is unfair to blame teenagers alone for the rise in screen time.', 'The writer thinks teenagers are fully responsible for rising screen time.', 1),
  yn('Remote working has undoubtedly improved the lives of many parents.', 'The writer believes remote work has benefited some parents.', 0),
  yn('Critics who dismiss modern art have rarely studied it seriously.', 'The writer suggests many critics of modern art lack knowledge of it.', 0),
  yn('The government\'s plan is ambitious, but the funding is clearly insufficient.', 'The writer thinks the plan has enough money.', 1),
  yn('Tourism brings both opportunities and serious risks to small islands.', 'The writer thinks tourism should be banned on small islands.', 2),
  ['What is the difference between True/False/NG and Yes/No/NG?', 'Yes/No/NG is about the writer\'s opinions; T/F/NG is about facts', 'There is no difference', 'Yes/No/NG is only in General Training', 'T/F/NG is about opinions'],
  ['Which words often show a writer\'s opinion?', 'arguably, clearly, unfortunately, in my view', 'in 1995, located in, consists of', 'firstly, secondly', 'table, figure, chart'],
  ['The writer says "some experts believe X". Can you answer YES to "The writer believes X"?', 'No, unless the writer agrees with the experts', 'Yes, always', 'Only in Passage 3', 'Yes, if X is true in real life'],
  ['A statement uses "always", but the text says "often". The answer is usually…', 'No (or False)', 'Yes (or True)', 'Not given', 'Both']] });
A.push({ n: 15, group: 'R', cat: 'Reading skills', icon: '✂️', title: 'Sentence Completion', blurb: 'Choose the answer that fits the meaning, the grammar and the word limit.', qs: [
  ['"NO MORE THAN TWO WORDS". The text: "farmers used wooden ploughs". Sentence: "Early farmers worked with ___." Best answer?', 'wooden ploughs', 'used wooden ploughs', 'the wooden ploughs which', 'ploughs made of wood'],
  ['"ONE WORD ONLY". Text: "the dam caused severe flooding". Sentence: "The dam led to ___." Best answer?', 'flooding', 'severe flooding', 'caused', 'dam'],
  ['Sentence: "The researchers were surprised by the ___ of the results." Which word type?', 'a noun (e.g. accuracy)', 'a verb (e.g. accurate)', 'an adverb', 'a preposition'],
  ['Sentence: "Bees are attracted to flowers that are brightly ___." Best answer?', 'coloured', 'colour', 'colourful flowers', 'colouring them'],
  ['Text: "Within a decade, sales had tripled." Sentence: "Sales grew ___ in ten years." ONE WORD. Best answer?', 'threefold', 'tripled', 'decade', 'sales'],
  ['Text: "the scheme was abandoned due to a lack of volunteers". Sentence: "The scheme ended because there were not enough ___." Best answer?', 'volunteers', 'lack', 'schemes', 'money'],
  ['Your answer is correct but has a spelling mistake. What happens?', 'It is marked wrong', 'It gets half a mark', 'It is marked correct', 'It is ignored'],
  ['Should you change the form of the word you copy from the text?', 'No, copy it exactly as it appears', 'Yes, always make it plural', 'Yes, use synonyms', 'Only change the verb tense'],
  ['Text: "Coffee arrived in Europe in the 1600s via Venice." Sentence: "Coffee reached Europe through the city of ___."', 'Venice', 'Europe', '1600s', 'coffee'],
  ['A hyphenated word like "well-known" counts as…', 'one word', 'two words', 'three words', 'zero words'],
  ['Text: "The plant needs little water but plenty of sunlight." Sentence: "The plant requires a lot of ___."', 'sunlight', 'water', 'little water', 'plants'],
  ['Where should you look for sentence-completion answers?', 'In the text, usually in the same order as the questions', 'In the title only', 'In the questions of the next passage', 'Anywhere at random']] });
A.push({ n: 16, group: 'R', cat: 'Reading skills', icon: '📝', title: 'Summary with a Word Box', blurb: 'Choose the word from the box that fits the gap in meaning and grammar.', qs: [
  ['Summary: "The festival has become a major source of ___ for the town." Box: income / incomes / earn / rich', 'income', 'incomes', 'earn', 'rich'],
  ['Summary: "Scientists were ___ about the new findings." Box: sceptical / scepticism / doubt / doubtfully', 'sceptical', 'scepticism', 'doubt', 'doubtfully'],
  ['Summary: "The project was ___ by a lack of skilled workers." Box: delayed / delay / late / slowly', 'delayed', 'delay', 'late', 'slowly'],
  ['Summary: "Many species are now at ___ of extinction." Box: risk / danger / threat / harm', 'risk', 'danger', 'threat', 'harm'],
  ['Summary: "There was a ___ improvement in air quality." Box: marked / mark / marking / markedly', 'marked', 'mark', 'marking', 'markedly'],
  ['Summary: "The company aims to ___ its carbon emissions by 2030." Box: halve / half / halves / halving', 'halve', 'half', 'halves', 'halving'],
  ['Summary: "Children learn languages more ___ than adults." Box: easily / easy / ease / easier', 'easily', 'easy', 'ease', 'easier'],
  ['Summary: "The ___ of the bridge took six years." Box: construction / construct / constructive / constructed', 'construction', 'construct', 'constructive', 'constructed'],
  ['The box has 10 words for 5 gaps. This means…', 'some words are distractors', 'you must use all ten', 'you can write two words per gap', 'the test has a mistake'],
  ['Two box words both fit the grammar. How do you decide?', 'Check the meaning against the text', 'Choose the longer one', 'Choose the first one', 'Write both'],
  ['Summary: "Researchers found ___ evidence that the drug works." Box: little / few / a few / many', 'little', 'few', 'a few', 'many'],
  ['Summary: "The ___ majority of residents supported the plan." Box: vast / plenty / much / lot', 'vast', 'plenty', 'much', 'lot']] });
A.push({ n: 17, group: 'R', cat: 'Reading skills', icon: '👉', title: 'What Does It Refer To?', blurb: 'Follow reference words like "it", "this" and "such" to understand the passage.', qs: [
  ['"The city built a new tram line. It now carries 20,000 people a day." "It" refers to…', 'the tram line', 'the city', 'the people', 'the day'],
  ['"Bees pollinate crops. Without this, many foods would disappear." "This" refers to…', 'pollination by bees', 'crops', 'foods', 'disappearing'],
  ['"Some scientists support the idea, while others reject it." "Others" means…', 'other scientists', 'other ideas', 'other countries', 'other crops'],
  ['"Prices rose sharply in 2020. Such increases had not been seen for decades." "Such increases" refers to…', 'the sharp rise in prices in 2020', 'decades', 'prices in general', '2020 itself'],
  ['"Maria and her brother both studied law, but only the former became a judge." "The former" is…', 'Maria', 'her brother', 'the judge', 'law'],
  ['"The report made three recommendations. The first of these was to cut costs." "These" refers to…', 'the recommendations', 'the costs', 'the report', 'three people'],
  ['"Many birds migrate south. Those that stay must survive the cold." "Those" refers to…', 'birds that do not migrate', 'birds that migrate', 'the cold', 'the south'],
  ['"The museum lost funding. As a consequence, it closed two galleries." The consequence is…', 'closing two galleries', 'losing funding', 'opening galleries', 'the museum itself'],
  ['"Tea and coffee are popular, but the latter contains more caffeine." "The latter" is…', 'coffee', 'tea', 'caffeine', 'both'],
  ['"Researchers tested the theory. Their results did not support it." "Their" refers to…', 'the researchers', 'the theory', 'the results', 'the readers'],
  ['Why do reference words matter in IELTS Reading?', 'Answers often depend on knowing what "it" or "this" means', 'They are never tested', 'They show the paragraph number', 'They are always the answer'],
  ['"Plastic is cheap and durable. These qualities explain its popularity." "These qualities" are…', 'being cheap and durable', 'its popularity', 'plastic bags', 'explanations']] });
A.push({ n: 18, group: 'R', cat: 'Reading skills', icon: '🔎', title: 'Which Paragraph?', blurb: 'Matching information: find the paragraph that CONTAINS the detail.', qs: [
  ['Find: "a reference to the cost of a project". Which sentence contains it?', 'The tunnel took four years and £2 billion to complete.', 'The tunnel links two countries.', 'Engineers faced hard rock.', 'Thousands use it daily.'],
  ['Find: "an example of a failed attempt". Which sentence contains it?', 'An earlier attempt in 1880 was abandoned after only a mile.', 'The idea is very old.', 'Today, trains run every hour.', 'Tickets are cheap.'],
  ['Find: "a prediction about the future". Which sentence contains it?', 'By 2050, the region may run entirely on solar power.', 'The region is sunny.', 'Solar panels were installed in 2010.', 'Locals like the panels.'],
  ['Find: "a comparison between two places". Which sentence contains it?', 'Unlike Paris, Berlin has more green space per person.', 'Berlin is a capital city.', 'Paris is famous for art.', 'Many people visit Europe.'],
  ['Find: "a reason why a species declined". Which sentence contains it?', 'Hunting and habitat loss reduced the wolf population.', 'Wolves live in packs.', 'Wolves are intelligent.', 'Some wolves are grey.'],
  ['Find: "a description of a method". Which sentence contains it?', 'Samples were frozen, then analysed under a microscope.', 'The study was important.', 'The results were surprising.', 'Funding came from a charity.'],
  ['Find: "a mention of public opinion". Which sentence contains it?', 'A survey found most residents opposed the plan.', 'The plan was drawn up in May.', 'The council met twice.', 'The plan included a park.'],
  ['In "Which paragraph contains…" questions, the answers…', 'are NOT in the order of the text', 'are always in order', 'are in the first paragraph', 'are in the title'],
  ['Can you use a paragraph letter more than once?', 'Only if the instructions say "You may use any letter more than once"', 'Never', 'Always', 'Only for paragraph A'],
  ['Find: "a definition". Which sentence contains it?', 'Photosynthesis is the process by which plants make food from light.', 'Plants need light.', 'Some plants are tall.', 'Light comes from the sun.'],
  ['What is the best strategy for this question type?', 'Do it after other questions, once you know the text well', 'Do it first without reading', 'Guess every answer', 'Read only the last paragraph'],
  ['Find: "a problem that has not been solved". Which sentence contains it?', 'Scientists still cannot explain why the lake glows.', 'The lake is blue.', 'Tourists swim there.', 'The lake was discovered in 1900.']] });

/* ---------------- WRITING ---------------- */
A.push({ n: 50, group: 'W', cat: 'Writing Task 1', icon: '🥧', title: 'Pie Charts & Tables', blurb: 'Proportions and fractions: describe pie charts and tables precisely.', qs: [
  ['52% can be described as…', 'just over half', 'just under half', 'about a third', 'nearly all'],
  ['74% can be described as…', 'nearly three quarters', 'about a quarter', 'over four fifths', 'exactly two thirds'],
  ['9% can be described as…', 'fewer than one in ten', 'about a fifth', 'nearly half', 'a majority'],
  ['Which is correct for a pie chart?', 'Housing accounted for 35% of spending.', 'Housing was accounted 35% of spending.', 'Housing accounts with 35% spending.', 'Housing took account for 35%.'],
  ['Which phrase shows the largest share?', 'made up the largest proportion', 'was the least', 'was a minority', 'was equal'],
  ['Which verb fits "Transport ___ 12% of the total."?', 'comprised', 'consisted', 'included of', 'made'],
  ['Two pie charts show 1990 and 2020. Your overview should…', 'compare the main changes between the years', 'list every percentage', 'describe only 1990', 'give your opinion'],
  ['Which is correct for a table?', 'The figure for Japan was the highest, at 84 years.', 'Japan figure highest 84.', 'Japan was the most highest.', 'The Japan was highest of 84 years.'],
  ['Which phrase groups similar data?', 'Similarly, both Germany and France…', 'In contrast,', 'However,', 'On the other hand,'],
  ['"The majority" means…', 'more than half', 'exactly half', 'less than half', 'all'],
  ['A table has 30 numbers. What should you do?', 'Select and compare the most important figures', 'Mention all 30 numbers', 'Mention none', 'Copy the table'],
  ['Which is correct?', 'a fifth of households', 'a fifth households', 'one fifth households of', 'fifth of the households a']] });
A.push({ n: 51, group: 'W', cat: 'Writing Task 1', icon: '🔄', title: 'Task 1 Introductions', blurb: 'Paraphrase the question in your own words for a strong first sentence.', qs: [
  ['"The graph shows the number of tourists visiting Spain." Best paraphrase?', 'The line graph illustrates how many tourists travelled to Spain.', 'The graph shows the number of tourists visiting Spain.', 'Spain is a nice country for tourists.', 'This is a graph about Spain.'],
  ['"shows" can be paraphrased as…', 'illustrates', 'tells me', 'is', 'draws'],
  ['"the percentage of people" can be paraphrased as…', 'the proportion of the population', 'the people percent', 'how many percent of persons', 'the amount of peoples'],
  ['"from 1990 to 2010" can be paraphrased as…', 'over a twenty-year period starting in 1990', 'in 1990 only', 'in the future', 'since forever'],
  ['"in three countries" can be paraphrased as…', 'in three different nations', 'in three counties', 'in three cities', 'in country three'],
  ['How long should a Task 1 introduction be?', 'One or two sentences', 'A full paragraph of 100 words', 'One word', 'It is not needed'],
  ['Which should NOT be in the introduction?', 'Your opinion about the data', 'What the chart shows', 'The time period', 'The places or groups'],
  ['"The diagram shows how chocolate is produced." Best paraphrase?', 'The diagram illustrates the process of chocolate production.', 'Chocolate is delicious.', 'The diagram shows how chocolate is produced.', 'This is how to make chocolate at home.'],
  ['"The maps show changes to a village." Best paraphrase?', 'The maps depict how a village has developed over time.', 'The village is small.', 'The maps show changes to a village.', 'Villages are better than cities.'],
  ['"the amount of money spent on" can be paraphrased as…', 'expenditure on', 'the money of spending', 'how many money spent', 'spends of money'],
  ['Copying the question word for word in the introduction…', 'does not count towards your word total', 'gets extra marks', 'is required', 'is the best strategy'],
  ['"the number of" can be paraphrased as…', 'how many', 'how much', 'the amount of (for countable nouns)', 'the numbers']] });
A.push({ n: 52, group: 'W', cat: 'Writing Task 2', icon: '🧱', title: 'Topic Sentences', blurb: 'Every body paragraph needs one clear main idea. Pick the strongest topic sentence.', qs: [
  ['Paragraph about the benefits of public transport. Best topic sentence?', 'The main advantage of public transport is that it reduces traffic congestion.', 'Buses are big.', 'I took a bus yesterday.', 'There are many things to say.'],
  ['Paragraph about disadvantages of social media. Best topic sentence?', 'One major drawback of social media is its impact on young people\'s mental health.', 'Social media is popular.', 'Facebook started in 2004.', 'My friend uses Instagram.'],
  ['A topic sentence should be…', 'clear, general and linked to the question', 'a detailed statistic', 'a question to the reader', 'a quotation'],
  ['Where is the topic sentence usually placed?', 'At the start of the paragraph', 'At the end of the essay', 'In the middle of the paragraph', 'In the title'],
  ['Which sentence is support, NOT a topic sentence?', 'For example, Singapore reduced traffic by 15% with road pricing.', 'Governments should invest more in road pricing.', 'There are two main solutions to traffic problems.', 'Another key cause is urban growth.'],
  ['Paragraph about why people move to cities. Best topic sentence?', 'The primary reason people move to cities is better job opportunities.', 'Cities have tall buildings.', 'London is a city.', 'Moving is tiring.'],
  ['How many main ideas should one body paragraph have?', 'One, developed fully', 'As many as possible', 'None', 'Five short ones'],
  ['Which topic sentence is too general?', 'Technology is important.', 'Online learning gives students in remote areas access to good teachers.', 'Video games can improve problem-solving skills.', 'Automation threatens many low-skilled jobs.'],
  ['Which topic sentence matches a "solutions" paragraph?', 'Several measures could be taken to tackle this issue.', 'This problem has many causes.', 'In the past, life was simpler.', 'Some people disagree.'],
  ['After the topic sentence, what usually comes next?', 'An explanation, then an example', 'The conclusion', 'A new topic', 'A question'],
  ['Which shows a clear position in a topic sentence?', 'I firmly believe that university education should be free.', 'University is a place.', 'Some say this and some say that.', 'Education exists.'],
  ['A paragraph has excellent ideas but no topic sentence. Which criterion suffers most?', 'Coherence and Cohesion', 'Lexical Resource', 'Spelling', 'Pronunciation']] });
A.push({ n: 53, group: 'W', cat: 'Writing Task 2', icon: '💡', title: 'Ideas & Examples', blurb: 'Choose relevant, specific support. Relevance is key for Task Response.', qs: [
  ['Topic: "Should governments tax sugary drinks?" Most relevant support?', 'Mexico\'s sugar tax was followed by a fall in sugary drink sales.', 'I like orange juice.', 'Sugar comes from plants.', 'Drinks are sold in shops.'],
  ['Topic: "Is it better to study at home or abroad?" Most relevant support?', 'Studying abroad helps students become independent and fluent in another language.', 'Planes are fast.', 'My cousin lives in Canada.', 'Some countries are hot.'],
  ['Which example is most convincing?', 'A specific, realistic case like a country, policy or study', 'A vague statement like "everyone knows"', 'A joke', 'A list of unrelated facts'],
  ['Can you invent a realistic example in IELTS?', 'Yes, if it is believable and relevant', 'No, never', 'Only with exact sources', 'Only in Task 1'],
  ['Topic: "Should children learn to cook at school?" Irrelevant idea?', 'Restaurants are expensive in big cities.', 'Cooking teaches healthy eating habits.', 'It builds independence.', 'It reduces reliance on fast food.'],
  ['How do you develop an idea?', 'Explain why it is true and give a consequence or example', 'Repeat it in other words three times', 'Add more linking words', 'Write it in capitals'],
  ['Topic: "Is technology making people less social?" Best idea for "Yes"?', 'People increasingly message instead of meeting face to face.', 'Computers are made of metal.', 'Phones have cameras.', 'The internet started in the 1960s.'],
  ['Topic: "Causes of obesity". Which is a cause, not a solution?', 'sedentary jobs and fast food', 'a tax on sugar', 'more PE lessons', 'food labelling laws'],
  ['How many ideas per body paragraph are best for Band 7?', 'One or two, well developed', 'Five or six, briefly listed', 'None', 'Ten'],
  ['Which phrase introduces evidence?', 'Research suggests that…', 'I feel that…', 'Once upon a time…', 'Anyway,'],
  ['Topic: "Should zoos be closed?" Strong idea for keeping zoos?', 'Zoos run breeding programmes that save endangered species.', 'Lions are big.', 'Zoos have gift shops.', 'Children like ice cream.'],
  ['Using a personal example in Task 2 is…', 'acceptable if it is relevant and not the only support', 'always forbidden', 'required', 'the best kind of evidence']] });
A.push({ n: 54, group: 'W', cat: 'Writing Task 2', icon: '🏅', title: 'How Writing Is Marked', blurb: 'Know the four criteria and what moves a script from Band 6 to Band 7+.', qs: [
  ['How many criteria are used to mark each Writing task?', 'Four', 'Two', 'Six', 'One'],
  ['Which is NOT a Task 2 criterion?', 'Handwriting', 'Task Response', 'Coherence and Cohesion', 'Lexical Resource'],
  ['What is Task 1\'s first criterion called?', 'Task Achievement', 'Task Response', 'Fluency', 'Pronunciation'],
  ['Band 7 Lexical Resource includes…', 'less common words and collocations used with some awareness of style', 'only simple words', 'many spelling mistakes', 'memorised idioms everywhere'],
  ['Band 7 Grammar includes…', 'a variety of complex structures and frequent error-free sentences', 'only simple sentences', 'no punctuation', 'very long sentences only'],
  ['Band 7 Task Response includes…', 'a clear position throughout with extended, supported ideas', 'a list of ideas with no support', 'no opinion at all', 'copying the question'],
  ['Writing under the word limit usually…', 'lowers Task Response / Task Achievement', 'raises your band', 'has no effect', 'only affects spelling'],
  ['Memorised template sentences are…', 'noticed by examiners and do not show real ability', 'always rewarded', 'required for Band 8', 'ignored entirely'],
  ['Paragraphing affects which criterion?', 'Coherence and Cohesion', 'Lexical Resource', 'Grammar only', 'Task Achievement only'],
  ['Repeating the same word many times affects…', 'Lexical Resource', 'Task Response', 'Coherence only', 'nothing'],
  ['Overall Writing band: how much does Task 2 count?', 'Twice as much as Task 1', 'The same as Task 1', 'Half of Task 1', 'It is not counted'],
  ['Which habit improves your score fastest?', 'Planning before writing and checking for common errors after', 'Writing as fast as possible', 'Using as many idioms as possible', 'Writing 500 words']] });

/* ---------------- SPEAKING ---------------- */
A.push({ n: 60, group: 'S', cat: 'Speaking skills', icon: '🌊', title: 'Fluency Phrases', blurb: 'Keep talking naturally when you need time, correct yourself, or lose a word.', qs: [
  ['You need a moment to think. Best phrase?', 'Hmm, that\'s a good question. Let me see…', 'Stop.', 'I can\'t answer.', 'Next.'],
  ['You make a small mistake. Best response?', 'Sorry, I mean…', 'Start the whole answer again', 'Say nothing', 'Apologise for a minute'],
  ['You forget the word "ladder". Best strategy?', 'It\'s the thing you climb to reach high places.', 'Say "I forget" and stop', 'Say it in Arabic', 'Change the topic'],
  ['Which filler sounds natural?', 'Well, …', 'Ummmmmmm…', 'Eeeeeh…', 'Okay okay okay…'],
  ['Which phrase shows you are giving an example?', 'For instance, …', 'In conclusion, …', 'By the way, the weather…', 'Whatever.'],
  ['Which phrase rephrases what you said?', 'What I mean is…', 'I don\'t know.', 'Never mind.', 'Forget it.'],
  ['Fluency is mostly about…', 'speaking at length without long pauses or loss of coherence', 'speaking as fast as possible', 'using difficult words', 'having a native accent'],
  ['Which phrase adds another point?', 'On top of that, …', 'However, …', 'In contrast, …', 'Instead, …'],
  ['The examiner asks something you know nothing about. Best start?', 'I\'m not really familiar with that, but I imagine…', 'No idea.', 'Can we skip it?', '(silence)'],
  ['Which phrase shows contrast in speech?', 'Having said that, …', 'Also, …', 'And then, …', 'So, …'],
  ['Long silences mainly lower which score?', 'Fluency and Coherence', 'Lexical Resource', 'Grammar', 'Pronunciation'],
  ['Which phrase ends an answer naturally?', '…so that\'s why I enjoy it so much.', '…finished.', '…that is the end of my answer number one.', '…okay, done.']] });
A.push({ n: 61, group: 'S', cat: 'Speaking skills', icon: '🏠', title: 'Part 1: Everyday Topics', blurb: 'Home, work, hobbies and daily life: choose the Band 7 answer.', qs: [
  ['Examiner: "Do you live in a house or a flat?"', 'A flat, actually. It\'s on the fifth floor, so the view of the city is amazing.', 'Flat.', 'I live a flat.', 'House is better than flat.'],
  ['Examiner: "What\'s your favourite food?"', 'I\'d have to say grilled fish. It reminds me of family trips to the coast.', 'Food is good.', 'Fish fish.', 'I eat food every day.'],
  ['Examiner: "Do you like the weather where you live?"', 'Not really in summer, as it\'s extremely humid, but winters are lovely.', 'Weather is weather.', 'Yes I like.', 'It is hot cold.'],
  ['Examiner: "How do you usually travel to work or school?"', 'I usually drive, although I take the metro when traffic is bad.', 'Car.', 'I am travel by car always.', 'Travelling is moving.'],
  ['Examiner: "Do you prefer watching films at home or in the cinema?"', 'At home, mainly because it\'s more relaxed and much cheaper.', 'Cinema home.', 'Films are moving pictures.', 'Yes.'],
  ['Examiner: "Have you ever learned to play an instrument?"', 'I tried the guitar as a teenager, but I gave up after a few months.', 'Guitar.', 'I am learned guitar.', 'Instruments are for music.'],
  ['Examiner: "Do you use your phone a lot?"', 'Probably too much! I use it for work emails and keeping in touch with friends.', 'Phone yes.', 'Phones are technology.', 'I use.'],
  ['Examiner: "What do you like about your neighbourhood?"', 'It\'s really convenient. There\'s a park, a supermarket and a gym within walking distance.', 'Neighbourhood good.', 'I like everything and nothing.', 'It is my neighbourhood.'],
  ['Examiner: "Do you enjoy shopping?"', 'Not for clothes, to be honest, but I love browsing in bookshops.', 'Shopping.', 'I am enjoy shop.', 'Shopping is buying.'],
  ['Examiner: "Is there anything you would like to change about your home?"', 'I\'d love a bigger kitchen, because I enjoy cooking for friends.', 'Change.', 'No change any.', 'Home is home.'],
  ['Which tense fits "How long have you lived there?"', 'I\'ve lived there for about ten years.', 'I live there since ten years.', 'I am living there ten years ago.', 'I lived there for ten years now.'],
  ['Examiner: "Do you like getting up early?"', 'Not at all! I\'m much more productive in the evenings.', 'Early.', 'I like up early get.', 'Mornings are times.']] });
A.push({ n: 62, group: 'S', cat: 'Speaking skills', icon: '↔️', title: 'Part 3: Compare, Cause & Effect', blurb: 'Language for the deeper discussion in Part 3.', qs: [
  ['Which phrase compares two things?', 'Whereas older people tend to…, younger people…', 'Firstly, …', 'In my opinion, …', 'I remember…'],
  ['Which phrase explains a cause?', 'One reason for this could be…', 'In contrast, …', 'For example, …', 'Similarly, …'],
  ['Which phrase explains an effect?', 'This has led to…', 'Because of…', 'Despite…', 'Although…'],
  ['Examiner: "How has shopping changed in recent years?" Best start?', 'It\'s changed dramatically. Online shopping has largely replaced visits to stores.', 'Shopping is changed.', 'I buy things.', 'Shops exist.'],
  ['Which phrase talks about the past generally?', 'Back in my parents\' day, …', 'Tomorrow, …', 'Nowadays, …', 'In the future, …'],
  ['Which phrase shows a similarity?', 'In much the same way, …', 'On the contrary, …', 'Unlike…', 'However, …'],
  ['Examiner: "Why do some people not trust the news?" Best answer?', 'Partly because of fake stories online, which make it hard to know what\'s reliable.', 'News is news.', 'Some people trust.', 'I don\'t watch.'],
  ['Which is a good way to talk about society, not yourself?', 'Many people in my country…', 'I personally only…', 'My cat…', 'Yesterday I…'],
  ['Which is a hedge for uncertain ideas?', 'It could be that…', 'It is 100% certain that…', 'Everybody knows…', 'Definitely always…'],
  ['Examiner: "Should cities ban cars from the centre?" Balanced start?', 'There are arguments on both sides. It would cut pollution, but it might hurt local shops.', 'Yes.', 'Cars are cars.', 'I have a car.'],
  ['Which phrase makes a prediction?', 'I expect that in twenty years\' time, …', 'When I was a child, …', 'Last week, …', 'Currently, …'],
  ['Which phrase concludes a Part 3 answer?', 'So overall, I\'d say the benefits outweigh the drawbacks.', 'That\'s all I know.', 'Next.', 'Finish.']] });
A.push({ n: 63, group: 'S', cat: 'Speaking skills', icon: '👄', title: 'Sounds & Endings', blurb: 'Silent letters, -ed endings and tricky sounds that affect clarity.', qs: [
  ['How is the "-ed" pronounced in "worked"?', '/t/ (workt)', '/d/', '/ɪd/ (work-id)', 'Silent'],
  ['How is the "-ed" pronounced in "played"?', '/d/ (playd)', '/t/', '/ɪd/', 'Silent'],
  ['How is the "-ed" pronounced in "wanted"?', '/ɪd/ (want-id)', '/t/', '/d/', 'Silent'],
  ['Which letter is silent in "island"?', 's', 'i', 'l', 'd'],
  ['Which letter is silent in "receipt"?', 'p', 'r', 'c', 't'],
  ['Which word has a different vowel sound?', 'bread', 'meat', 'seat', 'heat'],
  ['How many syllables in "vegetable" (natural speech)?', 'Three: VEJ-ta-ble', 'Four', 'Two', 'Five'],
  ['Which pair sounds the SAME?', 'weather / whether', 'ship / sheep', 'live / leave', 'full / fool'],
  ['How is "Wednesday" usually pronounced?', 'WENZ-day', 'WED-nes-day', 'wed-NES-day', 'WEDS-nes-dee'],
  ['Which letter is silent in "debt"?', 'b', 'd', 'e', 't'],
  ['How is the "-s" pronounced in "watches"?', '/ɪz/ (watch-iz)', '/s/', '/z/', 'Silent'],
  ['Which word has the /θ/ sound (as in "think")?', 'three', 'tree', 'free', 'sea']] });
A.push({ n: 64, group: 'S', cat: 'Speaking skills', icon: '📋', title: 'Know the Speaking Test', blurb: 'Format, timing and marking of the IELTS Speaking test.', qs: [
  ['How long is the Speaking test?', '11–14 minutes', '30 minutes', '5 minutes', '1 hour'],
  ['How many parts are there?', 'Three', 'Two', 'Four', 'Five'],
  ['Part 1 lasts about…', '4–5 minutes', '1 minute', '15 minutes', '30 seconds'],
  ['Part 3 lasts about…', '4–5 minutes', '1 minute', '20 minutes', '10 seconds'],
  ['Which is a Speaking criterion?', 'Fluency and Coherence', 'Task Achievement', 'Handwriting', 'Reading speed'],
  ['How many criteria are used?', 'Four', 'Three', 'Five', 'Two'],
  ['Is the Speaking test recorded?', 'Yes', 'No', 'Only Part 2', 'Only if you ask'],
  ['Can you ask the examiner to repeat a question?', 'Yes, that is fine', 'No, never', 'Only once in the test', 'Only in Part 2'],
  ['Does your accent lower your band?', 'No, clarity matters, not a specific accent', 'Yes, you need a British accent', 'Yes, you need an American accent', 'Only in Part 3'],
  ['Is the Speaking test face to face with a human examiner?', 'Yes (in person or by video call)', 'No, it is with a computer', 'Only Part 1', 'Only for General Training'],
  ['In Part 2, can you make notes?', 'Yes, with paper and pencil given', 'No', 'Only in Arabic', 'Only on your phone'],
  ['What is the best preparation?', 'Speaking regularly on common topics and recording yourself', 'Memorising full answers', 'Learning 100 idioms', 'Reading grammar books only']] });

/* ---------------- VOCABULARY & GRAMMAR ---------------- */
A.push({ n: 70, group: 'V', cat: 'Vocabulary', icon: '💼', title: 'Topic: Work & Economy', blurb: 'Vocabulary for employment, business and money.', qs: [
  ['a breadwinner', 'the person who earns money for a family', 'a baker', 'a lottery winner', 'a new employee'],
  ['job security', 'confidence that you will keep your job', 'a security guard\'s job', 'a password', 'a promotion'],
  ['to be laid off', 'to lose your job because there is no work', 'to get a pay rise', 'to take a holiday', 'to start a business'],
  ['the gig economy', 'work based on short-term, freelance jobs', 'the music industry', 'a stock market', 'government jobs'],
  ['inflation', 'a general rise in prices', 'a fall in prices', 'a type of tax', 'a bank loan'],
  ['a recession', 'a period when the economy shrinks', 'a period of fast growth', 'a holiday', 'a new law'],
  ['an entrepreneur', 'someone who starts their own business', 'a factory worker', 'a bank', 'a customer'],
  ['a perk', 'an extra benefit of a job', 'a punishment', 'a salary cut', 'an office'],
  ['to be overworked', 'to have too much work', 'to have no job', 'to retire', 'to be promoted'],
  ['a living wage', 'pay high enough for a decent standard of living', 'pay for living in a house', 'a pension', 'free money'],
  ['consumer spending', 'money people spend on goods and services', 'government taxes', 'company profits', 'savings in banks'],
  ['to outsource', 'to pay another company, often abroad, to do work', 'to work outside', 'to fire staff', 'to buy shares']] });
A.push({ n: 71, group: 'V', cat: 'Vocabulary', icon: '✈️', title: 'Topic: Travel, Culture & Globalisation', blurb: 'Vocabulary for tourism, culture and a connected world.', qs: [
  ['mass tourism', 'very large numbers of tourists visiting the same places', 'religious travel', 'travelling alone', 'business trips'],
  ['cultural heritage', 'traditions, buildings and customs passed down', 'a new building', 'a museum ticket', 'modern art only'],
  ['globalisation', 'the world becoming more connected economically and culturally', 'travelling around the globe', 'a map', 'learning geography'],
  ['to broaden your horizons', 'to gain new experiences and understanding', 'to look at the sky', 'to move house', 'to travel by plane'],
  ['an ecotourist', 'a traveller who tries to protect the environment', 'a lazy tourist', 'a tour guide', 'a hotel owner'],
  ['culture shock', 'confusion felt in a very different culture', 'an electric shock', 'a festival', 'a type of food'],
  ['to preserve traditions', 'to keep customs alive', 'to forget customs', 'to change traditions', 'to sell traditions'],
  ['a melting pot', 'a place where many cultures mix', 'a cooking pot', 'a hot country', 'a volcano'],
  ['homogenisation of culture', 'cultures becoming more similar', 'cultures becoming more different', 'cultural festivals', 'food safety'],
  ['off the beaten track', 'away from popular tourist areas', 'on the main road', 'lost', 'in the city centre'],
  ['multinational corporations', 'companies operating in many countries', 'small local shops', 'charities', 'governments'],
  ['to integrate into a community', 'to become part of it', 'to leave it', 'to criticise it', 'to visit it briefly']] });
A.push({ n: 72, group: 'V', cat: 'Grammar', icon: '🔀', title: 'Word Forms', blurb: 'Noun, verb, adjective or adverb? Choose the correct form.', qs: [
  ['There has been a significant ___ in crime.', 'reduction', 'reduce', 'reduced', 'reducing'],
  ['The results were ___ different.', 'significantly', 'significant', 'significance', 'signify'],
  ['Many people cannot ___ the cost of housing.', 'afford', 'affordable', 'affordability', 'affordably'],
  ['Pollution is ___ to health.', 'harmful', 'harm', 'harmfully', 'harmed'],
  ['The ___ of the internet changed everything.', 'invention', 'invent', 'inventive', 'invented'],
  ['Prices increased ___ in 2021.', 'dramatically', 'dramatic', 'drama', 'dramatise'],
  ['It is ___ that children learn to swim.', 'essential', 'essence', 'essentially', 'essentials'],
  ['The government must ___ public transport.', 'improve', 'improvement', 'improved', 'improving'],
  ['There is a strong ___ between diet and health.', 'relationship', 'relate', 'relative', 'relatively'],
  ['Some jobs are becoming ___.', 'automated', 'automation', 'automate', 'automatically'],
  ['We need to consider the ___ of this policy.', 'effectiveness', 'effective', 'effectively', 'effect on'],
  ['The city has become more ___ in recent years.', 'crowded', 'crowd', 'crowdedly', 'crowding']] });
A.push({ n: 73, group: 'V', cat: 'Vocabulary', icon: '⚠️', title: 'Confusing Words', blurb: 'Pairs that even strong students mix up.', qs: [
  ['Pollution can ___ your health.', 'affect', 'effect', 'infect', 'afect'],
  ['The new law had a positive ___.', 'effect', 'affect', 'affection', 'efect'],
  ['There are ___ cars in the city centre now.', 'fewer', 'less', 'little', 'lesser'],
  ['I ___ English for five years.', 'have studied', 'studied since', 'am studying since', 'study'],
  ['The ___ of living in cities is rising.', 'cost', 'price', 'value', 'fee'],
  ['Can you ___ me your notes?', 'lend', 'borrow', 'loan from', 'lent'],
  ['The teacher gave us good ___.', 'advice', 'advise', 'advices', 'adviced'],
  ['This decision will ___ many families.', 'affect', 'effect', 'afford', 'infect'],
  ['She ___ me to apply for the job.', 'advised', 'adviced', 'advice', 'advisory'],
  ['___ is a big problem in many countries.', 'Unemployment', 'Unemployed', 'The unemploy', 'Unemployments'],
  ['The ___ of people use smartphones.', 'majority', 'most', 'much', 'mostly'],
  ['Prices have ___ sharply.', 'risen', 'raised', 'rose', 'arisen']] });
A.push({ n: 74, group: 'V', cat: 'Grammar', icon: '⏳', title: 'Tenses & the Passive', blurb: 'Accurate tenses and passives for Task 1 processes and Task 2 arguments.', qs: [
  ['The bridge ___ in 1932.', 'was built', 'built', 'has built', 'is building'],
  ['Since 2010, the number of cars ___ steadily.', 'has risen', 'rose', 'is rising', 'had risen since'],
  ['The grapes ___ and then crushed.', 'are picked', 'pick', 'are picking', 'picked them'],
  ['By the time the report was published, prices ___ already.', 'had fallen', 'have fallen', 'fall', 'were falling'],
  ['A new hospital ___ next year.', 'will be built', 'will build', 'is built', 'has been built'],
  ['English ___ in many countries.', 'is spoken', 'speaks', 'is speaking', 'spoken'],
  ['The data ___ from 500 students in 2019.', 'were collected', 'collected', 'are collecting', 'have collect'],
  ['Many people ___ online nowadays.', 'work', 'are worked', 'worked', 'had worked'],
  ['The museum ___ since last year because of repairs.', 'has been closed', 'was closed since', 'is closed since', 'closed'],
  ['It ___ that the population will double.', 'is predicted', 'predicts', 'is predicting', 'predicted it'],
  ['Which sentence is correct?', 'Unemployment has decreased over the last decade.', 'Unemployment decreased over the last decade until now.', 'Unemployment is decreased over the last decade.', 'Unemployment has decrease over the last decade.'],
  ['The mixture ___ for two hours before it is bottled.', 'is left', 'leaves', 'is leaving', 'left']] });
})();
