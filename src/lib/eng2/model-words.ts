/*
 * How often our words were asked in the model and college papers we could read (about 1,200 asked words). Only the
 * count is kept, never a passage or whose paper it was. "synonym antonym|words"; a new paper only changes the counts.
 */
const ASKS = `
8 0|interest
4 0|calamity,effect,people,ritual
3 1|believe,entertainment,help,make,pleasure,shine
3 0|ailment,aim,chance,confine,contain,development,direction,dream,educate,form,humanity,instructive,loneliness,method,occur,overcome,profession,prove,sacrifice,touch,value,vary,violent,way,worthless
2 2|different,right,victory
2 1|appear,immoral,liberation,many,most,regular,suffering,virtue
2 0|accumulate,achieve,advisable,ambition,beast,because,bring,chronicle,chuck,circumstance,condition,consideration,cultivate,dark,disappointing,discover,dominate,effort,enjoyment,environment,examination,flawless,frustrating,good-looking,graceful,household,idea,identity,impact,imperialism,indifferent,information,intention,job,know,means,measure,meet,observation,oppressor,organize,outcome,perhaps,population,recitation,remove,require,responsibility,rule,secretly,serene,seriousness,speaker,sphere,sponsor,strength,suffer,sympathy,talent,temper,tested,theoretically,tradition,treatment,understand,watch,wonder,world,writer
1 5|popular
1 4|real,responsible
1 3|ability,importance,important,natural
1 2|dynamic,lazy,morality,perfect,sincerity,spend,whole,win
1 1|alert,avoid,aware,consumption,continuous,devote,dishonour,disqualified,education,enjoy,essential,freedom,harmful,harshly,illiterate,impossible,kill,knowledge,latent,like,long,mere,misuse,moral,more,obviously,problem,progress,provide,respect,send,serious,sooner,strong,teach,threat,trained,various,with
1 0|a lot,abide by,accomplishment,account,acquisition,administration,administrative,adolescence,adolescent,adulterated,advancement,affair,afford,allow,apt,aspect,attitude,attract,automatically,award,awareness,basic,battle,beholder,blame,blessing,bow,burn,cabin,cage,call,catastrophe,ceaselessly,characterise,chat,close,comfort,competence,competition,competitive,concern,consider,constitute,contact,contradiction,cooperative,core,cosmonaut,counsellor,countless,create,crossness,curious,damage,dangerous,declare,deed,define,depend,description,devotion,diary,diligent,discourtesy,distinctive,domination,donate,donation,drug,durable,during,duty,dweller,economy,efficiency,elect,encourage,enemy,energy,enough,ensure,etiquette,eventually,everlasting,every,example,except,expertise,extremely,facility,fail,fame,farmer,fascinate,fascinated,feeling,fellow,fertile,flexibility,flourish,flower,force,forefather,foreign,foundation,fragile,fundamental,generous,gesture,gift,glitter,goal,gradually,grave,gravity,growth,grumble,guideline,habitation,happen,harass,harbour,hard,having,hazard,headache,height,heritage,highly,hinder,hindrance,holocaust,home,hospitality,house,humanitarian,ideal,implement,impress,impressed,improve,injurious,innovative,innumerable,inspire,instead,institution,instructor,intelligence,interfere,internment,intrinsic,involve,involved,issue,key,latest,launch,learning,leave,level,liberty,lie,little,maintain,male,malpractice,manufacturer,mark,massacre,master,materialize,medium,mentor,merely,merit,minor,mistake,mode,moment,money,moreover,motivate,motto,nation,national,nausea,neighbouring,night,normal,numerous,objective,opinion,opposite,outage,past,pattern,peak,perception,perform,performance,perseverance,personal,plant,poisonous,popularity,powerful,prepare,present,prestige,prevent,primitive,produce,proletarian,prompt,properly,property,prosper,prosperous,protection,publish,range,rapid,realization,really,reason,recently,recognize,refreshing,region,rely,repeat,repetition,represent,repulse,resource,retard,return,run,sanitation,say,scholar,sector,seek,seem,sensible,seriously,shape,shelter,short,show,sincere,situation,society,speak,speed,spontaneously,squander,student,substitute,supply,supreme,surround,system,tame,telecast,thank,though,thought,thrive,throughout,traffic,trafficking,transition,travel,trend,trick,unconscious,undauntedly,unhygienic,unsuitable,variety,wealthy,widely,wilderness,work,worker,worth,worthy,wrong,zeal,zone
0 6|success
0 5|common,friend,never,unique,valuable
0 4|active,begin,best,mighty,reliable
0 3|all,appreciate,aptitude,citizen,conservative,deep,early,equally,fascinating,free,frequently,great,guide,happiness,illogical,impatient,inside,modern,plan,possible,reduce,suit
0 2|artificial,beauty,beneficial,better,change,complexity,connected,conspicuous,courage,criticize,curse,desirable,destroy,develop,discourage,discrimination,eager,easily,easy,end,enjoyable,ethical,false,follow,give,good,harm,human,industrious,injustice,jovial,laugh,life,love,major,maximum,multinational,necessary,need,noble,notice,pay,peace,perplexing,pleasant,poverty,praise,precious,presumably,proficiency,qualify,quiet,recognition,regularly,rest,rise,rural,same,shiny,slender,start,stranger,stylishly,unknown,upsetting,weak
0 1|able,absence,acceptable,accepted,add,adversely,adversity,alarmed,amity,ample,amusement,anger,angry,anxiety,appreciation,appropriately,automatic,beautiful,before,belief,benefit,born,bother,brutal,cease,certain,chaotic,cheap,clear,cold,communicate,community,completely,complicated,concentrate,constantly,continue,control,convincing,cordiality,courteous,cover,crucial,darkness,degradation,demerit,democratic,dependent,descend,disappear,discipline,discomfort,discovery,distant,division,divorced,dull,emerge,employed,enable,endanger,enlightened,enormous,entertain,entire,envy,equal,everyone,evil,expectation,expert,extend,faultless,first,flood,foolishness,forward,friendly,frugal,fruitful,frustration,full,generally,gentle,glamour,glorious,grateful,greatly,harmony,healthy,heavenly,hero,honesty,hurried,idle,ill,impede,implicit,inaccessibility,include,incurable,independent,inequality,inevitable,infinity,informative,initial,instruct,insult,intelligibility,irregular,known,laborious,large,largely,largest,later,law,leisure,located,logic,lose,main,majority,maltreat,manifest,matched,meaningful,melt,misery,mortifying,moving,native,naturally,neglect,nightmare,obedience,obedient,occupied,often,optimistic,outer,outward,patient,peaceful,piety,poor,presence,primarily,privilege,proper,quick,quicken,quickly,raise,reality,receive,renewal,romantic,rotten,save,scientific,security,seldom,selection,self-centred,self-reliance,servant,similar,simple,sleep,social,sometimes,special,stringent,struggle,subconscious,subservient,successful,support,teenager,together,triumph,trust,unfortunately,unhappiness,universal,unlimited,unnecessary,unsuccessful,up-to-date,usually,variability,variation,vice,victim,visible,voluntary,waste,well-known,widespread,wise,worry,young
`;
export type Asked = { same: number; opposite: number };
const BY = new Map<string, Asked>(
  ASKS.trim().split("\n").flatMap((l) => {
    const [n, words] = l.split("|");
    const [same, opposite] = n.split(" ").map(Number);
    return words.split(",").map((w) => [w, { same, opposite }] as const);
  }),
);
const NONE: Asked = { same: 0, opposite: 0 };
export const askedInModels = (w: string) => BY.get(w) ?? NONE;
export const MODEL_WORDS = [...BY.keys()];
