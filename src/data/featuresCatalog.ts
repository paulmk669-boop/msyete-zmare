export interface FeatureItem {
  id: number;
  category: 'ዩቲዩብ እና ድምፅ' | 'የድምፅ ማሰልጠኛ ላብራቶሪ' | 'ንባብ እና ትምህርት' | 'የርቀት አባላት ቅንጅት';
  title: string;
  detail: string;
  actionTarget?: 'youtube' | 'lab' | 'schedule' | 'quiz' | 'stage' | 'pdf' | 'reader';
}

export const FEATURES_CATALOG: FeatureItem[] = [
  { id: 1, category: 'ዩቲዩብ እና ድምፅ', title: 'ቀጥታ የዩቲዩብ ሰርቨር ግንኙነት', detail: 'እያንዳንዱን መዝሙር ከዩቲዩብ ሰርቨር ጋር አገናኝቶ የአእላፋት ዝማሬ ቅጂዎችን ያመጣል።', actionTarget: 'youtube' },
  { id: 2, category: 'ዩቲዩብ እና ድምፅ', title: 'የብዙ ቅጂዎች መምረጫ', detail: 'ለአንድ መዝሙር እስከ 8 የአእላፋት ዝማሬና የሰንበት ት/ቤት ቅጂዎችን አማርጦ ያሰማል።', actionTarget: 'youtube' },
  { id: 3, category: 'ዩቲዩብ እና ድምፅ', title: 'ድምፅ-ብቻ (Audio Focus) ሁነታ', detail: 'የርቀት አባላት ዳታ እንዲቆጥቡ ቪዲዮውን ሸፍኖ በንጹህ የድምፅ ስቱዲዮ ያጫውታል።', actionTarget: 'youtube' },
  { id: 4, category: 'ዩቲዩብ እና ድምፅ', title: 'የራስ ዩቲዩብ ሊንክ ማሰሪያ', detail: 'የዘማሪዎች መሪ የመረጠውን የዩቲዩብ ሊንክ በቋሚነት ለመዝሙሩ ማሰር ይቻላል።', actionTarget: 'youtube' },
  { id: 5, category: 'ዩቲዩብ እና ድምፅ', title: 'የመክፈቻ ተቀንጭቦ ዝማሬ', detail: 'አፑ ሲከፈት «መድኃኔዓለም የለም የሚሳነው» ተቀንጭቦ ከበረራ መላእክት ጋር ይሰማል።', actionTarget: 'youtube' },
  { id: 6, category: 'ዩቲዩብ እና ድምፅ', title: 'የፍጥነት መቆጣጠሪያ (0.5x – 1.25x)', detail: 'ዜማውን በዝግታ እየሰሙ ለማጥናት ፍጥነቱን መቀነስና መጨመር።', actionTarget: 'youtube' },
  { id: 7, category: 'ዩቲዩብ እና ድምፅ', title: 'A-B ክፍል መደጋገሚያ (Loop)', detail: 'የከበደ ስንኝን መነሻ (A) እና መድረሻ (B) ጊዜ ወስኖ ያለማቋረጥ መደጋገም።', actionTarget: 'youtube' },
  { id: 8, category: 'ዩቲዩብ እና ድምፅ', title: 'ፈጣን ወደኋላ/ወደፊት መዝለያ (±5s / ±10s)', detail: 'የተሳሳቱትን ቃላት ለመድገም 5 እና 10 ሰከንድ ወዲያውኑ መመለስ።', actionTarget: 'youtube' },
  { id: 9, category: 'ዩቲዩብ እና ድምፅ', title: 'የስንኝ ሰዓት ምልክት (Timestamps)', detail: 'ለእያንዳንዱ ስንኝ ትክክለኛውን ሰዓት አስሮ በአንድ ንክኪ ወደዚያ ቦታ መዝለል።', actionTarget: 'reader' },
  { id: 10, category: 'ዩቲዩብ እና ድምፅ', title: 'ተከታታይ ዝርዝር ማጫወቻ (Auto-Next)', detail: 'መዝሙር ሲያልቅ ወደ ቀጣዩ መዝሙር በራስ-ሰር መሸጋገር።', actionTarget: 'youtube' },
  { id: 11, category: 'ዩቲዩብ እና ድምፅ', title: 'የምሽት የእንቅልፍ ሰዓት ቆጣሪ (Sleep Timer)', detail: 'በማታው ምሴተ ዝማሬ ከ10 እስከ 60 ደቂቃ በኋላ በራሱ እንዲቆም ማድረግ።', actionTarget: 'youtube' },
  { id: 12, category: 'ዩቲዩብ እና ድምፅ', title: 'የድምፅ መጠንና የቁልፍ ሰሌዳ መቆጣጠሪያ', detail: 'Space ለማጫወት/ለማቆም፣ M ድምፅ ለመዝጋት፣ J/L ለመዝለል።', actionTarget: 'youtube' },

  { id: 13, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'ተፈጥሯዊ የከበሮ ምት (Kebero Metronome)', detail: 'የከበሮውን ድባ እና ጥቅ ድምፅ በዌብ ኦዲዮ ፈጥሮ ምት ማስጠበቂያ።', actionTarget: 'lab' },
  { id: 14, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የምት ፍጥነት (40–160 BPM) እና Tap Tempo', detail: 'በመንካት የመዝሙሩን ፍጥነት መለካትና ማስተካከል።', actionTarget: 'lab' },
  { id: 15, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'ባህላዊ የምት ዓይነቶች (2/4, 4/4, 6/8, 3/4)', detail: 'እስልልታ፣ ዝግ ዜማ እና የሽብሸባ ምቶችን መምረጥ።', actionTarget: 'lab' },
  { id: 16, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የድምፅ መቃኛ (Chromatic Pitch Pipe)', detail: 'መዝሙር ከመጀመር በፊት ትክክለኛውን መነሻ ድምፅ (Pitch) መስማት።', actionTarget: 'lab' },
  { id: 17, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የኢትዮጵያ ቅኝቶች ማሰልጠኛ', detail: 'ትዝታ፣ ባቲ፣ አምባሰል እና አንቺሆዬ ቅኝቶችን በድምፅ እየሰሙ መለማመድ።', actionTarget: 'lab' },
  { id: 18, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የ4 ድምፅ ክፍሎች መመሪያ (SATB)', detail: 'ለቀጭን (Soprano)፣ መካከለኛ (Alto)፣ ጎርናና (Tenor) እና ወፍራም (Bass) መመሪያ።', actionTarget: 'lab' },
  { id: 19, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የጉሮሮ ማሟሟቂያ ሰዓት ቆጣሪ', detail: 'የትንፋሽ፣ የሀሚንግ እና የአናባቢ ልምምድ በሰዓት ቆጣሪ።', actionTarget: 'lab' },
  { id: 20, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የድግግሞሽ ቆጣሪ (፪/፫/፬/፭/፮)', detail: 'በመጽሔቱ ላይ ያሉትን (፪) እና (፫) ድግግሞሾች በመንካት መቁጠር።', actionTarget: 'reader' },
  { id: 21, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የራስ ድምፅ መቅጃና መስሚያ ስቱዲዮ', detail: 'በማይክሮፎን ዝማሬዎን ቀድተው ወዲያውኑ መልሰው በማዳመጥ ማረም።', actionTarget: 'lab' },
  { id: 22, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የጸሎት ድጋፍ ድምፅ (Ambient Drone Pad)', detail: 'ያለ ሙዚቃ መሣሪያ ለብቻ ለሚያጠኑ ቀለል ያለ የመነሻ ድምፅ መሠረት።', actionTarget: 'lab' },
  { id: 23, category: 'የድምፅ ማሰልጠኛ ላብራቶሪ', title: 'የመሪና የተቀባይ (Call & Response) መለያ', detail: 'እንደ «ቤተልሔም»፣ «እሰይ»፣ «አማኑኤል» ያሉ ምላሾችን በሁለት ረድፍ መለየት።', actionTarget: 'reader' },

  { id: 24, category: 'ንባብ እና ትምህርት', title: 'ሙሉ 32ቱ የ2019 ዓ.ም መዝሙራት', detail: 'ከገጽ 4 እስከ 50 ያሉት ሁሉም መዝሙራት ያለ አንዳች ጉድለት ተካተዋል።', actionTarget: 'reader' },
  { id: 25, category: 'ንባብ እና ትምህርት', title: 'ተጨማሪ የመክፈቻ መዝሙር', detail: '«መድኃኔዓለም የለም የሚሳነው» ከሙሉ ግጥሙና ከአእላፋት ዝማሬ ጋር።', actionTarget: 'reader' },
  { id: 26, category: 'ንባብ እና ትምህርት', title: 'ፈጣን የአማርኛና የቁጥር ፍለጋ', detail: 'በመዝሙር ርዕስ፣ በግጥም ቃላት፣ በመዝሙር ቁጥር ወይም በገጽ ቁጥር መፈለግ።', actionTarget: 'reader' },
  { id: 27, category: 'ንባብ እና ትምህርት', title: 'በምድብ ማጣሪያ (ልደት/ምስጋና/እመቤታችን/ግዕዝ)', detail: 'በየርዕሱ መዝሙራትን ለይቶ ለማጥናት የሚያስችል ማጣሪያ።', actionTarget: 'reader' },
  { id: 28, category: 'ንባብ እና ትምህርት', title: 'የግዕዝ-አማርኛ ትርጉም (ትርጉም Box)', detail: 'በገጽ 47-50 የተቀመጡትን የግዕዝ መዝሙራት ትርጉም በማብራሪያ ሳጥን ማሳየት።', actionTarget: 'reader' },
  { id: 29, category: 'ንባብ እና ትምህርት', title: 'የአንድ ስንኝ ትኩረት ሁነታ (Focus Mode)', detail: 'አንድ ስንኝ ላይ ብቻ ትኩረት ለማድረግ ሌሎቹን ፈዘዝ ማድረግ።', actionTarget: 'reader' },
  { id: 30, category: 'ንባብ እና ትምህርት', title: 'በራሱ የሚንሸራተት ቴሌፕሮምፕተር (Auto-Scroll)', detail: 'ሲዘምሩ እጅዎን ሳይነኩ ግጥሙ በተመረጠ ፍጥነት ወደ ላይ እንዲንሸራተት ማድረግ።', actionTarget: 'reader' },
  { id: 31, category: 'ንባብ እና ትምህርት', title: 'የፊደል መጠን፣ የመስመር ክፍተት እና የምሽት ገጽታ', detail: 'ብራና (Parchment) እና የምሽት መቅደስ (Dark Sanctuary) ገጽታ መቀያየሪያ።', actionTarget: 'reader' },
  { id: 32, category: 'ንባብ እና ትምህርት', title: 'ቃላትን ደብቆ የማስታወስ ልምምድ (25%–100%)', detail: 'ቃላትን ደረጃ በደረጃ በመደበቅና በመንካት በቃል መያዝን መፈተን።', actionTarget: 'reader' },
  { id: 33, category: 'ንባብ እና ትምህርት', title: 'የቃል ጥናት ፈተና (Quiz & Flashcards)', detail: 'ቀጣዩን መስመር ወይም የግዕዝ ትርጉም በመሞከር እውቀትን መፈተሻ።', actionTarget: 'quiz' },
  { id: 34, category: 'ንባብ እና ትምህርት', title: 'የግል ማስታወሻ መጻፊያ', detail: 'ለእያንዳንዱ መዝሙር የዜማ መመሪያና የራስ ማስታወሻ መዝግቦ ማስቀመጥ።', actionTarget: 'reader' },
  { id: 35, category: 'ንባብ እና ትምህርት', title: 'የግዕዝ ቃላት መፍቻ መዝገብ', detail: 'እንደ «ዮም»፣ «ጎል»፣ «አፅርቅት»፣ «በእንተ» ያሉ የግዕዝ ቃላትን ፍቺ ማየት።', actionTarget: 'reader' },
  { id: 36, category: 'ንባብ እና ትምህርት', title: 'ኦሪጅናል የ2019 ዓ.ም PDF መጽሔት ማንበቢያ', detail: 'የተላከውን 51 ገጽ PDF በቀጥታ ከመዝሙሩ ገጽ ጋር አገናኝቶ ማየት።', actionTarget: 'pdf' },
  { id: 37, category: 'ንባብ እና ትምህርት', title: 'ለህትመት የተዘጋጀ ቅርጽ (Print View)', detail: 'የተመረጠውን መዝሙር በንጹህ የህትመት ቅርጽ ማተም ወይም PDF ማድረግ።', actionTarget: 'reader' },

  { id: 38, category: 'የርቀት አባላት ቅንጅት', title: 'የጥናት ደረጃ መከታተያ (Mastery Status)', detail: '«አልተጀመረም»፣ «በልምምድ ላይ»፣ «በቃል ተይዟል»፣ «ተጠናቅቋል» ብሎ መመዝገብ።', actionTarget: 'reader' },
  { id: 39, category: 'የርቀት አባላት ቅንጅት', title: 'ተወዳጅ መዝሙራት (Favorites)', detail: 'ቅድሚያ የሚሰጧቸውን መዝሙራት በኮከብ ምልክት ለይቶ ማስቀመጥ።', actionTarget: 'reader' },
  { id: 40, category: 'የርቀት አባላት ቅንጅት', title: 'የግል የመዝሙር ዝርዝር (Custom Playlists)', detail: 'የታህሳስ 28 ምሽት ሰልፍ ወይም የራስዎን የልምምድ ዝርዝሮች መፍጠር።', actionTarget: 'reader' },
  { id: 41, category: 'የርቀት አባላት ቅንጅት', title: 'የ7 ቀን የርቀት አባላት የጥናት መርሀግብር', detail: '32ቱን መዝሙራት በ7 ቀን ከፋፍሎ እስከ ታህሳስ 28 ድረስ የሚያስጠና እቅድ።', actionTarget: 'schedule' },
  { id: 42, category: 'የርቀት አባላት ቅንጅት', title: 'የልምምድ ጊዜ ቆጣሪ (Session Timer)', detail: 'በእያንዳንዱ ቆይታ ስንት ደቂቃ እንዳጠኑ በቀጥታ የሚቆጥር ሰዓት።', actionTarget: 'lab' },
  { id: 43, category: 'የርቀት አባላት ቅንጅት', title: 'የመድረክ እና ፕሮጀክተር እይታ (Auto Audio Sync)', detail: 'ድምጹን ራሱ እየለየ ግጥሙን ከድምፁ እኩል የሚያመጣና ከመድረኩ ሆኖ ድምጹን ፓውዝ የሚያደርግ ሙሉ ስክሪን።', actionTarget: 'stage' },
  { id: 44, category: 'የርቀት አባላት ቅንጅት', title: 'የመረጃ መጠባበቂያ (Export / Import JSON)', detail: 'ማስታወሻዎችን እና የጥናት ሂደትን በፋይል አውርዶ ሌላ ስልክ ላይ መጫን።', actionTarget: 'schedule' },
  { id: 45, category: 'የርቀት አባላት ቅንጅት', title: 'ለቴሌግራም የጋራ ልምምድ ሊንክ መጋሪያ', detail: 'የመዝሙሩን ቦታ እና A-B ክፍል የያዘ ቀጥተኛ ሊንክ ኮፒ አድርጎ መላክ።', actionTarget: 'youtube' },
  { id: 46, category: 'የርቀት አባላት ቅንጅት', title: 'የታህሳስ 28 መርሀግብር መረጃ', detail: 'በወልድያ ደብረ ብርሃን ቅድስት ሥላሴ ከ10:00 ጀምሮ እና @tekleslase7 አድራሻ።', actionTarget: 'schedule' },
  { id: 47, category: 'የርቀት አባላት ቅንጅት', title: 'የርቀት ዘማሪ የልምምድ መመሪያ', detail: 'ለርቀት አባላት የተዘጋጀ የአቀራረጽ፣ የትንፋሽ እና የጋራ ዝማሬ ስነ-ምግባር።', actionTarget: 'schedule' },
  { id: 48, category: 'የርቀት አባላት ቅንጅት', title: 'የቁልፍ ሰሌዳ አቋራጭ መመሪያ (?)', detail: 'ሁሉንም አቋራጮች በአንድ ጊዜ የሚያሳይ ፈጣን መስኮት።', actionTarget: 'reader' },
  { id: 49, category: 'የርቀት አባላት ቅንጅት', title: 'ፈጣን የገጽ እና የቁጥር መዝለያ', detail: 'በ1-32 ወይም በገጽ 4-50 ቀጥታ መዝለያ።', actionTarget: 'reader' },
  { id: 50, category: 'የርቀት አባላት ቅንጅት', title: 'ጎን ለጎን የግዕዝና አማርኛ እይታ', detail: 'የግዕዝ መስመሮችን ከአማርኛ ትርጉማቸው ጋር አነጻጽሮ ማጥናት።', actionTarget: 'reader' },
  { id: 51, category: 'የርቀት አባላት ቅንጅት', title: 'ቋሚ የአሳሽ መረጃ ማስቀመጫ (Auto-Save)', detail: 'ሁሉም ማስታወሻዎች፣ ዝርዝሮችና የጥናት ደረጃዎች በራስ-ሰር ይቀመጣሉ።', actionTarget: 'reader' },
  { id: 52, category: 'የርቀት አባላት ቅንጅት', title: 'ለስልክ የተመቻቸ ፈጣን የታችኛው መቆጣጠሪያ', detail: 'በስልክ ለሚለማመዱ አባላት ምቹ የሆነ ዝርዝርና መቆጣጠሪያ።', actionTarget: 'reader' },
  { id: 53, category: 'የርቀት አባላት ቅንጅት', title: 'የዓይን ምቾት እና የተቀነሰ እንቅስቃሴ (Accessibility)', detail: 'ከፍተኛ ንጽጽር እና ትልቅ ፊደል ለሁሉም ዕድሜ ተስማሚ።', actionTarget: 'reader' },
  { id: 54, category: 'የርቀት አባላት ቅንጅት', title: 'ግጥሙን በአንድ ንክኪ ኮፒ ማድረጊያ', detail: 'ሙሉውን መዝሙር ከምንጩ ጋር ኮፒ አድርጎ ለሰንበት ት/ቤት ቡድን መላክ።', actionTarget: 'reader' },
];
