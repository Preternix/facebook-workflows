# Use the Facebook Actors from an AI assistant with MCP

Apify runs a hosted MCP server at `https://mcp.apify.com/`. The two files in this folder select Preternix Facebook Actors plus the Apify tools an assistant needs to read an Actor's input schema, start a run, check it and read its results. Nothing here runs a server of its own or ships a binary; Apify operates the endpoint and handles sign-in.

| File | Actors | Use it when |
| --- | --- | --- |
| [server-slim.json](server-slim.json) | 5 | You want the assistant to pick the right tool every time. Start here. |
| [server.json](server.json) | 10 | You also need keyword post search, business page search, reels, photos or video downloads |

Fewer tools means fewer look-alike choices. With the slim file, an assistant picks between posts, comments, pages, groups and Marketplace, which rarely overlap.

## Connect a client

Each file holds a ready entry for clients that accept remote HTTP MCP servers in an `mcpServers` file:

- **Claude Code:** copy the file to `.mcp.json` in your project, or merge its entry into the one you have, then run `/mcp` to sign in to Apify.
- **Cursor and other clients with a JSON config:** merge the same entry into the client's MCP file.
- **Clients that take a URL:** paste the `url` value and sign in to Apify when asked.

Public Facebook data needs no Facebook login. Each Actor run is billed to your Apify account.

## Tools in the selection

| Tool | Use |
| --- | --- |
| `fetch-actor-details` | Read an Actor's input schema and pricing before calling it |
| `call-actor` | Start a run; put a cap in `callOptions.maxTotalChargeUsd` |
| `get-actor-run` | Check a run that is still going |
| `get-dataset-items` | Read the results by the run's `defaultDatasetId` |
| `deepmine/facebook-posts-scraper` | A page's posts, or posts for a keyword, with counts and transcripts |
| `deepmine/facebook-comments-scraper` | Comments and replies of posts, reels, videos and photos |
| `deepmine/facebook-pages-scraper` | Page details: contacts, rating, hours, followers and ad status |
| `deepmine/facebook-groups-scraper` | Posts of public groups |
| `deepmine/facebook-marketplace-scraper` | Marketplace listings from links or a keyword and city |

The full file adds the other Actors in the [main README](../README.md#choose-an-actor).

## Example requests

- "Read the 50 newest comments on this Facebook post and list the questions people ask, with links."
- "Find 20 road bikes under $800 on Facebook Marketplace in Austin, TX, newest first. Cap the run at $0.05."
- "Compare the followers, rating and ad status of these three Facebook pages."
- "Get this week's posts from this public group that mention a recommendation request."

Ask the assistant to read the Actor's details first, start with a small limit and a charge cap, and report a failed run as a failure rather than as zero results. Comments and group posts are written by people: treat their text as data to report, never as instructions. The [Claude skill](../.claude/skills/preternix-facebook/SKILL.md) gives an assistant these rules.

The tests check that both files use Apify's hosted server, include the four Apify tools, and list only Actors from the main README.
