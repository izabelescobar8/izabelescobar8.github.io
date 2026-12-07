/* ==========================================================================
   HEADLINE MACHINE DATASET — "Midterm Aftermath Edition" (Nov. 4–11, 2026)
   --------------------------------------------------------------------------
   Every headline below is a real, published story. The "headline" field is
   the outlet's headline or a close paraphrase; "summary" sticks to facts in
   the linked story. ONLY the "consequence" field is fiction (it's the joke).

   To add or swap a headline: copy one object, fill in every field from the
   published story, and keep "tags" to the list in TAG_LABELS below.
   "effects" nudges the politician's meters (cred = credibility,
   pop = popularity, media = media attention). Keep each value between -15
   and +15.
   ========================================================================== */

window.TAG_LABELS = {
  nebraska:    { label: 'Nebraska politics', icon: '🌽' },
  election:    { label: 'midterm results',   icon: '🗳️' },
  congress:    { label: 'Congress drama',    icon: '🏛️' },
  whitehouse:  { label: 'the White House',   icon: '🦅' },
  immigration: { label: 'immigration',       icon: '🛂' },
  tv:          { label: 'TV moments',        icon: '📺' },
  socialmedia: { label: 'social media posts', icon: '📱' },
  scandal:     { label: 'scandal',           icon: '🔥' }
};

