import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUTPUT_PATH = path.join(DATA_DIR, "github.json");

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const QUERY = `
  query ProfileData($login: String!) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

function computeStreaks(days) {
  if (!days.length) {
    return {
      longestStreak: { count: 0, start: null, end: null },
      currentStreak: { count: 0, start: null, end: null },
    };
  }

  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount >= longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: allow today (last day) to be 0 if yesterday ended a streak
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].count === 0) {
    idx -= 1;
  }
  let curCount = 0;
  let curEnd = null;
  let curStart = null;
  while (idx >= 0 && days[idx].count > 0) {
    if (curCount === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curCount += 1;
    idx -= 1;
  }

  return {
    longestStreak: longest,
    currentStreak: { count: curCount, start: curStart, end: curEnd },
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN provided; skipping GitHub GraphQL fetch.");
    process.exit(0);
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  const username = config.username;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-cards-fetcher",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL request failed (${res.status}): ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user '${username}' not found.`);
  }

  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;
  const weeks = calendar.weeks.map((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );
  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);

  let totalStars = 0;
  const langTotals = new Map();

  for (const repo of user.repositories.nodes) {
    totalStars += repo.stargazerCount || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = langTotals.get(name) || {
        name,
        color: edge.node.color || "#E1141A",
        size: 0,
      };
      prev.size += edge.size || 0;
      langTotals.set(name, prev);
    }
  }

  const totalLangBytes = [...langTotals.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      ...l,
      percent: totalLangBytes > 0 ? (l.size / totalLangBytes) * 100 : 0,
    }));

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    name: user.name || config.shortName,
    followers: user.followers.totalCount,
    stats: {
      commits: contrib.totalCommitContributions,
      prs: contrib.totalPullRequestContributions,
      issues: contrib.totalIssueContributions,
      stars: totalStars,
      repos: user.repositories.totalCount,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions,
      weeks,
      ...streaks,
    },
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(
    `Saved GitHub data for ${user.login} to ${path.relative(ROOT, OUTPUT_PATH)} (${calendar.totalContributions} contributions, ${languages.length} languages).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
