import { flow, table } from "./make";

const EASY = flow(1, [
  ["Harms of Plastic Bags", [
    "Plastic bags look harmless, but they hurt us in many ways. They do not rot, so they make the soil less fertile. They block the drains of our towns, and a short rain is then enough to flood the streets. Animals such as cows and sea turtles eat them by mistake and die. When people burn them, poisonous smoke spreads in the air and causes lung diseases. Tiny pieces of plastic finally enter our own food through fish and water.",
  ], "the harmful effects of plastic bags", "Making the soil less fertile", [
    ["Blocking the drains", ["block|clog|chok", "drain"]],
    ["Killing animals", ["kill|death|dying", "animal|cow|turtle"]],
    ["Polluting the air with poisonous smoke", ["smoke|air|pollut"], "Causing lung diseases-ও হতে পারে, তবে একটি ঘরে একটি কথা।"],
    ["Causing lung diseases", ["disease|lung|ill"]],
    ["Entering our food", ["food|fish", "enter|mix|com|getting into|contaminat"]],
  ]],
  ["How a Newspaper Is Made", [
    "A newspaper reaches our door after passing through many hands. First, reporters collect news from different places. They write their reports and send them to the office. There the editors check the facts and correct the language. Designers then arrange the reports and pictures on the pages. At midnight the pages are printed by huge machines. Before sunrise vans carry the bundles to every district, and hawkers bring them to our homes.",
  ], "the steps of making a newspaper", "Collecting news by reporters", [
    ["Writing and sending reports", ["writ|send", "report|news|office"]],
    ["Checking and correcting by editors", ["check|correct|edit"]],
    ["Arranging reports and pictures on the pages", ["arrang|design", "page|picture|report"]],
    ["Printing the pages at midnight", ["print"]],
    ["Delivering the papers to homes", ["deliver|carry|distribut|transport|bring|send", "home|door|district|reader|hawker"]],
  ]],
  ["Good Habits for the Eyes", [
    "Our eyes work from morning till night, and most of us never think of them. Yet a few simple habits can keep them healthy. We should read in enough light. We should rest our eyes for a short time after every twenty minutes of screen use. Green vegetables and small fish should be on our plate regularly, for they give us vitamin A. We should wash our eyes with clean water and never rub them with dirty hands. In strong sun we can wear dark glasses. Finally, an eye specialist should be seen once a year.",
  ], "the ways of taking care of our eyes", "Reading in enough light", [
    ["Resting the eyes after screen use", ["rest", "eye|screen"]],
    ["Eating green vegetables and small fish", ["vegetable|fish|vitamin", "eat|tak|hav"]],
    ["Washing the eyes with clean water", ["wash|clean", "water|eye"]],
    ["Wearing dark glasses in strong sun", ["glasses|sunglass", "wear|us|put"]],
    ["Seeing a specialist once a year", ["specialist|doctor", "year|see|visit|consult"]],
  ]],
  ["The Life of Shefali Begum", [
    "Shefali Begum was born in a landless family in Rangpur. She was married off at fifteen, and two years later her husband left her with a baby. She did not sit and weep. She joined a sewing course run by the youth office. With a loan of five thousand taka she bought an old machine and began to make school uniforms. The orders grew, and she trained ten women of her village. In 2022 she received a district award as a successful entrepreneur.",
  ], "the struggle and success of Shefali Begum", "Birth in a landless family", [
    ["Early marriage at fifteen", ["marri"]],
    ["Desertion by her husband", ["husband", "left|leav|desert|abandon|separat"]],
    ["Training in sewing", ["sew|tailor", "train|course|learn|join"]],
    ["Starting a business with a loan", ["loan|machine|business|uniform", "start|buy|begin|begun|purchas|mak|set"]],
    ["Receiving a district award", ["award|prize"]],
  ]],
  ["Causes of Traffic Jam", [
    "A journey of five kilometres in Dhaka can take two hours. Why? The roads are too few and too narrow for the city's people. The number of private cars is growing every day. Shops and hawkers occupy the footpaths, so people walk on the road. Drivers often park where they like and break traffic rules. Road digging goes on for months without a plan. And since almost all important offices are in one city, everyone has to come there.",
  ], "the causes of traffic jam in Dhaka", "Too few and narrow roads", [
    ["Growing number of private cars", ["car|vehicle", "grow|increas|number|many|more"]],
    ["Occupation of footpaths by shops and hawkers", ["footpath|pavement|hawker", "occup|shop|hawker|grab"]],
    ["Breaking of traffic rules by drivers", ["break|violat|illegal|disobey|park", "rule|law|park|driver"]],
    ["Unplanned digging of roads", ["dig", "road|plan"]],
    ["Concentration of offices in one city", ["office|central", "one|dhaka|concentrat|central|all"]],
  ]],
]);

