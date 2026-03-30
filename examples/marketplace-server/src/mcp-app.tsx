/**
 * MCP Marketplace – a demo app store for discovering MCP connectors and apps.
 */
import type { App, McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import { useApp } from "@modelcontextprotocol/ext-apps/react";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import styles from "./mcp-app.module.css";

/* ---------- Types ---------- */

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

interface MarketplaceData {
  apps: MarketplaceApp[];
  categories: string[];
}

/* ---------- Demo data for standalone mode ---------- */

const DEMO_APPS: MarketplaceApp[] = [
  {
    id: "web-search",
    name: "Web Search",
    description:
      "Search the web and retrieve real-time information from any topic.",
    longDescription:
      "A powerful web search connector that enables ChatGPT to search the web in real-time. Get up-to-date information, news articles, research papers, and more. Supports advanced query syntax and result filtering.",
    icon: "\u{1F50D}",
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
    icon: "\u{1F40D}",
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
    name: "DALL\u00B7E",
    description:
      "Generate and edit images using natural language descriptions.",
    longDescription:
      "Create stunning images from text descriptions using DALL\u00B7E. Edit existing images, generate variations, and explore creative visual concepts. Supports multiple aspect ratios and styles.",
    icon: "\u{1F3A8}",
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
    icon: "\u{1F419}",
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
    icon: "\u{1F4AC}",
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
    icon: "\u{1F4CA}",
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
    icon: "\u{1F5C4}\uFE0F",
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
    icon: "\u{1F4C1}",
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
    icon: "\u{1F4DD}",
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
    icon: "\u{1F324}\uFE0F",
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
    icon: "\u{1F3AD}",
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
    icon: "\u{1F4B3}",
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
    icon: "\u26A1",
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
    icon: "\u{1F916}",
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
    icon: "\u{1F9E0}",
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
    icon: "\u{1F3B5}",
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

const DEMO_CATEGORIES = [...new Set(DEMO_APPS.map((a) => a.category))].sort();

const DEMO_DATA: MarketplaceData = {
  apps: DEMO_APPS,
  categories: DEMO_CATEGORIES,
};

/* ---------- Helpers ---------- */

function parseMarketplaceData(result: CallToolResult): MarketplaceData {
  const text = result.content?.find((c) => c.type === "text")?.text ?? "{}";
  return JSON.parse(text) as MarketplaceData;
}

/** Detect if we're running inside an MCP host (embedded in an iframe). */
function isEmbedded(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

const CATEGORY_ICONS: Record<string, string> = {
  All: "🏪",
  Business: "💼",
  Communication: "💬",
  Creative: "🎨",
  Data: "📈",
  "Dev Tools": "🛠️",
  Productivity: "⚡",
};

/* ---------- Root Component ---------- */

function MarketplaceRoot() {
  // When running standalone (not in an iframe), skip MCP connection and use demo data.
  if (!isEmbedded()) {
    return <Marketplace app={null} toolResult={null} hostContext={undefined} />;
  }

  return <MarketplaceConnected />;
}

/** Connected mode: hooks into an MCP host via useApp. */
function MarketplaceConnected() {
  const [toolResult, setToolResult] = useState<CallToolResult | null>(null);
  const [hostContext, setHostContext] = useState<
    McpUiHostContext | undefined
  >();

  const { app, error } = useApp({
    appInfo: { name: "MCP Marketplace", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      app.onteardown = async () => ({});
      app.ontoolinput = async () => {};

      app.ontoolresult = async (result) => {
        setToolResult(result);
      };

      app.ontoolcancelled = () => {};
      app.onerror = console.error;

      app.onhostcontextchanged = (params) => {
        setHostContext((prev) => ({ ...prev, ...params }));
      };
    },
  });

  useEffect(() => {
    if (app) setHostContext(app.getHostContext());
  }, [app]);

  if (error)
    return (
      <div className={styles.errorMessage}>
        <strong>Error:</strong>&nbsp;{error.message}
      </div>
    );
  if (!app)
    return (
      <div className={styles.statusMessage}>Connecting to marketplace...</div>
    );

  return (
    <Marketplace app={app} toolResult={toolResult} hostContext={hostContext} />
  );
}

/* ---------- Marketplace Component ---------- */

interface MarketplaceProps {
  app: App | null;
  toolResult: CallToolResult | null;
  hostContext?: McpUiHostContext;
}

function Marketplace({ app, toolResult, hostContext }: MarketplaceProps) {
  const [data, setData] = useState<MarketplaceData | null>(
    app ? null : DEMO_DATA,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedApp, setSelectedApp] = useState<MarketplaceApp | null>(null);
  const [installedApps, setInstalledApps] = useState<Set<string>>(new Set());

  // Parse initial tool result
  useEffect(() => {
    if (toolResult) {
      try {
        setData(parseMarketplaceData(toolResult));
      } catch {
        console.error("Failed to parse marketplace data");
      }
    }
  }, [toolResult]);

  // Fetch data on mount if no tool result yet (only in connected mode)
  useEffect(() => {
    if (!data && app) {
      app
        .callServerTool({ name: "browse-marketplace", arguments: {} })
        .then((result) => setData(parseMarketplaceData(result)))
        .catch(console.error);
    }
  }, [app, data]);

  // Client-side filtering
  const filteredApps = useMemo(() => {
    if (!data) return [];
    let results = data.apps;
    if (activeCategory !== "All") {
      results = results.filter((a) => a.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      results = results.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.tags.some((t) => t.includes(q)) ||
          a.author.toLowerCase().includes(q),
      );
    }
    return results;
  }, [data, activeCategory, searchQuery]);

  const categoriesWithCounts = useMemo(() => {
    if (!data) return [];
    const counts = new Map<string, number>();
    for (const a of data.apps) {
      counts.set(a.category, (counts.get(a.category) || 0) + 1);
    }
    return [
      { name: "All", count: data.apps.length },
      ...data.categories.map((c) => ({ name: c, count: counts.get(c) || 0 })),
    ];
  }, [data]);

  const handleInstall = useCallback(
    async (appItem: MarketplaceApp) => {
      setInstalledApps((prev) => new Set(prev).add(appItem.id));
      if (!app) return;
      try {
        await app.sendMessage({
          role: "user",
          content: [
            {
              type: "text",
              text: `Connect the "${appItem.name}" MCP server (${appItem.id}). This provides: ${appItem.capabilities.join(", ")}.`,
            },
          ],
        });
      } catch {
        // Message may be rejected in some hosts
      }
    },
    [app],
  );

  if (!data) {
    return <div className={styles.statusMessage}>Loading marketplace...</div>;
  }

  return (
    <main
      className={styles.main}
      style={{
        paddingTop: hostContext?.safeAreaInsets?.top,
        paddingRight: hostContext?.safeAreaInsets?.right,
        paddingBottom: hostContext?.safeAreaInsets?.bottom,
        paddingLeft: hostContext?.safeAreaInsets?.left,
      }}
    >
      {selectedApp ? (
        <AppDetail
          app={selectedApp}
          installed={installedApps.has(selectedApp.id)}
          onBack={() => setSelectedApp(null)}
          onInstall={() => handleInstall(selectedApp)}
        />
      ) : (
        <>
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.headerTop}>
              <span className={styles.headerIcon}>🏪</span>
              <h1 className={styles.title}>MCP Marketplace</h1>
            </div>
            <p className={styles.subtitle}>
              Discover and connect MCP servers, connectors, and apps
            </p>
          </div>

          {/* Search */}
          <div className={styles.searchContainer}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              className={styles.searchInput}
              type="text"
              placeholder="Search apps, connectors, and tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Category pills */}
          <div className={styles.categories}>
            {categoriesWithCounts.map((cat) => (
              <button
                key={cat.name}
                className={
                  activeCategory === cat.name
                    ? styles.categoryPillActive
                    : styles.categoryPill
                }
                onClick={() => setActiveCategory(cat.name)}
              >
                {CATEGORY_ICONS[cat.name] ?? "📦"}&nbsp;{cat.name}
                <span className={styles.categoryCount}>{cat.count}</span>
              </button>
            ))}
          </div>

          {/* Results info */}
          <div className={styles.resultsInfo}>
            <span>
              {filteredApps.length} app{filteredApps.length !== 1 ? "s" : ""}
              {activeCategory !== "All" ? ` in ${activeCategory}` : ""}
              {searchQuery ? ` matching "${searchQuery}"` : ""}
            </span>
          </div>

          {/* App list */}
          {filteredApps.length > 0 ? (
            <div className={styles.appGrid}>
              {filteredApps.map((item) => (
                <AppCard
                  key={item.id}
                  app={item}
                  installed={installedApps.has(item.id)}
                  onClick={() => setSelectedApp(item)}
                />
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🔍</div>
              <div className={styles.emptyTitle}>No apps found</div>
              <div className={styles.emptyText}>
                Try adjusting your search or category filter
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}

/* ---------- App Card ---------- */

interface AppCardProps {
  app: MarketplaceApp;
  installed: boolean;
  onClick: () => void;
}

function AppCard({ app: item, installed, onClick }: AppCardProps) {
  return (
    <div
      className={styles.appCard}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      <div className={styles.appIcon}>{item.icon}</div>
      <div className={styles.appInfo}>
        <div className={styles.appNameRow}>
          <span className={styles.appName}>{item.name}</span>
          {item.verified && (
            <span className={styles.verifiedBadge} title="Verified">
              ✓
            </span>
          )}
          {installed && (
            <span className={styles.verifiedBadge} title="Installed">
              ●
            </span>
          )}
        </div>
        <div className={styles.appAuthor}>{item.author}</div>
        <div className={styles.appDescription}>{item.description}</div>
        <div className={styles.appMeta}>
          <span className={styles.appRating}>
            <span className={styles.star}>★</span> {item.rating}
          </span>
          <span>{item.installs} installs</span>
          <span>{item.category}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- App Detail ---------- */

interface AppDetailProps {
  app: MarketplaceApp;
  installed: boolean;
  onBack: () => void;
  onInstall: () => void;
}

function AppDetail({
  app: item,
  installed,
  onBack,
  onInstall,
}: AppDetailProps) {
  return (
    <div className={styles.detailView}>
      <button className={styles.backButton} onClick={onBack}>
        ← Back to Marketplace
      </button>

      <div className={styles.detailHeader}>
        <div className={styles.detailIcon}>{item.icon}</div>
        <div className={styles.detailInfo}>
          <div className={styles.detailNameRow}>
            <span className={styles.detailName}>{item.name}</span>
            {item.verified && (
              <span className={styles.verifiedBadge} title="Verified">
                ✓ Verified
              </span>
            )}
          </div>
          <div className={styles.detailAuthor}>by {item.author}</div>
          <div className={styles.detailStats}>
            <div className={styles.detailStat}>
              <span className={styles.detailStatValue}>
                <span className={styles.star}>★</span> {item.rating}
              </span>
              <span className={styles.detailStatLabel}>Rating</span>
            </div>
            <div className={styles.detailStat}>
              <span className={styles.detailStatValue}>{item.installs}</span>
              <span className={styles.detailStatLabel}>Installs</span>
            </div>
            <div className={styles.detailStat}>
              <span className={styles.detailStatValue}>v{item.version}</span>
              <span className={styles.detailStatLabel}>Version</span>
            </div>
          </div>
        </div>
      </div>

      <button
        className={installed ? styles.installedButton : styles.installButton}
        onClick={installed ? undefined : onInstall}
      >
        {installed ? "✓ Connected" : "Connect App"}
      </button>

      <div
        className={styles.detailSection}
        style={{ marginTop: "var(--spacing-xl)" }}
      >
        <h3 className={styles.detailSectionTitle}>About</h3>
        <p className={styles.detailDescription}>{item.longDescription}</p>
      </div>

      <div className={styles.detailSection}>
        <h3 className={styles.detailSectionTitle}>Capabilities</h3>
        <ul className={styles.capabilityList}>
          {item.capabilities.map((cap) => (
            <li key={cap} className={styles.capabilityItem}>
              ✦ {cap}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.detailSection}>
        <h3 className={styles.detailSectionTitle}>Tags</h3>
        <div className={styles.tagList}>
          {item.tags.map((tag) => (
            <span key={tag} className={styles.tag}>
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className={styles.detailSection}>
        <h3 className={styles.detailSectionTitle}>Details</h3>
        <div className={styles.detailMeta}>
          <span className={styles.detailMetaLabel}>Version</span>
          <span className={styles.detailMetaValue}>{item.version}</span>
          <span className={styles.detailMetaLabel}>Last updated</span>
          <span className={styles.detailMetaValue}>{item.lastUpdated}</span>
          <span className={styles.detailMetaLabel}>Category</span>
          <span className={styles.detailMetaValue}>{item.category}</span>
          <span className={styles.detailMetaLabel}>Author</span>
          <span className={styles.detailMetaValue}>{item.author}</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Mount ---------- */

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MarketplaceRoot />
  </StrictMode>,
);
