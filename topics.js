// Each row defines one pack. Use | between pairs and / between endpoints.
const rows = `
General|Tiny thrill/Peak joy|Fades fast/Lasts forever|Easy to hide/Impossible to miss|Better alone/Better together|Utter chaos/Perfect order|A little odd/Deeply weird|No skill/Pure skill|Dull story/Great story|No risk/Huge risk|Bad souvenir/Great souvenir|Practical/Decorative|Waste of time/Worth every minute
Gaming|Tutorial fight/Final boss|Skip the cutscene/Watch every time|Starter gear/Legendary loot|Cosy/Stressful|Solo night/Party night|Empty map/Packed map|Button mash/Precise timing|Fair loss/Rage quit|Side quest/Main event|Silent hero/Nonstop chatter|Speedrun/Slow burn|One playthrough/Endless replay
Movies|Background extra/Scene stealer|Quiet indie/Summer blockbuster|A small smile/Belly laugh|Cringe line/Iconic quote|Cheap effects/Movie magic|Poor casting/Born for the role|Sleep through it/Edge of your seat|Awful sequel/Better sequel|Watch at home/Needs a theater|No tears/Bring tissues|Obvious twist/Total surprise|Pure fiction/Documentary
Television|Skip the intro/Sing along|One episode/Whole season|Bad pilot/Instant hook|Weak finale/Perfect sendoff|Daytime/Late night|Filler/Essential episode|Bad host/Great host|Cheap set/Luxury set|Solo watch/Watch party|Bad spin-off/Great spin-off|Painful ad/Classic ad|Forget the cast/Love the cast
Music|Quiet library/Stadium show|Simple beat/Complex rhythm|Solo act/Huge ensemble|Sleepy/Dance floor|Skip it/On repeat|Whisper/Belt it out|One note/Wide range|First lesson/Virtuoso|Old sound/Future sound|Unsingable/Great singalong|Acoustic/Electronic|Calming/Wakes the street
Sports|Little effort/Exhausting|Cheap hobby/Costly hobby|Easy rules/Complex rules|Tiny crowd/Packed stands|Little contact/Full contact|Bad mascot/Great mascot|Friendly match/Fierce rivalry|Sprint/Endurance|Solo skill/Team effort|Quiet fans/Loud fans|Easy save/Miracle save|Soft landing/Hard landing
Food & Drink|Midnight snack/Full feast|Barely warm/On fire|Mild flavor/Bold flavor|Soft bite/Big crunch|Plain topping/Wild topping|Picnic food/Fine dining|Dry/Juicy|Sour/Sweet|One napkin/Total mess|Breakfast/Dessert|Everyday treat/Special occasion|Good cold/Needs heat
Technology|Obsolete/Ahead of its time|Pocket sized/Room sized|Annoying alert/Useful alert|Bug/Feature|Plug and play/Expert setup|Battery saver/Power hungry|Low tech/High tech|Unnecessary/Daily essential|Easy repair/Sealed shut|Tiny upgrade/Game changer|Private/Public|Retro/Futuristic
Pop Culture|Faded trend/Cult classic|Bad merch/Collector item|Private star/Always online|Fashion flop/Style icon|Tiny fandom/Global fandom|Minor cameo/Huge reveal|Old news/Breaking news|Forgettable look/Red carpet legend|Unknown name/Household name|Short craze/Generational hit|Bad collab/Perfect pairing|Niche reference/Everyone gets it
History|Recent/Ancient|Lost record/Well documented|Local event/World event|Small invention/Changed society|Short reign/Long reign|Peaceful era/Time of conflict|Barely noticed/Textbook chapter|Short journey/Great expedition|Small artifact/Huge monument|Old custom/Modern habit|Unlikely ally/Natural ally|Fact/Myth
Geography|Desert/Rainforest|Quiet village/Busy city|Lowland/High peak|Freezing/Tropical|Remote/Connected|Day trip/Long expedition|Flat/Steep|Tiny island/Huge continent|Calm water/Rough seas|Bare rock/Lush green|Hidden gem/Tourist hotspot|Straight road/Twisting road
Everyday Life|Quick chore/All day task|Minor delay/Day ruined|Early bird/Night owl|Easy to lose/Hard to lose|Clean/Messy|Few steps/Long walk|Small errand/Big commitment|Quiet morning/Busy morning|Good habit/Bad habit|Pocket change/Big purchase|Routine/Unexpected|Quick fix/Call a pro
Relationships|Acquaintance/Best friend|Small gesture/Grand gesture|Easy chat/Hard conversation|Casual meetup/Formal date|Keep private/Tell everyone|Bad gift/Perfect gift|First date/Anniversary|Low trust/Deep trust|Need space/Always together|Tiny favor/Huge favor|Harmless joke/Crosses a line|Red flag/Green flag
Hypothetical Scenarios|Silly power/World saving power|Small curse/Total disaster|Safe wish/Risky wish|Bad time travel/Ideal time travel|Poor disguise/Perfect disguise|Awful planet/Dream planet|Tiny detour/New destiny|Weak magic/Powerful spell|Bad pet/Ideal pet|Boring dream/Lucid adventure|Bad hiding place/Secret base|Little mystery/Great conspiracy
Anime & Manga|Short arc/Endless saga|Training day/Final battle|Sidekick/Main hero|Quiet pose/Dramatic entrance|Subtle change/Full transformation|Slice of life/Epic fantasy|Read one page/Finish the volume|Light comedy/Dark drama|Simple outfit/Elaborate costume|Tiny rival/Ultimate foe|Small snack/Huge feast|Silent panel/Action spread
Comic Books|Mild disguise/Secret identity|Cheap gadget/Super tech|Minor villain/Cosmic threat|One issue/Big crossover|Small team/Huge alliance|Dull cover/Frame it|City streets/Outer space|Human strength/Godlike power|Simple origin/Complex backstory|Solo hero/Team leader|Side story/Core canon|Unlikely duo/Dream team
Internet Culture|Dead link/Always trending|Private joke/Viral meme|Tiny thread/Endless debate|Lurker/Super poster|Helpful tip/Bad advice|Awkward clip/Instant classic|Real life/Very online|Low effort/High production|Harmless bait/Infuriating bait|Quiet chat/Notification storm|Random post/Pinned post|Niche forum/Mass audience
`;
export const packs = Object.fromEntries(
  rows
    .trim()
    .split("\n")
    .map((row) => {
      const [name, ...pairs] = row.split("|");
      return [name, pairs.map((pair) => pair.split("/"))];
    }),
);
export const genres = Object.keys(packs);
export function deck(settings) {
  const pool = settings.genres.map((g) => [g, [...packs[g]]]);
  if (settings.custom) pool.push(["Custom", settings.pairs]);
  const seen = new Set();
  return pool
    .map(([genre, pairs]) => [
      genre,
      pairs.filter((pair) => {
        const key = pair
          .map((x) => x.trim().toLowerCase())
          .sort()
          .join("|");
        if (seen.has(key) || pair[0].toLowerCase() === pair[1].toLowerCase())
          return false;
        seen.add(key);
        return true;
      }),
    ])
    .filter(([, p]) => p.length);
}