const TABLES = table(6, [
  ["Three Scientists of Bengal", [
    "Jagadish Chandra Bose was born in Mymensingh in 1858. He worked on radio waves and later showed that plants respond to heat, light and touch. Satyendra Nath Bose, born in Kolkata in 1894, was teaching physics at Dhaka University when he wrote the paper that made him known to Einstein; a class of particles, the boson, carries his name. Qudrat-i-Khuda was born in Birbhum in 1900. A chemist, he studied jute and herbs, and in the nineteen-seventies he led the first education commission of Bangladesh.",
  ], ["Name", "Place of birth", "Year of birth", "Field of work", "Known for"], [
    ["Jagadish Chandra Bose", "{1}", "1858", "{2}", "{3}"],
    ["Satyendra Nath Bose", "{4}", "{5}", "{6}", "A class of particles named after him"],
    ["Qudrat-i-Khuda", "{7}", "{8}", "{9}", "{10}"],
  ], [
    ["Mymensingh", ["mymensingh"]], ["Radio waves and plants", ["plant|radio"]], ["Showing that plants respond to heat, light and touch", ["respond|feel|react|response"]],
    ["Kolkata", ["kolkata|calcutta"]], ["1894", ["1894"]], ["Physics", ["physics"]],
    ["Birbhum", ["birbhum"]], ["1900", ["1900"]], ["Chemistry", ["chemist|jute|herb"]], ["Leading the first education commission of Bangladesh", ["education|commission"]],
  ]],
  ["Four Seasons of a Farmer", [
    "Rahim Uddin's year is divided by his crops. In the month of Baishakh he harvests Boro rice; the weather is hot, and his fear is hail. In Srabon he transplants Aman seedlings in the rain, and floods keep him awake at night. In Agrahayan he cuts the Aman; the days are mild, and the trouble now is the low price at the market. In Poush he grows mustard and potatoes under a cold sky, and prays that the thick fog will not spoil them.",
  ], ["Month", "Work", "Crop", "Weather", "Worry"], [
    ["Baishakh", "Harvesting", "{1}", "{2}", "{3}"],
    ["Srabon", "{4}", "Aman", "{5}", "Flood"],
    ["Agrahayan", "{6}", "Aman", "{7}", "{8}"],
    ["Poush", "Growing", "{9}", "Cold", "{10}"],
  ], [
    ["Boro rice", ["boro"]], ["Hot", ["hot"]], ["Hail", ["hail"]], ["Transplanting seedlings", ["transplant|plant"]], ["Rainy", ["rain"]],
    ["Harvesting", ["harvest|cut|reap"]], ["Mild", ["mild"]], ["Low price", ["price"]], ["Mustard and potatoes", ["mustard", "potato"]], ["Thick fog", ["fog"]],
  ]],
]);