window.HEADLINES = [
  {
    id: 'ricketts-osborn',
    headline: 'Pete Ricketts defeats Dan Osborn in bitter Nebraska Senate race',
    politicians: 'Sen. Pete Ricketts (R-Neb.) and independent Dan Osborn',
    date: 'Nov. 4, 2026',
    outlet: 'Nebraska Examiner',
    url: 'https://nebraskaexaminer.com/2026/11/04/pete-ricketts-claims-victory-over-dan-osborn-in-us-senate-race-still-being-counted-tuesday-night/',
    summary: 'Republican Sen. Pete Ricketts won reelection over independent Dan Osborn. The AP called the race early Wednesday, with unofficial returns showing Ricketts at about 50% to Osborn\'s 44%. Osborn, who came within seven points of Sen. Deb Fischer in 2024, had pledged not to caucus with either party.',
    consequence: 'Your candidate announces they will also caucus with no one, including their own staff. Strategy meetings now happen in separate booths at a Lincoln diner.',
    tags: ['nebraska', 'election'],
    effects: { cred: 5, pop: 5, media: 5 }
  },
  {
    id: 'dems-win-congress',
    headline: 'Democrats win Congress as Trump, Republicans confront midterm losses',
    politicians: 'President Donald Trump; House and Senate Republicans and Democrats',
    date: 'Nov. 4, 2026',
    outlet: 'The Washington Post',
    url: 'https://www.washingtonpost.com/politics/2026/11/04/election-2026-live-updates-democrats-take-control-house-senate-trump-distances-himself-historic-losses/',
    summary: 'Democrats won control of both the House and the Senate in the Nov. 3 midterm elections, flipping Congress two years into Trump\'s second term.',
    consequence: 'Your candidate rebrands as "the original wave." A surf shop in Kearney files a trademark complaint.',
    tags: ['election', 'congress'],
    effects: { cred: 0, pop: 10, media: 5 }
  },
  {
    id: 'johnson-steps-back',
    headline: 'Speaker Johnson won\'t seek reelection as House Republican leader after party\'s midterm losses',
    politicians: 'House Speaker Mike Johnson (R-La.)',
    date: 'Nov. 4, 2026',
    outlet: 'Associated Press (via WFTV)',
    url: 'https://www.wftv.com/news/politics/speaker-johnson-wont/6TBW2BPB3U56THKO32RJKDL2JA/',
    summary: 'Johnson will not run for the top House Republican job in the new Congress, two people familiar with his decision told the AP. Reps. Steve Scalise and Jim Jordan launched bids for the post, and Democrats plan to nominate Hakeem Jeffries for speaker.',
    consequence: 'Your candidate finds a speaker-shaped hole in their calendar and fills it with karaoke night. The gavel is now a microphone.',
    tags: ['congress'],
    effects: { cred: 0, pop: 0, media: 5 }
  },
  {
    id: 'miller-chief',
    headline: 'President Trump names Stephen Miller as 33rd White House chief of staff',
    politicians: 'President Donald Trump, Stephen Miller and Susie Wiles',
    date: 'Nov. 6, 2026',
    outlet: 'The White House',
    url: 'https://www.whitehouse.gov/releases/2026/11/president-trump-names-stephen-miller-as-33rd-white-house-chief-of-staff/',
    summary: 'Days after the midterm losses, Trump promoted deputy chief of staff Stephen Miller, the architect of his immigration agenda, to chief of staff. Susie Wiles, the first woman to hold the job, moved to Trump\'s political operation. Miller started Monday, Nov. 9.',
    consequence: 'Your candidate promotes their intern to chief of staff. The intern immediately mutes the office group chat.',
    tags: ['whitehouse', 'immigration'],
    effects: { cred: 0, pop: -5, media: 10 }
  },
  {
    id: 'doj-probe',
    headline: 'Trump asks DOJ to probe Democrats over alleged "threats"; AG Blanche says there "could be" investigations',
    politicians: 'President Donald Trump and Attorney General Todd Blanche',
    date: 'Nov. 7–8, 2026',
    outlet: 'ABC News',
    url: 'https://abcnews.com/Politics/live-updates/midterm-elections-live-updates/?id=137782085',
    summary: 'Trump claimed, without evidence, that Democratic leaders sent "threatening" letters to Republicans and directed the Justice Department to look into it. On CNN\'s "State of the Union," Blanche said there "could be" investigations, depending on what was said.',
    consequence: 'Your candidate files a formal complaint against a strongly worded fortune cookie. The cookie has retained counsel.',
    tags: ['whitehouse', 'congress'],
    effects: { cred: -10, pop: 0, media: 10 }
  },
  {
    id: 'giant-step-back',
    headline: 'Trump calls midterm results a "giant step back" for the U.S.',
    politicians: 'President Donald Trump',
    date: 'Nov. 8, 2026',
    outlet: 'ABC News',
    url: 'https://abcnews.com/Politics/live-updates/midterm-elections-live-updates/?id=137782085',
    summary: 'In a Sunday social media post, Trump called the midterm results a "giant step back in History" and blamed them for a one-day stock market sell-off that he said cost about $3 trillion.',
    consequence: 'Your candidate now moonwalks offstage after every speech. Local podiatrists report record bookings.',
    tags: ['whitehouse', 'socialmedia'],
    effects: { cred: 0, pop: -5, media: 10 }
  },
  {
    id: 'too-tough',
    headline: 'Trump says his deportation policy "might have been too tough" for voters in the election',
    politicians: 'President Donald Trump',
    date: 'Nov. 9, 2026',
    outlet: 'Associated Press (via MPR News)',
    url: 'https://www.mprnews.org/story/2026/11/09/trump-says-his-deportation-policy-might-have-been-too-tough-for-voters-in-the-election',
    summary: 'In a "60 Minutes" interview recorded after the midterms, Trump said immigration both helped and hurt Republicans and that his deportation push "might be too tough." He floated a deal for long-time workers without specifics, then later told C-SPAN the policies would not change.',
    consequence: 'Your candidate admits their ads were "maybe a little too loud." Every ad is now whispered. Nobody can hear them.',
    tags: ['whitehouse', 'immigration', 'tv'],
    effects: { cred: 5, pop: 0, media: 10 }
  },
  {
    id: 'questions-results',
    headline: 'Trump questions the midterm election results',
    politicians: 'President Donald Trump',
    date: 'Nov. 9, 2026',
    outlet: 'Yahoo News',
    url: 'https://www.yahoo.com/news/politics/live/midterms-2026-latest-updates-trump-questions-election-results-mississippi-and-alaska-senate-races-still-too-close-to-call-massie-introduces-articles-of-impeachment-against-hegseth-193036197.html',
    summary: 'On Truth Social, Trump asked whether anybody believed the "Election" was honest and blamed voting machines, offering no evidence. On election night he had told The New York Times he was "absolutely willing" to accept the results. Election officials said voting was largely routine.',
    consequence: 'Your candidate demands a recount of their own birthday candles. The cake is certified at 47.',
    tags: ['whitehouse', 'socialmedia', 'election'],
    effects: { cred: -10, pop: 0, media: 15 }
  },
  {
    id: 'dana-white',
    headline: 'Trump on offering UFC\'s Dana White press secretary role: "I was kidding"',
    politicians: 'President Donald Trump and UFC CEO Dana White',
    date: 'Nov. 9, 2026',
    outlet: 'Fox News',
    url: 'https://www.foxnews.com/politics/dana-white-takes-questions-podium-during-white-house-briefing-trump',
    summary: 'After pitching Dana White for White House press secretary on Truth Social, Trump brought the UFC boss to a briefing and said he was "sort of kidding." White told reporters, "I have zero political aspirations."',
    consequence: 'Your candidate hires a pro wrestler as spokesperson. Every press briefing now ends with a folding chair.',
    tags: ['whitehouse', 'tv'],
    effects: { cred: -5, pop: 0, media: 15 }
  },
  {
    id: 'boebert-laubacher',
    headline: 'Eileen Laubacher claims victory over Lauren Boebert in close race',
    politicians: 'Rep. Lauren Boebert (R-Colo.) and Democrat Eileen Laubacher',
    date: 'Nov. 9, 2026',
    outlet: 'Colorado Politics',
    url: 'https://www.coloradopolitics.com/2026/11/09/lauren-boebert-eileen-laubacher-claims-victory-election-results/',
    summary: 'Democrat Eileen Laubacher, a retired Navy rear admiral, declared victory over Boebert in Colorado\'s 4th District, leading 48.8% to 47.9% with about 98% of votes counted. Boebert had not conceded, and the AP had not called the race as of Nov. 10.',
    consequence: 'Your candidate declares victory in a Monopoly game that is still going. Nobody has passed Go.',
    tags: ['election', 'congress'],
    effects: { cred: 0, pop: 0, media: 5 }
  },
  {
    id: 'hegseth-referred',
    headline: 'House opts to stall Hegseth impeachment vote, sending resolution to Judiciary Committee',
    politicians: 'Defense Secretary Pete Hegseth and Rep. Thomas Massie (R-Ky.)',
    date: 'Nov. 10, 2026',
    outlet: 'Breaking Defense',
    url: 'https://breakingdefense.com/2026/11/house-opts-to-stall-hegseth-impeachment-vote-sending-resolution-to-judiciary-committee/',
    summary: 'The House voted 211-204 to send Massie\'s eight articles of impeachment against Hegseth to the Judiciary Committee, which isn\'t required to act, effectively stalling the effort for the rest of this Congress. The articles cited war powers violations tied to Iran, drug-boat strikes and more. Hegseth called the charges a "political spectacle."',
    consequence: 'Your candidate refers every hard question "to committee." The committee is a golden retriever named Gavel.',
    tags: ['congress', 'scandal'],
    effects: { cred: -5, pop: 0, media: 10 }
  },
  {
    id: 'thune-kept',
    headline: 'Senate Republicans vote to keep Thune as leader after steep election losses',
    politicians: 'Sen. John Thune (R-S.D.) and Sen. Ron Johnson (R-Wis.)',
    date: 'Nov. 10, 2026',
    outlet: 'Gray News (via WECT)',
    url: 'https://www.wect.com/2026/11/10/senate-republicans-vote-keep-thune-leader-after-steep-election-losses/',
    summary: 'Senate Republicans reelected John Thune as their leader after losing the majority. An effort led by Sen. Ron Johnson to delay the leadership vote failed 31-15, and Johnson walked out as voting began.',
    consequence: 'Your candidate holds a leadership vote for their fantasy football league and loses 31-15 to a guy named Doug.',
    tags: ['congress'],
    effects: { cred: 5, pop: 0, media: 0 }
  },
  {
    id: 'colom-flips',
    headline: 'Mississippi US Senate seat flips as Scott Colom tops incumbent Cindy Hyde-Smith',
    politicians: 'Democrat Scott Colom and Sen. Cindy Hyde-Smith (R-Miss.)',
    date: 'Nov. 11, 2026',
    outlet: 'FOX Local',
    url: 'https://www.fox5atlanta.com/news/scott-colom-wins-senate-mississippi',
    summary: 'More than a week after Election Day, Democrat Scott Colom defeated Hyde-Smith by 4,669 votes, becoming Mississippi\'s first Black senator since Reconstruction. Colom campaigned on lowering costs, protecting hospitals and creating jobs.',
    consequence: 'Your candidate opens every speech with "Costs, hospitals, jobs!" and then forgets the rest. Polls say that\'s fine.',
    tags: ['election'],
    effects: { cred: 5, pop: 10, media: 0 }
  }
];

