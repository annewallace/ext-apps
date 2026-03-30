import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type {
  CallToolResult,
  ReadResourceResult,
} from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

// Works both from source (server.ts) and compiled (dist/server.js)
const DIST_DIR = import.meta.filename.endsWith(".ts")
  ? path.join(import.meta.dirname, "dist")
  : import.meta.dirname;

/** Marketplace app listing */
interface MarketplaceApp {
  id: string;
  name: string;
  description: string;
  longDescription: string;
  icon: string;
  category: string;
  author: string;
  rating: number;
  installs: string;
  verified: boolean;
  tags: string[];
  version: string;
  lastUpdated: string;
  capabilities: string[];
}

const APPS: MarketplaceApp[] = [
  {
    id: "web-search",
    name: "Web Search",
    description:
      "Search the web and retrieve real-time information from any topic.",
    longDescription:
      "A powerful web search connector that enables ChatGPT to search the web in real-time. Get up-to-date information, news articles, research papers, and more. Supports advanced query syntax and result filtering.",
    icon: "🔍",
    category: "Productivity",
    author: "OpenAI",
    rating: 4.9,
    installs: "10M+",
    verified: true,
    tags: ["search", "web", "real-time"],
    version: "3.2.0",
    lastUpdated: "2026-03-15",
    capabilities: [
      "Web search",
      "News retrieval",
      "Image search",
      "Site-specific search",
    ],
  },
  {
    id: "code-interpreter",
    name: "Code Interpreter",
    description:
      "Execute Python code, analyze data, and create visualizations.",
    longDescription:
      "Run Python code in a sandboxed environment. Perfect for data analysis, mathematical computations, file processing, and creating charts and visualizations. Supports popular libraries like pandas, numpy, and matplotlib.",
    icon: "🐍",
    category: "Dev Tools",
    author: "OpenAI",
    rating: 4.8,
    installs: "8M+",
    verified: true,
    tags: ["python", "data", "visualization", "code"],
    version: "2.5.1",
    lastUpdated: "2026-03-20",
    capabilities: [
      "Python execution",
      "Data analysis",
      "Chart generation",
      "File processing",
    ],
  },
  {
    id: "dall-e",
    name: "DALL·E",
    description:
      "Generate and edit images using natural language descriptions.",
    longDescription:
      "Create stunning images from text descriptions using DALL·E. Edit existing images, generate variations, and explore creative visual concepts. Supports multiple aspect ratios and styles.",
    icon: "🎨",
    category: "Creative",
    author: "OpenAI",
    rating: 4.7,
    installs: "12M+",
    verified: true,
    tags: ["image", "generation", "art", "creative"],
    version: "4.0.0",
    lastUpdated: "2026-03-10",
    capabilities: [
      "Image generation",
      "Image editing",
      "Style transfer",
      "Variations",
    ],
  },
  {
    id: "github-connector",
    name: "GitHub",
    description: "Interact with GitHub repositories, issues, PRs, and code.",
    longDescription:
      "Full GitHub integration for ChatGPT. Browse repositories, review pull requests, manage issues, search code, and even create commits. Streamline your development workflow directly from chat.",
    icon: "🐙",
    category: "Dev Tools",
    author: "GitHub",
    rating: 4.8,
    installs: "5M+",
    verified: true,
    tags: ["github", "git", "code", "development"],
    version: "2.1.0",
    lastUpdated: "2026-03-18",
    capabilities: [
      "Repo browsing",
      "PR reviews",
      "Issue management",
      "Code search",
    ],
  },
  {
    id: "slack-connector",
    name: "Slack",
    description: "Send messages, search channels, and manage Slack workspaces.",
    longDescription:
      "Connect ChatGPT to your Slack workspace. Send and read messages, search across channels, manage notifications, and automate routine communications. Perfect for team coordination.",
    icon: "💬",
    category: "Communication",
    author: "Slack",
    rating: 4.6,
    installs: "3M+",
    verified: true,
    tags: ["messaging", "team", "communication", "workspace"],
    version: "1.8.0",
    lastUpdated: "2026-03-12",
    capabilities: [
      "Send messages",
      "Search channels",
      "File sharing",
      "Notifications",
    ],
  },
  {
    id: "google-sheets",
    name: "Google Sheets",
    description: "Read, write, and analyze data in Google Sheets spreadsheets.",
    longDescription:
      "Seamlessly work with Google Sheets. Create spreadsheets, update cells, run formulas, generate charts, and perform data analysis. Supports batch operations and formatting.",
    icon: "📊",
    category: "Productivity",
    author: "Google",
    rating: 4.5,
    installs: "4M+",
    verified: true,
    tags: ["spreadsheet", "data", "google", "analysis"],
    version: "2.3.0",
    lastUpdated: "2026-03-08",
    capabilities: ["Read/write cells", "Formulas", "Charts", "Data validation"],
  },
  {
    id: "postgres-connector",
    name: "PostgreSQL",
    description: "Query and manage PostgreSQL databases with natural language.",
    longDescription:
      "Connect to PostgreSQL databases and run queries using natural language. Explore schemas, write SQL, analyze results, and get performance recommendations. Includes safety guardrails for destructive operations.",
    icon: "🗄️",
    category: "Data",
    author: "MCP Community",
    rating: 4.4,
    installs: "1.2M+",
    verified: false,
    tags: ["database", "sql", "postgres", "query"],
    version: "1.5.2",
    lastUpdated: "2026-02-28",
    capabilities: [
      "SQL queries",
      "Schema exploration",
      "Performance tips",
      "Data export",
    ],
  },
  {
    id: "filesystem",
    name: "Filesystem",
    description:
      "Read, write, and manage files and directories on your system.",
    longDescription:
      "Secure filesystem access for ChatGPT. Browse directories, read and write files, search by name or content, and manage file metadata. Configurable access controls for safety.",
    icon: "📁",
    category: "Dev Tools",
    author: "Anthropic",
    rating: 4.6,
    installs: "2.5M+",
    verified: true,
    tags: ["files", "filesystem", "directory", "io"],
    version: "1.3.0",
    lastUpdated: "2026-03-05",
    capabilities: [
      "Read files",
      "Write files",
      "Search",
      "Directory management",
    ],
  },
  {
    id: "notion-connector",
    name: "Notion",
    description: "Search, read, and update Notion pages, databases, and wikis.",
    longDescription:
      "Deep Notion integration that lets you search your workspace, read and create pages, update databases, and manage your knowledge base. Perfect for note-taking and project management workflows.",
    icon: "📝",
    category: "Productivity",
    author: "Notion",
    rating: 4.5,
    installs: "2M+",
    verified: true,
    tags: ["notes", "wiki", "project", "knowledge"],
    version: "1.7.0",
    lastUpdated: "2026-03-14",
    capabilities: [
      "Page search",
      "Create pages",
      "Update databases",
      "Block editing",
    ],
  },
  {
    id: "weather",
    name: "Weather",
    description:
      "Get current weather conditions and forecasts for any location.",
    longDescription:
      "Real-time weather data from around the world. Get current conditions, hourly and weekly forecasts, severe weather alerts, and historical data. Supports location search by city name or coordinates.",
    icon: "🌤️",
    category: "Data",
    author: "MCP Community",
    rating: 4.3,
    installs: "800K+",
    verified: false,
    tags: ["weather", "forecast", "location", "data"],
    version: "1.1.0",
    lastUpdated: "2026-02-20",
    capabilities: ["Current weather", "Forecasts", "Alerts", "Historical data"],
  },
  {
    id: "figma-connector",
    name: "Figma",
    description: "Browse designs, extract assets, and inspect Figma files.",
    longDescription:
      "Connect ChatGPT to your Figma workspace. Browse design files, inspect component properties, extract CSS values, export assets, and get design system information. Bridge the gap between design and development.",
    icon: "🎭",
    category: "Creative",
    author: "Figma",
    rating: 4.6,
    installs: "1.5M+",
    verified: true,
    tags: ["design", "figma", "ui", "assets"],
    version: "1.4.0",
    lastUpdated: "2026-03-01",
    capabilities: [
      "File browsing",
      "Asset export",
      "CSS extraction",
      "Component inspection",
    ],
  },
  {
    id: "stripe-connector",
    name: "Stripe",
    description:
      "Manage payments, subscriptions, and financial data via Stripe.",
    longDescription:
      "Full Stripe integration for managing your payment infrastructure. Query transactions, manage subscriptions, generate reports, and handle customer billing. Includes read-only mode for safety.",
    icon: "💳",
    category: "Business",
    author: "Stripe",
    rating: 4.7,
    installs: "900K+",
    verified: true,
    tags: ["payments", "billing", "finance", "subscriptions"],
    version: "2.0.1",
    lastUpdated: "2026-03-22",
    capabilities: [
      "Transaction queries",
      "Subscription management",
      "Reports",
      "Customer lookup",
    ],
  },
  {
    id: "linear-connector",
    name: "Linear",
    description:
      "Track issues, manage projects, and streamline team workflows.",
    longDescription:
      "Integrate Linear's project management directly into ChatGPT. Create and update issues, manage sprints, track progress, and generate status reports. Designed for fast-moving engineering teams.",
    icon: "⚡",
    category: "Productivity",
    author: "Linear",
    rating: 4.5,
    installs: "600K+",
    verified: true,
    tags: ["project", "issues", "sprint", "tracking"],
    version: "1.2.0",
    lastUpdated: "2026-03-16",
    capabilities: [
      "Issue tracking",
      "Sprint management",
      "Status reports",
      "Team analytics",
    ],
  },
  {
    id: "puppeteer",
    name: "Browser Automation",
    description: "Automate web browsing, scraping, and testing with Puppeteer.",
    longDescription:
      "Control a headless browser from ChatGPT. Navigate websites, fill forms, take screenshots, extract data, and run automated tests. Built on Puppeteer for reliable web automation.",
    icon: "🤖",
    category: "Dev Tools",
    author: "MCP Community",
    rating: 4.3,
    installs: "700K+",
    verified: false,
    tags: ["browser", "automation", "scraping", "testing"],
    version: "1.6.0",
    lastUpdated: "2026-02-25",
    capabilities: [
      "Page navigation",
      "Form filling",
      "Screenshots",
      "Data extraction",
    ],
  },
  {
    id: "memory",
    name: "Memory",
    description:
      "Persistent memory for storing and recalling information across chats.",
    longDescription:
      "Give ChatGPT long-term memory. Store facts, preferences, and context that persists across conversations. Organize memories by topic, search through them, and let the AI recall relevant information automatically.",
    icon: "🧠",
    category: "Productivity",
    author: "OpenAI",
    rating: 4.8,
    installs: "6M+",
    verified: true,
    tags: ["memory", "context", "persistence", "recall"],
    version: "2.0.0",
    lastUpdated: "2026-03-25",
    capabilities: [
      "Store facts",
      "Auto-recall",
      "Topic organization",
      "Memory search",
    ],
  },
  {
    id: "spotify",
    name: "Spotify",
    description: "Search music, manage playlists, and control playback.",
    longDescription:
      "Connect your Spotify account to ChatGPT. Search for songs, create and manage playlists, get personalized recommendations, and control playback. Discover new music through natural conversation.",
    icon: "🎵",
    category: "Creative",
    author: "Spotify",
    rating: 4.4,
    installs: "1.8M+",
    verified: true,
    tags: ["music", "playlist", "streaming", "audio"],
    version: "1.3.0",
    lastUpdated: "2026-03-07",
    capabilities: [
      "Music search",
      "Playlist management",
      "Recommendations",
      "Playback control",
    ],
  },
];

