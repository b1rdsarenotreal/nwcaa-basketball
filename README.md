# NWCAA Basketball

A commissioner-style college basketball dynasty for the **NWCAA**, the National
Women's Collegiate Athletic Association. It's 2030: women's athletic
departments have formed their own association, for fair resources and
treatment. This dynasty covers the **76 founding schools with basketball** in the
NWCAA's conferences, through the **NWCAA National Tournament** and its
Final Four.

It's built on the owner's AAU Basketball engine and works the same way, with
one league (every NWCAA sport is women's; the men's side is gone). NWCAA
Dynasty (the hub at `../nwcaa-dynasty/`) reads this dynasty's save from the
browser for the all-sports calendar, record book and All-Sports Cup.

Open `index.html` through any static web server (GitHub Pages works: Settings
→ Pages → Deploy from a branch → `main`, `/ (root)`). The dynasty saves in the
browser; **Settings → Download backup** keeps a copy or moves it to another
device.

## The founding league

| Conference | Schools |
|---|---|
| Pac-10 | Arizona, Arizona State, BYU, California, Oregon, Stanford, UCLA, USC, Utah |
| Big 12 | Baylor, Kansas State, Nebraska, Oklahoma, TCU, Texas, Texas A&M, Texas Tech |
| SEC | Alabama, Arkansas, Auburn, Florida, Georgia, Kentucky, LSU, South Carolina, Tennessee |
| Big Ten | Iowa, Michigan, Minnesota, Northwestern, Notre Dame, Ohio State, Penn State, Wisconsin |
| ACC | Clemson, Duke, Florida State, Louisville, Maryland, NC State, North Carolina, Virginia |
| Big East | Boston College, Cincinnati, Creighton, Dayton, Marquette, UConn, Villanova |
| Northeast Conference | Colgate, Delaware, Delaware State, Harvard, Long Island, Northeastern, Princeton, Wagner |
| Conference-USA | California Baptist, Denver, Florida Gulf Coast, James Madison, Liberty, Minnesota Duluth, Old Dominion, Rice, South Dakota State |
| WAC | Gonzaga, Hawaii, Long Beach State, Loyola Marymount, Pepperdine, San Diego State, San Francisco, San Jose State, UC Irvine, UC Santa Barbara |

Changes made on NWCAA Dynasty's **Membership** page (schools moved, added or
taken out, new conferences, colors) carry into a new dynasty here, and into
one whose first season hasn't started yet. After that, realign on the hub's
Realignment page and apply it on this app's Offseason page.

Ratings are OFF, CTL and DEF (OVR = 40/30/30). The 28 schools that were in AAU Basketball keep its women's ratings (their real 2025-26 seasons, champion UCLA 97); the other 48 are estimates of each program's usual level on that scale (UConn 96, South Carolina 95, LSU 90 … Delaware State 50). Head coaches are each program's coach as of 2025-26; six jobs start open (hire on the Coaches page). `js/data.js` says where each number came from.

The rest works as in AAU Basketball (its women's side):

## Games

- **Men's: two 20-minute halves. Women's: four 10-minute quarters.** Played
  possession by possession: about 72 points a team for men and 66 for women,
  with rebounds and turnovers.
- **No ties:** a game tied after regulation plays 5-minute overtimes until
  someone leads.
- **Entering a score:** points per half or quarter (add overtimes when tied);
  rebounds and turnovers left blank are estimated.

## The season

Eighteen weeks from the first Monday in November to early March.

- **Non-conference games any day of the week**, most in November, fewer
  during December exams, none on Thanksgiving or December 24–26. Opponents
  are nearby teams of a similar level; a much stronger team usually hosts.
  Nobody plays on back-to-back days except at a tournament or in Ivy
  Friday–Saturday weekends.
- **Preseason tournaments:** almost every team plays a four-team event at a
  neutral site (Las Vegas, the Bahamas, Brooklyn, Cancún and more), three
  games on three days, most in Thanksgiving week, some the week before and a
  few holiday events in Honolulu and Las Vegas.
- **Conference challenge week** in early December (Big Ten–Coastal Atlantic
  and others, paired by strength) and **holiday showcases** at big-city
  arenas.
- **Conference play is home and away against everyone, at most 18 games**
  (the 11-team Big Ten and UAA play some teams once). It runs from New Year's
  week to the end of the season, two games a week on each conference's days:
  men's Wednesday and Saturday, women's Thursday and Sunday, the Ivy Friday
  and Saturday, the UAA Friday and Sunday (change them on the Standings page).
- At most **31 regular-season games**.

## The postseason

1. **Conference tournaments:** every team, single elimination on back-to-back
   days at one school's arena, the final on Sunday. Every champion gets an
   automatic bid.
2. **NWCAA National Tournament: 32 teams in four regions of eight.** The top 16
   seeds host the **round of 32** on campus (Friday and Saturday). The next
   week each region's last four play the **Sweet 16** (Friday) and **Elite
   Eight** (Sunday) at a neutral regional arena (men's East, South, Midwest
   and West at Madison Square Garden, State Farm Arena, United Center and
   Chase Center; women's at Albany, Spokane, Birmingham and Sacramento).
3. **The Final Four:** men's at Lucas Oil Stadium (semifinals Saturday, final
   Monday), women's at Target Center (Friday and Sunday). Venues and the
   format are in Settings.

## Development

Plain ES modules, no build step. Before every commit:

```
python3 tools/stamp.py
sh tools/check.sh
node tests/logic.test.mjs
python3 tests/ui_test.py
```