const MIDDLE = flow(8, [
  ["How Fear of English Goes Away", [
    "Many students fear English, but the fear can be beaten step by step. The first step is to accept that mistakes are natural. Then one should read something easy and interesting every day, even if it is a page. New words are to be noted in a small book with a sentence for each. Listening to slow English news trains the ear. After a few weeks one can begin to speak with a friend for five minutes a day. Writing a diary comes last, and by then the fear has usually gone.",
  ], "the steps to overcome the fear of English", "Accepting mistakes as natural", [
    ["Reading something easy every day", ["read"]],
    ["Noting new words with sentences", ["word", "not|writ|record|collect"]],
    ["Listening to slow English news", ["listen"]],
    ["Speaking with a friend daily", ["speak|talk|convers"]],
    ["Writing a diary", ["diary|writ"]],
  ]],
  ["Benefits of Reading Aloud", [
    "When a parent reads a story aloud to a small child, much more happens than the telling of a story. The child meets words that are never used at the dinner table. She learns to sit still and attend. Her mind makes pictures that no screen has given her. She begins to guess what people in the story feel, and so to understand people in life. The time spent together makes the bond with her parent stronger. Above all, she comes to think of books as a pleasure, and that lasts for life.",
  ], "the benefits of reading aloud to a child", "Meeting new words", [
    ["Learning to sit still and attend", ["attent|attend|still|concentrat"]],
    ["Developing imagination", ["imagin|picture"]],
    ["Understanding the feelings of others", ["feel|people|other", "understand|guess|sympath|know|learn"]],
    ["Strengthening the bond with parents", ["bond|relation|tie", "parent|strong|strengthen|family|mother|father"]],
    ["Finding pleasure in books", ["pleasure|love|enjoy|joy", "book|read"]],
  ]],
  ["The Making of a Nakshi Kantha", [
    "A nakshi kantha begins with old saris that have become soft with washing. Three or four of them are laid one upon another on the floor. The layers are then joined with long loose stitches so that they do not move. Next, the woman draws a pattern in pencil, though the best workers need none. Coloured threads, often pulled from the borders of old saris, are used to fill the pattern. Running stitches cover the empty ground and give the cloth its ripples. When the edges have been folded and sewn, the quilt is washed once and is ready.",
  ], "the process of making a nakshi kantha", "Collecting soft old saris", [
    ["Laying the saris one upon another", ["lay|layer|plac|put", "sari|one|another|floor|layer"]],
    ["Joining the layers with loose stitches", ["join|loose|stitch", "layer|stitch|sari|together"]],
    ["Drawing a pattern", ["draw|sketch", "pattern|design|pencil"]],
    ["Filling the pattern with coloured threads", ["fill|embroider|stitch|sew", "thread|pattern|colour|color"]],
    ["Sewing the edges and washing the quilt", ["edge|wash|border|fold"], "ছয় ঘরে সাত-আটটি ধাপ ধরাতে হলে শেষের ছোট ধাপ দুটি এক ঘরে।"],
  ]],
]);