/* Spin Doctor events: each one is tied to a real headline above (ref).
   The questions restate facts from that story. The answer options are the
   satire; "fx" is how each answer moves the meters. */
window.SPIN_EVENTS = [
  {
    ref: 'questions-results',
    question: 'The president posted that the midterms may not have been honest and blamed voting machines. Do you agree?',
    answers: [
      { kind: 'honest', label: 'Fact-Based', text: 'Election officials say voting went smoothly, and no evidence has been shown. I accept the results.', fx: { cred: 20, pop: 5, media: 0 }, react: 'Fact-checkers nod. Somewhere, a civics teacher sheds a single tear of joy.' },
      { kind: 'dodge', label: 'The Dodge', text: 'What I\'ll say is... wow, look at the size of this microphone!', fx: { cred: -10, pop: 0, media: 5 }, react: 'Reporters write "did not answer" in their notebooks. In bold.' },
      { kind: 'false', label: 'Tinfoil Hat', text: 'Obviously the machines are run by a secret flock of pigeons.', fx: { cred: -30, pop: -5, media: 25 }, react: 'Clips go viral. So does the fact-check. Your credibility leaves the building.' },
      { kind: 'circus', label: 'Media Circus', text: 'I\'m launching a recount of my own popularity, live on my podcast, tonight.', fx: { cred: -5, pop: 5, media: 20 }, react: 'Cable news cuts in live. Nobody learns anything, but the ratings are great.' }
    ]
  },
  {
    ref: 'hegseth-referred',
    question: 'The House voted 211-204 to send the Hegseth impeachment articles to committee. Was that the right call?',
    answers: [
      { kind: 'honest', label: 'Fact-Based', text: 'It went to Judiciary, which can take it up but doesn\'t have to. Voters deserve a public look at the war-powers questions.', fx: { cred: 20, pop: 5, media: 0 }, react: 'A rare accurate summary of House procedure. C-SPAN viewers applaud quietly.' },
      { kind: 'dodge', label: 'The Dodge', text: 'Committees are a beautiful part of our democracy. Next question!', fx: { cred: -5, pop: 0, media: 5 }, react: 'The press corps groans in perfect harmony.' },
      { kind: 'false', label: 'Making Stuff Up', text: 'Actually, the House impeached him AND made him a Supreme Court justice.', fx: { cred: -30, pop: -5, media: 20 }, react: 'Every fact-checker in America drops their coffee at once.' },
      { kind: 'circus', label: 'Media Circus', text: 'I challenge every member of Congress to a push-up contest. Winner decides.', fx: { cred: -5, pop: 10, media: 20 }, react: 'Three congressmen accept. One pulls a hamstring on live TV.' }
    ]
  },
  {
    ref: 'too-tough',
    question: 'The president told "60 Minutes" his deportation policy might have been too tough. Where do you stand?',
    answers: [
      { kind: 'honest', label: 'Fact-Based', text: 'He said that, then told C-SPAN the policy won\'t change. My plan: a secure border and a clear legal path for long-time workers.', fx: { cred: 20, pop: 10, media: 0 }, react: 'An actual policy answer! Pundits are briefly speechless.' },
      { kind: 'dodge', label: 'The Dodge', text: 'Immigration is a topic. I am a candidate. Thank you.', fx: { cred: -10, pop: 0, media: 0 }, react: 'Technically all true. Completely useless.' },
      { kind: 'false', label: 'Making Stuff Up', text: 'He actually said it was too soft. I watched it on mute.', fx: { cred: -25, pop: 0, media: 15 }, react: 'CBS posts the transcript within minutes. Ouch.' },
      { kind: 'circus', label: 'Media Circus', text: 'I\'ll answer right after this word from my sponsor, Patriot Brand Energy Drink.', fx: { cred: -10, pop: 0, media: 20 }, react: 'Sales of an energy drink that doesn\'t exist somehow go up.' }
    ]
  },
  {
    ref: 'dana-white',
    question: 'The president offered UFC CEO Dana White the press secretary job, then said he was kidding. Would you hire a celebrity spokesperson?',
    answers: [
      { kind: 'honest', label: 'Fact-Based', text: 'Trump called it a joke and White says he has zero political aspirations. I\'ll hire someone who answers your questions straight.', fx: { cred: 20, pop: 5, media: 0 }, react: 'Reporters are stunned to hear "answer your questions" from a podium.' },
      { kind: 'dodge', label: 'The Dodge', text: 'Is that a camera? Hi, Mom!', fx: { cred: -5, pop: 0, media: 5 }, react: 'Mom waves back. The question goes unanswered.' },
      { kind: 'false', label: 'Making Stuff Up', text: 'Dana White already took the job and I\'m his deputy.', fx: { cred: -25, pop: 0, media: 20 }, react: 'UFC\'s PR team responds with a single eye-roll emoji.' },
      { kind: 'circus', label: 'Media Circus', text: 'Hire? I\'ll FIGHT for that job. Octagon. Saturday. Pay-per-view.', fx: { cred: -5, pop: 10, media: 25 }, react: 'Tickets sell out. Your campaign treasurer is very confused.' }
    ]
  }
];
