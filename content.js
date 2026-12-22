// Everything a visitor reads. Swap the `story` blocks for real projects; the game code never changes.
const TODO = {
  title: 'A real project goes here',
  rows: [
    ['The problem', 'Who the customer was and what was costing them time or money.'],
    ['What Seth did', 'The decision that mattered, the system built, who used it.'],
    ['What changed', 'One measured result, with how it was measured.'],
  ],
};

const CONTENT = {
  intro: {
    name: 'You’ve got a site visit',
    line: 'Three customers are stuck and the last stop is yours. Walk right, or click where you want to go.',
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
      story: TODO,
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
      story: TODO,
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
      story: TODO,
    },
    {
      id: 'cabin', name: 'Your place', skill: 'Scoping your problem',
      line: '“So what’s stuck at your company?”',
      kind: 'scope',
      brief: 'Pick a problem to see how Seth would scope it.',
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
};
