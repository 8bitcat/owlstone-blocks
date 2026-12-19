// Abbot Hoos repliker och genomgången. Texterna är på svenska och går genom t() (i18n-en.js har engelskan).
// face: 'talk' (standard), 'cheer', 'think', 'hoot'
export const TUTORIAL = [
  // första bubblan säger vad spelaren ska göra innan hen gör det (apprapporten 19 dec, u2)
  { s: 'Hoo! Välkommen, lärling. Dra stenblocket från hyllan och släpp det där det lyser.', face: 'cheer' },
  { s: 'Fint! Raden blev murbruk. Det bygger kapellet, och mätaren överst visar hur långt du kommit.', face: 'think' },
  { s: 'Får inget block plats är omgången slut. Men murbruket du samlat finns kvar!' },
];
// guiden «Så spelar du» (Inställningar): fem steg, med bilder ur spelets egna sprites och knapparnas namn
export const GUIDE = [
  { pic: 'drag', s: 'Dra ett stenblock från hyllan in i ramen. Du får tre block i taget.' },
  { pic: 'rad', s: 'Fyll en hel rad eller kolumn. Stenarna hissas upp och blir murbruk, och flera på en gång ger en kombo.' },
  { pic: 'hjalp', s: 'Får inget block plats? Mejseln rensar en ruta på 3×3 och byt-blocket ger nya block.' },
  { pic: 'kloster', s: 'Murbruket bygger klostret rum för rum. Under Kloster ser du rummen, stenarna och ugglorna.' },
  { pic: 'dagens', s: 'Dagens pussel är samma för alla. Rensa guldstenarna med så få block som möjligt.' },
];
// slumpas i spelet (en åt gången, inte för ofta)
export const SAY = {
  start: ['Dagens stenar är huggna. Sätt igång!', 'Lugnt och fint, lärling. En sten i taget.', 'Klostret blir vackrare för varje rad.', 'Jag har slipat mejseln. Nu kör vi!'],
  clear: ['Fint murat!', 'Hoo, vilken rad!', 'Där åkte den upp till bygget.', 'Snyggt huggen.'],
  combo: ['Hoo-hoo! Klockorna ringer!', 'Flera på en gång! Ugglorna jublar.', 'Mästerligt, lärling!', 'Det där var en riktig kombo!'],
  tight: ['Det börjar bli trångt. Tänk efter …', 'Hmm. Var får det stora blocket plats?', 'Lämna plats för de långa stenarna.'],
  record: ['Nytt rekord! Det ska ristas in i stenen.', 'Bättre än någonsin, lärling!'],
  over: ['Bra jobbat. Murbruket är på väg upp till bygget.', 'Vila vingarna en stund. Stenarna väntar.', 'Varje omgång bygger klostret lite högre.'],
};
export const ROOM_DONE = {
  kapell: 'Kapellet lyser igen! Ugglorna flyttar in i tornfönstren.',
  ortagard: 'Örtagården grönskar. Nu får vi salvia och timjan.',
  bibliotek: 'Biblioteket står klart. Hoo, alla mina böcker!',
  refektorium: 'Matsalen är klar. Nu kan vi äta tillsammans igen.',
  skriptorium: 'Skrivarstugan är klar. Här ska klostrets historia skrivas.',
  bageri: 'Bakugnen är tänd. Det doftar nybakat på hela kullen.',
  sovsal: 'Sovsalen är klar. Ugglorna sover gott i dag.',
  korsgang: 'Korsgången binder ihop huset. Vilken utsikt!',
  bikupa: 'Bina har kommit tillbaka till bigården.',
  porthus: 'Porthuset står stadigt. Nu är vi skyddade mot stormen.',
  observatorium: 'Uggletornet är klart. I natt tittar vi på stjärnorna.',
  klocktorn: 'Klocktornet! Klostret på Ugglekullen är helt igen. Tack, mästare.',
};
// 15 texter till den dagliga påminnelsen (roteras)
export const NOTIS_DAILY = [
  'Abbot Hoo har huggit dagens stenar. Dagens pussel väntar.',
  'Dagens pussel är klart: guldådrade stenar att rensa.',
  'Hoo! Ugglorna undrar var lärlingen är.',
  'Murbruket står och väntar. Ett par rader innan kvällen?',
  'Klostret blir inte byggt av sig självt. En omgång?',
  'Dagens gåva ligger på trappan till kapellet.',
  'Ett nytt pussel, samma för alla. Klarar du det med få block?',
  'Abbot Hoo har putsat glasögonen. Han väntar på dig.',
  'En lugn stund på Ugglekullen? Stenarna ligger redo.',
  'Dina vänner har redan murat i dag. Hinner du ikapp?',
  'Klockorna i dalen ringer. Dags för dagens stenar.',
  'Tre nya uppdrag i dag, och en belöning för varje.',
  'Mossan växer på stenarna. Dags att lägga dem på plats!',
  'Ugglorna har sopat ramen ren. Välkommen tillbaka!',
  'Fem minuter murning blir en hel vägg till slut.',
];
