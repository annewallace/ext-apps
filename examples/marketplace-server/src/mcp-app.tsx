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

/* ---------- Helpers ---------- */

function parseMarketplaceData(result: CallToolResult): MarketplaceData {
  const text = result.content?.find((c) => c.type === "text")?.text ?? "{}";
  return JSON.parse(text) as MarketplaceData;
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
  app: App;
  toolResult: CallToolResult | null;
  hostContext?: McpUiHostContext;
}

function Marketplace({ app, toolResult, hostContext }: MarketplaceProps) {
  const [data, setData] = useState<MarketplaceData | null>(null);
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

  // Fetch data on mount if no tool result yet
  useEffect(() => {
    if (!data) {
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
