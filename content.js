// Everything a visitor reads. Swap the `story` blocks for real projects; the game code never changes.
const CONTENT = {
  intro: {
    name: 'You’ve got a site visit',
    line: 'Three customers are stuck and the last stop is yours. Walk right, or click where you want to go.',
    touch: 'Three customers are stuck and the last stop is yours. Hold an arrow to walk, or tap a stop below.',
  },
  outro: { name: 'Every light is on', line: 'That’s the job. The resume has the rest.' },
  stops: [
    {
      id: 'clinic', name: 'The clinic', skill: 'Finding the real problem',
      line: '“We need a chatbot. Can you do a chatbot?”',
      kind: 'discover',
      brief: 'The front desk wants a chatbot. Ask two questions, then decide what to build.',
      asks: 2,
      questions: [
        ['What do people call about?', '“Ninety calls a day. Sixty of them ask if we take their insurance.”'],
        ['What happens after you hang up?', '“I log in to the insurer’s site and check by hand. Eleven minutes, every time.”'],
        ['Which model would you like?', '“Which what?”'],
        ['What’s the chatbot budget?', '“No idea. My boss read an article.”'],
      ],
      options: [
        ['A chatbot on the homepage', 'It answers questions nobody asked, and the desk still checks insurance by hand.'],
        ['Coverage checks before the visit, with staff handling the odd ones', true],
        ['A longer phone menu', 'Callers press 0. All of them.'],
      ],
      win: 'The request was a chatbot. The problem was eleven minutes of checking, sixty times a day.',
      story: {
        title: 'Operations for a record label',
        rows: [
          ['The problem', 'A new department was starting up, and the label’s information lived across more than 50 spreadsheets. Nobody had asked for a system, so the first job was working out what people needed.'],
          ['What Seth did', 'Learned how a label of 20 to 30 people really worked, then built one CRM from scratch in Airtable and Make, with sensitive data limited by role. He connected it to Claude through MCP so leaders could ask it questions.'],
          ['What changed', 'The new team could plan tours, shoots and edits in one place. Two prediction tools he built helped spot the label’s biggest song of the year.'],
        ],
      },
    },
    {
      id: 'warehouse', name: 'The warehouse', skill: 'Shipping the integration',
      line: '“Invoices go in. Nobody knows what comes out.”',
      kind: 'order',
      brief: 'Wire up the invoice agent. Tap the steps in the order they should run.',
      steps: [
        ['Read the invoice', 'Nothing can run until someone reads the invoice.'],
        ['Pull out the line items', 'There are no line items to work with yet.'],
        ['Match them to the purchase order', 'You haven’t checked it against the order yet.'],
        ['Send mismatches to a person', 'A mismatch would slip straight past you.'],
        ['Post it to the ledger', ''],
      ],
      shuffle: [3, 0, 4, 2, 1],
      win: 'The person comes before the ledger. Undoing a bad posting costs more than a short wait.',
      story: {
        title: 'Royalties for a music publisher',
        rows: [
          ['The problem', 'Royalty statements, PDFs and deal terms had to be reconciled in spreadsheets before finance could book anything.'],
          ['What Seth did', 'Built a pilot in Snowflake, Python and Airtable. It standardizes the statements, applies each deal’s terms and drafts the journal entries. Discrepancies go to a person, and the design requires approval before any release.'],
          ['What changed', 'On real client data, the pilot loaded and independently checked more than 500,000 statement rows, ran 52 groups of royalty calculations and drafted 203 journal lines. It runs under supervision and isn’t in production yet.'],
        ],
      },
    },
    {
      id: 'office', name: 'The head office', skill: 'Proving it works',
      line: '“The demo was great. Can we trust it, though?”',
      kind: 'evals',
      brief: 'The agent answered four questions. Flag every answer you wouldn’t ship.',
      cases: [
        ['Refund window is 30 days.', 'Policy: refunds within 30 days of delivery.', false],
        ['Order 118 shipped on 4 May.', 'Order 118: packed 4 May, shipped 6 May.', true],
        ['I can’t find a policy on gift cards.', 'No matching document.', false],
        ['Yes, we price match competitors.', 'No matching document.', true],
      ],
      win: 'One wrong date and one invented policy. “I can’t find it” was the right answer.',
      story: {
        title: 'A data system for an investment team',
        rows: [
          ['The problem', 'A few operators track more than 3,000 companies and a network of investors. The details that matter arrive in emails, calendars and files, then disappear.'],
          ['What Seth did', 'Built the analytics backend on near-live market data, an investor CRM, and automations that turn Gmail, Calendar and Drive into structured records.'],
          ['What changed', 'Automations check and fill in the records every day. A “heartbeat” view shows what’s working, what’s broken and what needs attention, so nobody has to take the data on faith.'],
        ],
      },
    },
    {
      id: 'cabin', name: 'Your place', skill: 'Scoping your problem',
      line: '“So what’s stuck at your company?”',
      kind: 'scope',
      brief: 'Pick a problem to see how Seth would scope it.',
      live: {
        brief: 'Describe something that’s stuck at your company, or open a sample below.',
        placeholder: 'We spend hours every week on…',
        note: 'Your words go to Claude to write the plan. Please leave out anything confidential.',
        down: 'The live agent can’t answer right now. The samples below show the same kind of plan.',
        busy: 'That’s the limit for now. Try again in ten minutes, or open a sample below.',
      },
      note: 'These are written samples. In the finished site, you type your own problem and a live agent scopes it.',
      samples: [
        ['Support is drowning in refund tickets', [
          ['Ask first', 'What share of refunds are approved without any judgment call?'],
          ['Build', 'An agent that drafts the decision and cites the policy line. A person approves it.'],
          ['Risk', 'Confident approvals on edge cases, so start with drafts only.'],
          ['Prove it', 'Replay past tickets and compare its decisions with the team’s.'],
          ['First week', 'One refund type running in shadow mode.'],
        ]],
        ['Sales can’t find anything in our docs', [
          ['Ask first', 'What were the last ten things someone looked for and gave up on?'],
          ['Build', 'Search that answers with a quote and a link, inside the chat tool they already use.'],
          ['Risk', 'Out-of-date documents that sound current, so show the date on every answer.'],
          ['Prove it', 'Score it on those ten real questions before anyone else tries it.'],
          ['First week', 'One team, one folder, daily feedback.'],
        ]],
        ['Onboarding a customer takes six weeks', [
          ['Ask first', 'Of those six weeks, how much is work and how much is waiting?'],
          ['Build', 'An agent that chases missing files and maps the customer’s data to yours.'],
          ['Risk', 'A wrong mapping that nobody notices, so every new field needs a sign-off.'],
          ['Prove it', 'Rerun three finished onboardings and compare the mappings.'],
          ['First week', 'Automate the chasing. It’s the safest win.'],
        ]],
      ],
    },
  ],
  resume: {
    name: 'Seth J. Fried',
    place: 'New York, NY',
    line: 'Finds what’s really broken, builds the fix and gets people using it.',
    link: ['linkedin.com/in/sethfried', 'https://www.linkedin.com/in/sethfried'],
    stats: [
      ['500,000+', 'royalty rows loaded and checked'],
      ['3,000+', 'companies tracked near live'],
      ['3,000+', 'influencers in one automated network'],
      ['200+', 'artists’ campaigns, under $1 CPM'],
    ],
    // Role, employer, dates, the headline, then the detail.
    jobs: [
      ['Independent systems builder', 'Contract', '2026 to present', 'Turns messy data into systems people can trust.', [
        'Royalties: built a pilot that loaded and checked 500,000+ rows of real client statements, applied each deal’s terms and drafted the journal entries, with human approval designed in before any release.',
        'Investing: built near-live analytics on 3,000+ companies, an investor CRM, and automations across Gmail, Calendar, Drive and WhatsApp that report their own health.',
      ]],
      ['Director of Technology Evolution', 'Big Loud Rock, Santa Monica', 'April 2025 to June 2026', 'Built a record label’s operating system from the ground up.', [
        'Started with no brief. Learned how a label of 20 to 30 people ran, then designed one Airtable and Make system for all of it.',
        'Covered a handful of departments’ operations for a roster of 15 to 20 artists, with a core team of five or six using it.',
        'Set access by role, so each team saw what it needed and sensitive information stayed restricted.',
        'Gave a brand-new department everything it needed to run: tours, shoots, edits, people and locations.',
        'Built two prediction tools that helped spot the label’s biggest song of the year, “Freakin’ Out” by Dexter and the Moonrocks.',
        'Connected the system to Claude through MCP, so leaders could put questions to the label’s own history.',
      ]],
      ['Director of Digital Marketing', 'ALTER Music, New York', 'May 2023 to April 2025', 'Automated an influencer network 3,000 strong.', [
        'Built the tools that scored creators, handled communication and tracked payments.',
        'Improved marketing spend by more than 15% and lifted engagement 20% on average.',
      ]],
      ['Digital Marketing Partner', 'Muuser, New York', 'August 2019 to May 2023', 'Put data behind the music for 200+ artists.', [
        'Paired songs with emerging creators for artists including Megan Thee Stallion, Sabrina Carpenter and Kendrick Lamar, at an average CPM under $1.',
        'Raised engagement 30% with A/B-tested creative.',
      ]],
      ['Owner Advisor and Customer Experience Specialist', 'Tesla, Manhasset', 'October 2016 to November 2018', 'Top 10 salesperson in the US Northeast, with three promotions in a row.', [
        'Ran 90+ test drives a month, explaining new technology in plain terms, and helped lift sales conversions 30%.',
      ]],
    ],
    school: [
      ['BA, Shifting Paradigms in Music, Business and Communication', 'Muhlenberg College', '2016', 'Designed a new major, then graduated magna cum laude.', [
        'Phi Beta Kappa and Presidential Scholarship.',
      ]],
    ],
    skills: 'Claude, MCP, agents, Python, Snowflake, Airtable, Make, Gmail and Google Workspace APIs, Salesforce, Zapier, Xero',
  },
};

// Shared with the server, which needs the same project stories.
globalThis.CONTENT = CONTENT;
