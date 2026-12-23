# Site visit

An interactive resume, played as a small pixel-art game. Walk through the snow, visit customers who are stuck, solve a short puzzle at each stop and turn the lights on.

## Run it

```bash
npm install
npm run dev
```

Set `ANTHROPIC_API_KEY` to turn on the live agent. Without it, the last stop shows written samples.

## The live agent

At the last stop, a visitor describes something stuck at their company. Claude either asks one follow-up question or returns a five-part plan.

- **It can't invent experience.** Claude only picks the id of the closest project. The page shows that project's text from `content.js`, and the server throws away any plan that mentions Seth.
- **Replies are validated.** Structured output has to match a schema. Refusals, cut-off replies and API errors all fall back to the written samples.
- **Spending is bounded.** Input and output are capped, and visitors are rate limited per server instance. Set a firewall rate limit in Vercel and a spend limit in the Claude Console as the firm caps.
- **Visitor text isn't logged.** The server records only timing and token counts.

`npm test` runs the server against a stand-in API, free. `npm run evals` checks real answers and costs a few cents.

## Files

- `content.js`: every stop, puzzle and project story
- `game.js`: the scene, snow, movement and puzzles
- `api/scope.js`: the live agent
- `evals/run.mjs`: checks on real answers, including attempts to make it invent experience
- `style.css`, `index.html`: the page
