# NWCAA Basketball

The basketball dynasty of the NWCAA (National Women's Collegiate Athletic
Association), the owner's alternate 2030 where women's athletic departments
formed their own association. One league (every NWCAA sport is women's):
the 76 founding schools with basketball in the NWCAA's conferences. It started as a
copy of the owner's AAU Basketball (Dec. 2026) and keeps its engine and
features; the NWCAA Dynasty hub (nwcaa-dynasty) reads its save.

**It is not synced with AAU Basketball or the other AAU apps.** Changes
here aren't ported there, or theirs here, unless the owner asks.

## NWCAA specifics

- One side: `league.side` is always 'women'; `js/store.js` has one save
  (IndexedDB `nwcaa-basketball`, key `nwcaa-basketball-league`), the women's/men's switch is
  hidden and the men's data is gone (men's settings still in the code, as
  in the AAU app, are never used). `league.sport` is 'basketball' (the hub
  finds the save by it).
- Starting teams (`js/data.js`): the founding list from the hub's
  `js/directory.js` (schools, colors, conferences). Schools that were in AAU Basketball keep its women's ratings, arena and coach; the other 48 are estimates (see the file's header), with arenas and 2025-26 coaches from general knowledge (six jobs start open). Conference weekends: none (`confWeekend` is empty; AAU's Ivy and UAA ones are gone).
  Pac-10, Big Ten and WAC logos are linked; the other six are drawn
  (`tools/nwcaa_conf_logos.py`, `img/conf/`).
- The commissioner's founding-list changes (`js/founding.js`): the hub's
  Membership page keeps changes in IndexedDB `nwcaa-realignment`, key
  'directory'. `loadFounding` reads it at boot and whenever the tab comes
  back into view (never creating the database); `seedTeams`/`conferencesFor`
  put it on top of data.js (moves, looks, new schools at
  `NEW_SCHOOL_RATING`, schools out with no conference or no basketball).
  `alignmentId()` is `ALIGNMENT` plus its fingerprint, so an unstarted
  dynasty picks up later changes (`applyAlignment`; schools the list brought
  in and later deleted leave again, `league.foundingJoined`).
- Pick lists (`js/nwcaa-schools.js`): `NWCAA_SCHOOLS` (every founding school
  with its sports), `NWCAA_CONFERENCES`, `NWCAA_PROGRAMS` (venue and coach of
  each basketball school). Realignment plans come from the hub (`nwcaa-realignment`,
  key 'plan'); a school joins if it plays basketball (its `sports`, here or in the
  plan's `info`).
- Brackets from the hub's editor: IndexedDB `nwcaa-brackets`
  (`js/custom-bracket.js` is a verbatim copy of the hub's `bracket-core.js`).
- The look: the hub's (plum `--board`, coral `--optic`, Big Shoulders
  Display, Barlow Condensed, Figtree, pill menu; the "NWCAA" section at the
  end of `css/styles.css`), the NWCAA wordmark `img/nwcaa-word.svg`. The
  national tournament is the "NWCAA National Tournament".
- "Logos from an AAU Dynasty backup" (Settings) still works: it reads the
  owner's AAU Dynasty file for logos.

## Basketball adaptations to keep in mind

- Game fields keep the MCS names: `homeLine`/`awayLine` are points per period
  (men's two halves, women's four quarters, then 5-minute overtimes),
  `homeR`/`awayR` points, `homeH`/`awayH` rebounds, `homeE`/`awayE`
  turnovers. `g.pk` is never set. A record's `rs`/`ra` are points for and
  against.
- Regulation periods come from `settings.periods` (2 men's, 4 women's);
  `setPeriods` in `js/sim.js` sets the live `QUARTERS` when a league loads.
  Never hardcode 2 or 4.
- **No ties:** overtime until someone leads. The tie fields stay from the
  soccer engine and are always 0.
- Ratings are stored as `off`, `pit`, `def` and shown as OFF, CTL (ball
  control and rebounding), DEF. OVR = 0.4/0.3/0.3.
- Every league has `league.sport = 'basketball'` so AAU History can detect it.
- Schedule (`js/schedule.js`): week 1 starts the first Monday in November
  (`dateOf`); 18 weeks. Non-conference games on any day (no back-to-back
  days, no Thanksgiving or Dec 24–26), four-team round-robin preseason
  tournaments at neutral sites (`g.venue`; each draws one team from each
  quarter of the field by rating), a conference challenge week,
  holiday showcases. Top-third teams play few non-conference games against
  each other (`MARQUEE` 400 per one a team already has, tournament and
  challenge games included). Conference play is a double round robin capped at
  `confMatches` (18), weeks 9–18 (early December for conferences needing more
  than 20 rounds), on each conference's days (`confWeekend[conf]`, else
  `settings.confDays`). Cap `maxMatches` 31.
- Postseason stages keep the MCS internal names: `regionals` = regions,
  `supers`, `mcws` = the Final Four. Default 4 regions of 8 (32 teams; Settings offers 2 to 16 a region, the
  owner's ask, Nov. 2026):
  `campusRounds: 1` puts the round of 32 at the higher seed's arena, then the
  Sweet 16 and Elite Eight at the region's neutral arena the next week
  (`homeWeeks: 2`). Region sites (`js/regions.js`, `regionSitesFor`): with
  `regionMode` 'rotate' (the default) each season takes the next arenas from
  `REGION_POOL`, the real regional sites since 2016 (men's by region: East,
  South, Midwest, West; women's 14 cities, regions named for them), every
  arena coming round before one repeats; 'fixed' uses `settings.regionSites`,
  picked per region on the Settings page. On the Selection tab the
  commissioner can send any region's top seed to another site ("Plays at";
  `post.siteFor`, team -> site; `siteOrder` swaps the two regions' sites;
  the bracket pairings don't change). Men's Final Four
  Saturday/Monday, women's Friday/Sunday. Conference tournaments take every
  team, single elimination on back-to-back days. User-facing text never says
  NCAA or MCWS.
- The team-sheet ranking is the NET (`net` in `js/standings.js`, dials in
  `NET_DIALS`: adjusted net efficiency and a Team Value Index, half each;
  the NCAA doesn't publish its weights) when `settings.index` is 'net' (the
  default; `indexVersion` 1 switched older saves from the current or next
  season on). It replaces the RPI in Tier 1 of the committee, the quadrants
  and the tiebreakers. `rating(season)` gives the season's ranking in the
  RPI's shape (value in `rpi`, plus `rank`, `sosRank`); use it, not `rpi()`,
  and `indexName(season)` for on-screen labels.
- The AAU look (Nov. 2026, ported from AAU Field Hockey, built to match the
  owner's mockups): a two-row top bar (brand row, then the menu); scoreboard
  cards (`gameCard`: the conference's color bar and logo, a row per team with
  each period and the final, the loser faded); standings with the conference
  list down the side (`st-*`), each conference in its colors (`confVars`,
  `confHead`; conference W-L, GB), All conferences compact, the last 5 (postseason
  included) opening the poll's game pop-up; the poll as a board (`pb-*`)
  beside movers, receiving votes and dropped out, under the No. 1 team's
  card; the team page header in the team's colors with title banners and a
  numbers strip (`teamHero`) and schedule boxes (`ts2-*`: one regular-season
  box, conference logo on conference games, a box per tournament, a venue
  column, the result opening the box score); Postseason → Full bracket
  (`renderBoard`). Navy `--board`, gold `--optic`; Oswald, Saira Condensed,
  Inter.
- Game cards (`gameCard` in `js/ui.js`, design D, the same as NWCAA
  Volleyball's, the owner's ask, Dec. 2026): a conference game's top strip is
  filled with the conference's color, its logo and "<Name> Conference"; any
  other game's strip is plain with the event; the status at the right.
  Square team logos, the poll rank, and under each name the record
  (`recordLine`: overall, then the conference record once conference play
  has begun); each period's score with the period's winner darker, and a modest final.
- On-screen text says "game".
- Women's and men's: `league.side` is 'women' or 'men', each with its own
  save key (`js/store.js`), team rows and coaches (`js/data.js`, edited
  directly) and default settings (`defaultSettings(side)`). Keep features
  shared; put differences in data or settings.
- Ratings come from the real 2025-26 season with the formula in `js/data.js`;
  coaches are the real 2026 head coaches. Say where data came from there.
- Travel partners (`js/partners.js`, the owner's ask, Nov. 2026): in a
  conference of four or more, nearby schools travel as a pair (picked by
  distance, `autoPartners`; the commissioner can re-pair them or turn them
  off in Standings → Commissioner: `settings.partners[conf]`,
  `settings.partnersOff[conf]`). A pair visits a pair for a weekend: each
  visitor plays one host on the first day and the other on the second.
  Partners meet on their pair's open weekend (or a rivalry weekend); a
  school without a partner (the odd one out, or any the commissioner sets:
  `settings.partnerSolos[conf]`; every school's partner is a menu) plays
  both schools of a pair in a weekend, or one game against another school on
  its own. No team is away more than two conference weekends in a row, or
  home more than three (the owner's rule, Nov. 2026: hosts and the order of
  weekends are searched for it). A partner game can't share a weekend with
  a school on its own (three schools need three days).
  `partnerRounds` builds everyone-once, everyone-twice or in between (second
  meetings left out by whole weekends where it can), with hosts chosen so
  each team is home for half (one off at most when meetings aren't all
  doubled); when it can't (an 8-team single round robin, for one), the
  conference gets the plain round robin. `season.partnerConfs` lists the
  conferences scheduled in pairs.
  Partners carry from year to year (the owner's ask, Dec. 2026): building a
  schedule keeps the distance pairs it used (`keepPartners`,
  `settings.partnersKept[conf]`), and the next season reuses them while the
  same schools are left to pair; a school joining or leaving pairs the
  conference again. Renaming a school or conference carries its partners
  (`renamePartnerTeam`; `renameConference` moves the conference's settings).
- Conference home and away (`js/homeaway.js`, the owner's rule, Nov. 2026):
  no team plays more than two conference weekends in a row away (`MAX_AWAY`)
  or three at home (`MAX_HOME`); a week without a conference game ends a
  run. `generateSchedule` draws the season (`drawSchedule`), then
  `spreadConfHomes` trades hosts between a pair's two meetings, turns around
  triangles of single meetings or a single meeting (every team within one
  game or series of half), and trades two conference weeks when every team
  plays on the same days in both. A pair meeting twice keeps one at each
  school. Travel-partner conferences are left alone (they're built that
  way). A once-a-year pair swaps hosts from last year unless the rule needs
  otherwise.
- Seeds on screen in the national tournament (`shownSeed` in
  `js/postseason.js`, the owner's rule, Nov. 2026): every team keeps its
  region seed all the way through, so a 1 seed is still a 1 at the finals,
  whatever region it came from. National seeds (`shownNationalSeed`) show
  only where they're named (a region's top seeds) and with no regions.
- Regionals avoid first-round matchups between conference rivals
  (`avoidConferenceMatchups` in `js/postseason.js`, the owner's rule): after
  the serpentine, teams on one seed line trade regionals (lowest lines
  first), then, as a last resort, a team moves one seed line; the top line
  never moves. `pods(field, n, season)` applies it, so bracketology, the
  selection preview and the announced field agree. Bracketology and the
  preview show each regional's first-round matchups.
- The Greater South Conference (the owner's, coming in; Kansas, Missouri,
  Tulane, UAB, Vanderbilt, Iowa State, Saint Louis, Memphis) has its logo
  ready (`gsc.svg`, the owner's pick: slanted GSC, striped S, compass in the
  G; Saira Black): it's in the Add conference pick (`AAU_CONFERENCES`), and
  a Greater South made by hand gets it on load (`migrateLeague`).
- The Horizon Valley Conference (the owner's, coming in; Loyola Chicago, UIC,
  IU Indianapolis, UMKC, Missouri S&T, Cincinnati, Dayton, West Virginia,
  Ohio, Southern Illinois) has its logo ready the same way (`hvc.svg`, the
  owner's pick: slanted HVC in Archivo Expanded Black with white, orange and
  plum outlines, a striped orange sun rising behind).
- The Western Athletic Conference is coming back (the owner's; Northern
  Arizona, San Diego State, Nevada, UNLV, Oregon State, BYU, Utah State,
  Washington State) with the owner's pick for its logo, the 1992–2010 WAC
  logo linked from the web (`CONF_LOGO_LINKS.wac`), ready the same way.
- The Rocky West Conference (the owner's, coming in; Colorado State, Denver,
  Colorado School of Mines, Montana, Montana State, North Dakota, North
  Dakota State, New Mexico, New Mexico State, UTEP, UTSA) and the Colonial 10
  (Northeastern, UMass, Lehigh, Temple, Rhode Island, East Carolina,
  Charlotte, George Mason, VCU) have their logos ready the same way, the
  owner's picks (Nov. 2026): `rwc.svg`, RWC slanted in Saira Black, forest
  green, before a snow-capped range and a gold sun; `c10.svg`, a block C in
  red and white stripes and a navy 10 in Bungee, a red star over the 1.
  The three conferences' thirty schools, and Boston College (suggested for
  the Metro), are in the Add team pick
  (`NWCAA_SCHOOLS`, `crop: 4`: ESPN logos, `NWCAA_PROGRAMS` venues for the
  sports each plays, coaches added by hand), not in the starting league.
  Oklahoma, Oklahoma State and North Texas (`crop: 5`, the owner's ask,
  Dec. 2026) are there the same way, listed in the Southwest Conference.
- Realignment from NWCAA Dynasty (`js/realign.js`, Nov. 2026): the hub's
  Realignment page leaves a plan in IndexedDB `nwcaa-realignment` (read
  when the app loads or comes back into view, never created here); the
  Offseason page shows it (`realignBanner`) with a review where each move,
  join and leave can be unticked (`realignModal`). Only teams in the AAU's
  all-sports conferences move; schools join only if they play this sport
  (`NWCAA_PROGRAMS`), at `JOIN_RATING` (60) with their venue and logo; new
  conferences get their logo; empty ones can be retired. Applied or skipped
  is kept in `league.realign[planId]`.
- Recruiting, the transfer portal and the coaching search (`js/recruiting.js`,
  ported from the owner's MCS Dynasty, Nov. 2026): every team carries
  recruiting classes and transfers (`t.units`; a class adds 35% as freshmen,
  70% as sophomores, all of it after that, and graduates after four). Each
  offseason (`syncRecruiting`) every school signs a class (program prestige,
  coach, last season's record, hotbed states, its current level
  `LEVEL_PULL` so the AAU's Division I to III spread holds, and luck; stars
  by rank), players enter the portal and land at programs that fit, and
  ratings move `REC.pull` toward what the pipeline supports; development
  points (`devPoints`, `DEV_DRIFT`, the coach) are placed on top. The
  commissioner can set a class's stars or send a transfer elsewhere
  (`draft.recruit`). An open job gets a shortlist (`coachShortlist`:
  step-up head coaches, available coaches, unnamed assistants and a
  small-school winner; `hireUnnamed`, pedigree in `coach.seed`, `prestigeOf`).
  Saves from before, and new dynasties, get past classes
  (`backfillRecruiting`, `recruitVersion` 1). The team page shows the roster
  pipeline.
  Every season keeps its recruiting (`season.recruiting`: each class's
  stars, rank and value, and the portal moves with their reasons, saved as
  the season starts): History → Recruiting shows any season's class
  rankings and portal, the top classes by season and the most top-10
  classes, and a team's Program history has a Recruiting card (the owner's
  ask, Nov. 2026).
- The KPI (`kpi` in `js/standings.js`, the owner's ask, Nov. 2026): every
  game is worth -1 to +1 by opponent strength, site and margin
  (`KPI_MARGIN`), averaged. It has a Rankings tab, and Settings can make it
  the selection index (`settings.index` 'kpi', `usesKpi`; `rating()` then
  returns it, the committee keeping its tiers). Otherwise it's a Tier 2
  criterion of the committee (`kpiRank` in `committeeSheet`, the owner's ask).
- Custom conference tournaments (Dec. 2026, the owner's ask): brackets
  built in NWCAA Dynasty's bracket editor (IndexedDB `nwcaa-brackets`, read
  by `js/bracket-library.js`, never created here; schema and resolver in
  `js/custom-bracket.js`, a verbatim copy of the hub's
  `js/bracket-core.js`) show under "Bracket editor" in each conference's
  format pick (Standings → Commissioner, Postseason) when they fit the
  conference. Picking one copies it into `settings.customBrackets`
  (format 'custom:<id>', size fixed to the bracket's teams); the event is
  `kind: 'custom'` (pools, `final`, `flipOf`, `series`), drawn by
  `customBracketView` as pool tables and day columns. A game marked for
  the higher seed's home field (`node.homeField`) is hosted by that school
  in `advanceEvent`; series winners and re-seeded places are resolved by
  `js/custom-bracket.js` (Dec. 2026).

## Before every commit

- `python3 tools/stamp.py`
- `sh tools/check.sh`
- `node tests/logic.test.mjs`
- `python3 tests/ui_test.py` (Playwright; Chromium is preinstalled)
