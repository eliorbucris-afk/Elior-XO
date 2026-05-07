import Anthropic from "@anthropic-ai/sdk";
import express from "express";

const client = new Anthropic();
const app = express();

app.use(express.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  next();
});

const AGENT_ID = "agent_011CaoAkZLPA4uqZQEMg6dNX";
let cachedEnvId = null;

async function ensureEnvironment() {
  if (cachedEnvId) return cachedEnvId;
  const env = await client.beta.environments.create({
    name: "xo-game",
    config: { type: "cloud", networking: { type: "unrestricted" } },
  });
  cachedEnvId = env.id;
  console.log("Created environment:", cachedEnvId);
  return cachedEnvId;
}

app.post("/move", async (req, res) => {
  const { board } = req.body;

  const emptyCells = board
    .map((cell, i) => (cell === null ? i : null))
    .filter((i) => i !== null);

  if (emptyCells.length === 0) {
    return res.status(400).json({ error: "No empty cells" });
  }

  try {
    const environmentId = await ensureEnvironment();

    const session = await client.beta.sessions.create({
      agent: AGENT_ID,
      environment_id: environmentId,
    });

    const boardDisplay = [0, 3, 6]
      .map((row) =>
        [0, 1, 2].map((col) => board[row + col] || "_").join(" | ")
      )
      .join("\n---\n");

    // Stream must open before sending the message
    const stream = await client.beta.sessions.events.stream(session.id);

    await client.beta.sessions.events.send(session.id, {
      events: [
        {
          type: "user.message",
          content: [
            {
              type: "text",
              text:
                `You are playing Tic-Tac-Toe as O against a human (X).\n\n` +
                `Board (indices 0-8, top-left to bottom-right):\n` +
                `${boardDisplay}\n\n` +
                `Available cells: ${emptyCells.join(", ")}\n\n` +
                `Reply with ONE number only — the index of the cell you want to play.`,
            },
          ],
        },
      ],
    });

    let moveText = "";
    for await (const event of stream) {
      if (event.type === "agent.message") {
        for (const block of event.content) {
          if (block.type === "text") moveText += block.text;
        }
      }
      if (
        event.type === "session.status_idle" ||
        event.type === "session.status_terminated"
      ) {
        break;
      }
    }

    // Clean up session in the background
    client.beta.sessions.archive(session.id).catch(() => {});

    const match = moveText.match(/\b([0-8])\b/);
    let move = match ? parseInt(match[1]) : null;

    // Validate the chosen cell is actually empty
    if (move === null || board[move] !== null) {
      move = emptyCells[0];
    }

    console.log(`Agent chose cell ${move} (raw: "${moveText.trim()}")`);
    res.json({ move });
  } catch (err) {
    console.error("Agent error:", err.message);
    // Fallback to first empty cell so the game can continue
    res.json({ move: emptyCells[0], fallback: true });
  }
});

const PORT = 3001;
app.listen(PORT, () =>
  console.log(`XO agent server listening on http://localhost:${PORT}`)
);