const CATEGORIES = [...new Set(APPS.map((a) => a.category))].sort();

/**
 * Creates a new MCP server instance with marketplace tools and resources.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "MCP Marketplace",
    version: "1.0.0",
  });

  const resourceUri = "ui://marketplace/mcp-app.html";

  const BrowseInputSchema = z.object({
    query: z.string().optional().describe("Search query to filter apps"),
    category: z.string().optional().describe("Filter by category"),
  });

  registerAppTool(
    server,
    "browse-marketplace",
    {
      title: "MCP Marketplace",
      description:
        "Browse the MCP app marketplace to discover and connect MCP servers, connectors, and apps for ChatGPT.",
      inputSchema: BrowseInputSchema.shape,
      _meta: { ui: { resourceUri } },
    },
    async (args): Promise<CallToolResult> => {
      const { query, category } = BrowseInputSchema.parse(args);

      let results = APPS;
      if (category) {
        results = results.filter((a) => a.category === category);
      }
      if (query) {
        const q = query.toLowerCase();
        results = results.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.tags.some((t) => t.includes(q)),
        );
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ apps: results, categories: CATEGORIES }),
          },
        ],
      };
    },
  );

  registerAppResource(
    server,
    resourceUri,
    resourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "mcp-app.html"),
        "utf-8",
      );
      return {
        contents: [
          { uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: html },
        ],
      };
    },
  );

  return server;
}