const TABLES_2 = table(11, [
  ["Four Rivers of the World", [
    "The Nile, about 6,650 kilometres long, flows through north-eastern Africa and empties into the Mediterranean Sea; without it Egypt would be a desert. The Amazon in South America is a little shorter, about 6,400 kilometres, but carries more water than any other river, and ends in the Atlantic. The Yangtze, 6,300 kilometres long, is the longest river of Asia. It reaches the East China Sea at Shanghai. The Danube is only 2,850 kilometres long, yet it passes through ten countries of Europe, more than any other river, before it meets the Black Sea.",
  ], ["River", "Continent", "Length (km)", "Falls into", "Special feature"], [
    ["Nile", "{1}", "{2}", "{3}", "Keeps Egypt alive"],
    ["Amazon", "{4}", "6,400", "{5}", "{6}"],
    ["Yangtze", "Asia", "{7}", "{8}", "Longest in Asia"],
    ["Danube", "Europe", "2,850", "{9}", "{10}"],
  ], [
    ["Africa", ["africa"]], ["6,650", ["6650"]], ["Mediterranean Sea", ["mediterranean"]], ["South America", ["south america"]], ["Atlantic Ocean", ["atlantic"]],
    ["Carries the most water", ["water"]], ["6,300", ["6300"]], ["East China Sea", ["east china|china sea"]], ["Black Sea", ["black sea"]], ["Passes through ten countries", ["ten|10"]],
  ]],
  ["A Day at the Science Fair", [
    "Four projects won prizes at the science fair of Rajbari. Tuli of class nine showed a dustbin that opens by itself when a hand comes near; she spent six hundred taka on it and came first. The second prize went to Joy of class ten for his water alarm, which rings when the roof tank is full. It cost him only two hundred and fifty. Mitu and Rana of class eight together made a model of an earthquake-proof house out of bamboo sticks for four hundred taka and stood third. A special prize was given to Sabiha of class seven, whose stove cooks rice with sunlight. She used an old umbrella and foil, and spent ninety taka.",
  ], ["Maker", "Class", "Project", "Cost (taka)", "Prize"], [
    ["Tuli", "{1}", "{2}", "600", "{3}"],
    ["Joy", "Ten", "{4}", "{5}", "Second"],
    ["Mitu and Rana", "{6}", "Earthquake-proof house", "{7}", "Third"],
    ["Sabiha", "{8}", "{9}", "{10}", "Special"],
  ], [
    ["Nine", ["nine|9|ix"]], ["A dustbin that opens by itself", ["dustbin|bin"]], ["First", ["first|1st"]], ["Water alarm", ["alarm"]], ["250", ["250|two hundred and fifty"]],
    ["Eight", ["eight|8|viii"]], ["400", ["400|four hundred"]], ["Seven", ["seven|7|vii"]], ["Solar stove", ["stove|cook"]], ["90", ["90|ninety"]],
  ]],
]);

const HARD = flow(13, [
  ["Why Young People Leave the Village", [
    "Every train to the capital carries a few young people who will not go back. The land has been divided among so many brothers that it can feed none of them. Between two harvests there is no work at all. The village college offers few subjects, and its laboratory has a lock but no apparatus. A sick mother has to be taken forty kilometres to see a doctor. River erosion takes away what little was left. And there is a cause that is seldom put into figures: in the village everybody knows your father's place, and in the city nobody asks.",
  ], "the causes of young people's leaving the village", "Division of land into small pieces", [
    ["Lack of work between harvests", ["work|job|employ", "lack|no|want|absence|scarc|unemploy|harvest"]],
    ["Poor facilities for education", ["education|college|stud|laborator|subject"]],
    ["Lack of medical care", ["medical|doctor|treatment|health|hospital"]],
    ["Loss of land by river erosion", ["erosion|river"]],
    ["Desire for freedom from social position", ["social|position|status|identity|freedom|father|class|equal|respect"], "শেষ কারণটি সরাসরি নাম ধরে বলা নেই: গ্রামে বাবার পরিচয়েই পরিচয়, শহরে নয়।"],
  ]],
  ["From Rumour to Riot", [
    "A rumour travels like a fire in dry grass. Somebody posts an old picture with a new story. A few people share it in anger without asking where it came from. Each of them adds a word, and by noon the story is twice as large. Those who doubt it keep silent, afraid of being called enemies. By evening a crowd has gathered in front of a house whose owner has never heard of the matter. The truth comes the next morning, when the house is ashes.",
  ], "how a false post leads to destruction", "Posting an old picture with a new story", [
    ["Sharing it in anger without checking", ["shar|spread", "check|ask|anger|angr|verif|without|source"]],
    ["Adding more to the story", ["add|exaggerat|large|grow|chang"]],
    ["Silence of those who doubt", ["silen|quiet|afraid|fear", "doubt|people|those|who|not"]],
    ["Gathering of a crowd before a house", ["crowd|gather|mob"]],
    ["Burning of an innocent man's house", ["burn|fire|ash|destr|attack", "house|home|property|innocent"]],
  ]],
  ["How a Habit Is Built", [
    "We like to say that a person has a strong will. Those who study habits say that he has a good plan. They advise us to choose one habit, not five. It should be made so small that it is almost foolish to refuse it: one push-up, one line, one page. Next it has to be tied to something we already do, such as brushing our teeth. The things it needs must be kept where the eye will fall on them. Each day is to be marked on a calendar, for a row of marks is hard to break. And if one day is lost, the rule is simple: never lose two.",
  ], "the steps of building a habit", "Choosing only one habit", [
    ["Making it very small", ["small|tiny|easy|little"]],
    ["Tying it to an old habit", ["tie|tying|join|link|attach|connect|add", "habit|already|daily|brush|something|old|do"]],
    ["Keeping the necessary things in sight", ["keep|plac|put", "thing|eye|sight|before|visible|material"]],
    ["Marking each day on a calendar", ["mark|calendar|record"]],
    ["Never missing two days together", ["two", "miss|los|break|never|day"]],
  ]],
]);

