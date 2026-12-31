/* The live channels for each mood, and a back-up set of stories.
   Channels: yt = the YouTube id of the live stream. A channel with a key gets its current id from /api/lookout.
   Stories normally come from /api/lookout too. FEED is a snapshot from Dec 30, 2026, shown only when that can't be reached. */
window.MOODS={
 news:[
  {key:'cbc',t:'CBC News Toronto',say:'Live local news from Toronto and around Ontario.',yt:'XnKMRk7RLz8',art:'live'},
  {key:'cbcn',t:'CBC News',say:'National news, live.',yt:'GTaENpC2aF0',art:'live'},
  {key:'aje',t:'Al Jazeera English',say:'World news, live from Doha.',yt:'gCNeDWCI0vo',art:'live'}],
 fun:[
  {key:'ross',t:'Bob Ross',say:'The Joy of Painting, around the clock.',yt:'RGDwTMn019w',art:'live'},
  {key:'gaming',t:'Gaming',say:'Whoever is on: speedruns, tournaments, or Twitch playing Pokémon.',tw:'twitchplayspokemon',art:'live'},
  {key:'chess',t:'Chess',say:'Whoever is on, from Chess.com to the Saint Louis Chess Club.',yt:'sTWnsFMcQyc',art:'live'},
  {key:'mst',t:'MST3K',say:'Bad movies, good company.',yt:'PkI53hoyrkk',art:'live'},
  {key:'cats',t:'Kitten Academy',say:'Live kittens.',yt:'lSGLULlTZHk',art:'live'},
  {key:'bay',t:'Monterey Bay Aquarium',say:'Whichever of the aquarium’s cams is on.',yt:'QWGYS9IOqYc',art:'live'}],
 weather:[
  {key:'twn',t:'The Weather Network',say:'Canadian forecasts and weather news, around the clock.',yt:'8QqfFfN6-tg',art:'live'},
  {t:'Canada right now',say:'Radar, alerts, wildfires, quakes and aurora on one live map.',yt:'pgSloR2fjsw',art:'live'}]
};
const RADAR={radar:1,t:'Stratford radar',say:'Rain and snow around Stratford, from Environment Canada.',art:'storm'};   /* drawn by radar.js, no sound */
MOODS.local=[{...RADAR},...MOODS.news.map(c=>({...c}))];      /* Local has the radar, then the same channels as News */
MOODS.weather.splice(1,0,{...RADAR});
/* The main “beats to relax/study to” stream. /api/lookout finds its current id */
window.LOFI={yt:'rFZHOHl-L8A'};
window.FEED=[
 {t:'The Rose Parade is postponed for weather, a first',say:'A major storm has pushed Pasadena’s parade off New Year’s Day. Organizers hope to hold it Saturday, January 2.',yt:'JVDWbzjiXRA',from:'FOX 11 Los Angeles',art:'storm',u:'https://www.nbcnews.com/news/us-news/rose-parade-postponed-giant-storm-drenches-california-rcna617128',src:'NBC News'},
 {t:'Tampa Bay suspends Nikita Kucherov',say:'The Lightning have sent their star winger away without pay until they can trade him. The team says his recent behaviour fell short of its standards.',art:'hockey',u:'https://www.tsn.ca/nhl/article/lightning-suspend-kucherov-indefinitely-will-look-for-trade/',src:'TSN'},
 {t:'One Alberta ticket wins $90 million',say:'A single Lotto Max ticket matched all seven numbers for the largest jackpot the game allows. Nobody has come forward yet, and they have a year to do it.',art:'lotto',u:'https://www.cp24.com/news/canada/2026/12/30/someone-in-alberta-is-90m-richer-after-lotto-max-draw/',src:'CP24'},
 {t:'Canada and the U.S. talk about Cuba',say:'Foreign Minister Anita Anand spoke with Marco Rubio, who repeated his call for quick reforms in Cuba. Canada has been asking every side to respect international law.',art:'island',u:'https://www.state.gov/releases/office-of-the-spokesman/2026/12/secretary-rubios-call-with-canadian-minister-of-foreign-affairs-anand-3',src:'U.S. State Department'},
 {t:'Gucci’s boss apologizes to his best customers',say:'A leaked video caught Kering’s chief executive saying the company milks its biggest spenders like cows. He has said sorry, and the shares fell.',art:'bag',u:'https://www.cbsnews.com/news/kering-ceo-gucci-customers-leaked-video-backlash/',src:'CBS News'},
 {t:'Is Gavin McKenna ready for the NHL?',say:'Former Leafs coach Craig Berube says the 18-year-old probably isn’t ready to play full time. The first overall pick is playing anyway.',art:'hockey',u:'https://ca.news.yahoo.com/news-day-craig-berube-comments-223055095.html',src:'Yahoo News Canada'},
];