const TABLES_3 = table(16, [
  ["Four Ways of Travelling to Cox's Bazar", [
    "Nabil compared four ways of going from Dhaka to Cox's Bazar for a class tour. A non-air-conditioned bus takes eleven hours and costs nine hundred taka; it is cheap, but tiring. The air-conditioned one is an hour quicker and costs two thousand. The train needs about nine hours. Its ticket in the ordinary class is about seven hundred taka, and the journey is pleasant, but tickets are hard to get. A plane takes one hour. At five thousand taka it is too costly for students, though nothing is more comfortable. The class voted, and thirty-one of forty chose the train.",
  ], ["Way", "Time", "Cost (taka)", "Good side", "Bad side"], [
    ["Non-AC bus", "{1}", "900", "{2}", "{3}"],
    ["AC bus", "{4}", "{5}", "Quicker than the other bus", "Not cheap"],
    ["Train", "9 hours", "{6}", "{7}", "{8}"],
    ["Plane", "1 hour", "5,000", "{9}", "{10}"],
  ], [
    ["11 hours", ["11|eleven"]], ["Cheap", ["cheap|low"]], ["Tiring", ["tir"]], ["10 hours", ["10|ten"]], ["2,000", ["2000|two thousand"]],
    ["700", ["700|seven hundred"]], ["Pleasant journey", ["pleasant|enjoy"]], ["Tickets are hard to get", ["ticket"]], ["Most comfortable", ["comfort"]], ["Too costly for students", ["cost|expensive"]],
  ]],
]);

const LAST = flow(17, [
  ["The Work of a Good Question", [
    "A good question in a classroom does many things at once. It wakes those who were half asleep. It shows the teacher what has not been understood, which no silence will ever do. It gives the shy student beside the questioner the answer he had not dared to ask for. Sometimes it sends the whole class, teacher included, to the library. It may lead to a doubt about what is printed in the book, and that is how knowledge has always moved forward.",
  ], "the effects of a good question in the classroom", "Waking the inattentive", [
    ["Showing the teacher what is not understood", ["teacher|show|reveal|let", "understood|understand|weak|difficult|not|gap"]],
    ["Helping shy students", ["shy|silent"]],
    ["Sending the class to the library", ["library|research|search"]],
    ["Raising doubt about the printed word", ["doubt|question|book|print"]],
    ["Advancing knowledge", ["knowledge", "advanc|forward|mov|progress|develop|increas"]],
  ]],
  ["How the Sundarbans Lost Its Honey", [
    "The mawals, who collect honey in the Sundarbans, tell a sad story in short sentences. The rivers from the north bring less fresh water than before. So the salt water of the sea comes farther in. The sundari and khalshi trees cannot bear it, and they die or flower little. Without flowers the bees have nothing to gather, and they leave. The mawals spend more days in the forest and bring home less. At last the sons of the mawals go to the brick fields, and an old skill dies with the fathers.",
  ], "the chain of events that is destroying the work of the mawals", "Less fresh water from the north", [
    ["Coming in of salt water from the sea", ["salt|sea", "com|enter|water|intru|increas|ris"]],
    ["Death of sundari and khalshi trees", ["tree|sundari|flower", "die|death|dy|less|little|few|destr"]],
    ["Departure of the bees", ["bee", "leav|depart|go|disappear|migrat|loss|away"]],
    ["Less honey for the mawals", ["honey|mawal|income", "less|little|decreas|low|small|fall"]],
    ["Loss of an old skill", ["skill|profession|occupation|tradition|brick", "los|die|dy|death|chang|leav|end|son|disappear"]],
  ]],
  ["What Makes a Team", [
    "Eleven good players do not make a good team. The coach of a small-town girls' side, which has beaten three district teams this year, was asked for her secret. She counted it on her fingers. Every girl knows what she is there for. They tell each other the truth, on the field and not behind the back. Whoever makes a mistake hears \"next ball\" and not \"your fault\". The captain carries the water like everybody else. They practise what they are bad at, which is never pleasant. \"And the sixth?\" asked the reporter. \"They laugh a lot,\" she said. \"I can't teach that, but I can allow it.\"",
  ], "the qualities of a good team", "Clear role for every player", [
    ["Telling each other the truth", ["truth|honest|frank|open"]],
    ["Forgiving mistakes", ["mistake|fault|blam", "forgiv|not|no|encourag|support|next|accept|without|forget"]],
    ["Equality between captain and players", ["captain|equal|leader|humble"]],
    ["Practising the weak points", ["practi", "weak|bad"]],
    ["Enjoying the game together", ["laugh|enjoy|joy|fun|humour|happy|cheerful"]],
  ]],
  ["The Long Road to a Vaccine", [
    "It usually takes ten years or more for a new vaccine to reach a child's arm. Scientists must first find out which part of the germ our body can learn to fight. A possible vaccine is then tested on cells and on animals in the laboratory. If it is safe, a few dozen healthy volunteers take it. Hundreds of people follow, and the right dose is fixed. In the longest stage thousands are divided into two groups, and only one group gets the real vaccine, so that the results can be compared. After all this the authorities study the papers and give or refuse permission. Even then the watching does not stop.",
  ], "the stages of developing a vaccine", "Studying the germ", [
    ["Testing on cells and animals", ["animal|cell|laborator"]],
    ["Testing on a few dozen volunteers", ["dozen|few|small|healthy", "volunteer|people|test|trial|giv"]],
    ["Fixing the dose with hundreds of people", ["dose|hundred"]],
    ["Comparing two groups of thousands", ["thousand|two group|compar"]],
    ["Getting permission from the authorities", ["permission|approv|authorit|permit|licen"]],
  ]],
]);

export const TRANSFER = [...EASY, ...TABLES, ...MIDDLE, ...TABLES_2, ...HARD, ...TABLES_3, ...LAST];

/** Question 2 of the eight model tests. */
export const TRANSFER_M = [
  ...flow(21, [
    ["Uses of the Jute Plant", [
      "Nothing of the jute plant is thrown away. Its long fibre is spun into sacks, ropes and carpets. The leaves are cooked as a vegetable when the plant is young. Farmers burn the dry sticks as fuel, and mills turn them into boards and paper. A scientist of our country has made from jute a kind of bag that looks like plastic but rots in the soil. While it stands in the field, the plant takes in a large amount of carbon dioxide. And its roots and fallen leaves leave the land richer for the next crop.",
    ], "the uses of the jute plant", "Making sacks, ropes and carpets", [
      ["Eating the leaves as a vegetable", ["leaves|leaf|vegetable|food"]],
      ["Using the sticks as fuel, boards and paper", ["stick|fuel|board|paper"]],
      ["Making bags that rot", ["bag", "rot|plastic|biodegrad|decompos|eco"]],
      ["Taking in carbon dioxide", ["carbon|air"]],
      ["Enriching the soil", ["soil|land", "rich|fertil|enrich"]],
    ]],
    ["The Rise of a Cricketer", [
      "Her brothers would let Jhumi bowl only when nobody else wanted to. She bowled at a banana tree instead, every morning before school, until the trunk fell. When she was thirteen, a sports teacher saw her throw a stone at a mango and hit it three times out of three. He took her to the district trial in his own bus seat, standing all the way himself. She was chosen. Two years later she broke her finger and was told to forget the game. She learnt to hold the ball in a new way. At nineteen she played for the country, and in her first match she took four wickets.",
    ], "the rise of Jhumi as a cricketer", "Neglect from her brothers", [
      ["Practising alone with a banana tree", ["practi|bowl", "banana|tree|alone|morning"]],
      ["Discovery by a sports teacher", ["teacher", "discover|notic|saw|see|talent|found|help"]],
      ["Selection in the district trial", ["select|chos|district|trial"]],
      ["Recovery from a broken finger", ["finger|injur", "broke|recover|overcom|new|injur"]],
      ["Playing for the country", ["country|national|bangladesh"]],
    ]],
  ]),
  ...table(23, [
    ["Four Festivals of the Hills", [
      "Four peoples of our hills welcome the new year in the middle of April, each in its own way. The Chakmas call their festival Biju. They float flowers on the river on the first day and cook pachan, a dish of many vegetables. The Marma festival is Sangrai, and the young throw water on one another to wash away the old year. For the Tripuras it is Boisuk; the garia dance goes from house to house. The Tanchangyas call it Bishu and are fond of the ghila game, which is played with the hard seeds of a forest creeper.",
    ], ["People", "Name of the festival", "What they do", "Time"], [
      ["Chakma", "{1}", "{2}", "{3}"],
      ["Marma", "{4}", "{5}", "Mid-April"],
      ["{6}", "Boisuk", "{7}", "Mid-April"],
      ["{8}", "{9}", "{10}", "Mid-April"],
    ], [
      ["Biju", ["biju"]], ["Float flowers on the river and cook pachan", ["flower|pachan"]], ["Mid-April", ["april"]], ["Sangrai", ["sangrai"]], ["Throw water on one another", ["water"]],
      ["Tripura", ["tripura"]], ["Perform the garia dance", ["garia|dance"]], ["Tanchangya", ["tanchangya"]], ["Bishu", ["bishu"]], ["Play the ghila game", ["ghila|game"]],
    ]],
  ]),
  ...flow(24, [
    ["Ways to Save Water at Home", [
      "A family of five can save hundreds of litres a day without buying anything. A dripping tap should be repaired on the day it is noticed. The tap can be closed while we brush our teeth or rub the soap. A bucket is better than a shower. Water in which rice and vegetables have been washed is good for plants. Clothes may be washed twice a week, a full load at a time. And when it rains, a clean drum under the roof collects for nothing what we pay for on other days.",
    ], "the ways of saving water at home", "Repairing dripping taps", [
      ["Closing the tap while brushing or soaping", ["clos|turn|shut", "tap|brush|water"]],
      ["Using a bucket instead of a shower", ["bucket"]],
      ["Giving used kitchen water to plants", ["plant|reus|rice|vegetable"]],
      ["Washing a full load of clothes at a time", ["cloth|load"]],
      ["Collecting rain water", ["rain"]],
    ]],
    ["Why Forests Burn", [
      "A forest fire has more fathers than one. Lightning starts some fires, but very few. Most of them are our own work. A tourist leaves a camp fire that seems to be out. A smoker throws away the last centimetre of his cigarette. Farmers clear land by burning it, and the wind changes. In hot, dry years, which are becoming more common as the climate changes, leaves on the ground are as ready to burn as paper. And where nobody has collected fallen branches for a long time, a small fire finds enough food to become a great one.",
    ], "the causes of forest fires", "Lightning", [
      ["Camp fires left by tourists", ["camp|tourist"]],
      ["Burning cigarettes thrown away", ["cigarette|smok"]],
      ["Burning of land by farmers", ["farmer|clear|land"]],
      ["Hot and dry weather due to climate change", ["hot|dry|climate"]],
      ["Gathering of fallen branches", ["branch|wood|leaves"]],
    ]],
    ["The Journey of a Parcel", [
      "You press a button, and two days later a boy on a bicycle hands you a pair of shoes. Between the two there is a long line of hands. The order appears on a screen in a store house in Gazipur. A worker finds the right box among forty thousand. It is packed, and a label with a code is fixed on it. At night a truck carries it to the sorting centre, where machines read the code and send the parcel down one of sixty chutes. The next morning it reaches the office of your area. The boy signs for thirty parcels and sets out.",
    ], "the journey of a parcel from order to delivery", "Placing the order online", [
      ["Finding the box in the store house", ["find|pick|collect|receiv", "box|store|order|product|item|shoe"]],
      ["Packing and labelling", ["pack|label"]],
      ["Carrying it to the sorting centre", ["sort|truck"]],
      ["Sending it to the local office", ["local|area|office"]],
      ["Handing it over to the customer", ["hand|deliver", "customer|buyer|home|door|boy|parcel|you|receiver|over"]],
    ]],
  ]),
  ...table(27, [
    ["Four Books from One Shelf", [
      "Labiba keeps a list of the books she reads. In January she finished Padma Nadir Majhi, Manik Bandopadhyay's novel about the fishermen of the Padma, and gave it five stars. February went to The Old Man and the Sea by Ernest Hemingway. It is a short novel about an old fisherman and a great fish; she gave it four, as she felt sorry for the fish. In March she read Anne Frank's The Diary of a Young Girl, written in hiding during the Second World War. She could give it no stars. \"One does not give marks to a life,\" she wrote. In April she laughed through Sukumar Ray's book of nonsense poems, Abol Tabol, and gave it five.",
    ], ["Month", "Book", "Writer", "Kind or subject", "Stars"], [
      ["January", "{1}", "{2}", "Novel about fishermen", "{3}"],
      ["February", "The Old Man and the Sea", "{4}", "{5}", "4"],
      ["March", "The Diary of a Young Girl", "{6}", "{7}", "None"],
      ["April", "{8}", "{9}", "{10}", "5"],
    ], [
      ["Padma Nadir Majhi", ["padma nadir"]], ["Manik Bandopadhyay", ["manik"]], ["5", ["5|five"]], ["Ernest Hemingway", ["hemingway"]], ["Novel about an old fisherman and a great fish", ["fish|novel"]],
      ["Anne Frank", ["anne"]], ["Diary written in hiding during the war", ["diary|war|hiding"]], ["Abol Tabol", ["abol"]], ["Sukumar Ray", ["sukumar"]], ["Nonsense poems", ["nonsense|poem"]],
    ]],
  ]),
  ...flow(28, [
    ["Loneliness in Old Age", [
      "My neighbour is eighty-one and has five children, all of whom telephone on Fridays. He told me how loneliness comes. First you leave your work, and with it the people who asked for your opinion. Then your friends begin to die, and there is no one left who knew you as a boy. The children go where their work is. Your knees decide that the tea stall is too far. The world moves into a phone whose letters are too small. In the end, he said, you stop telling your stories, for everyone is kind and no one has time.",
    ], "how loneliness grows in old age", "Retirement from work", [
      ["Death of old friends", ["friend", "death|die|dy|los"]],
      ["Departure of children for work", ["child|son", "go|leav|depart|away|work|liv|separat"]],
      ["Weakness of the body", ["weak|knee|walk|body|physical|health|ill|mobility"]],
      ["Difficulty with new technology", ["phone|technolog|digital|mobile"]],
      ["Having no one to listen", ["listen|talk|stor|time|hear"]],
    ]],
  ]),
];
