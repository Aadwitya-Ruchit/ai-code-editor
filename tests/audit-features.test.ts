import fs from "fs";
import path from "path";
import { publicRoutes } from "../routes";
import { templatePaths } from "../lib/template";
import nextConfig from "../next.config";
import {
  RECENT_PLAYGROUNDS_LIMIT,
  getRecentPlaygrounds,
  filterAndSortPlaygrounds,
  type FilterablePlayground,
} from "../lib/playground-filters";
import {
  DEFAULT_EDITOR_SETTINGS,
  loadEditorSettings,
  saveEditorSettings,
  resetEditorSettings,
  type StorageLike,
} from "../lib/settings";

function assert(condition: boolean, name: string, detail?: string) {
  if (!condition) {
    throw new Error(`FAIL [${name}]: ${detail || "Assertion failed"}`);
  }
  console.log(`  [PASS] ${name}`);
}

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function runTests() {
  console.log("=================================================");
  console.log("RUNNING AUDIT FEATURES REGRESSION TEST SUITE");
  console.log("=================================================\n");

  // 1. Recent list limit & ordering
  console.log("Test 1: Recent list limit & ordering");
  {
    const items = Array.from({ length: 8 }, (_, i) => ({ id: `pg-${i + 1}` }));
    const recent = getRecentPlaygrounds(items);
    assert(RECENT_PLAYGROUNDS_LIMIT === 5, "RECENT_PLAYGROUNDS_LIMIT is 5");
    assert(recent.length === 5, "getRecentPlaygrounds caps list to 5 items");
    assert(recent[0].id === "pg-1" && recent[4].id === "pg-5", "getRecentPlaygrounds preserves ordering");
    assert(getRecentPlaygrounds([]).length === 0, "getRecentPlaygrounds handles empty list");
  }

  // 2. Search / Filter / Sort
  console.log("\nTest 2: Search, filter, and sort");
  {
    const sample: FilterablePlayground[] = [
      {
        id: "1",
        title: "Beta App",
        description: "React dashboard",
        template: "REACT",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        updatedAt: new Date("2026-01-05T00:00:00Z"),
        Starmark: [{ isMarked: true }],
      },
      {
        id: "2",
        title: "Alpha API",
        description: "Hono service",
        template: "HONO",
        createdAt: new Date("2026-01-03T00:00:00Z"),
        updatedAt: new Date("2026-01-10T00:00:00Z"),
        Starmark: [{ isMarked: false }],
      },
      {
        id: "3",
        title: "Gamma Web",
        description: "Next.js storefront",
        template: "NEXTJS",
        createdAt: new Date("2026-01-02T00:00:00Z"),
        updatedAt: new Date("2026-01-07T00:00:00Z"),
        Starmark: [],
      },
    ];

    const starred = filterAndSortPlaygrounds(sample, { filter: "starred" });
    assert(starred.length === 1 && starred[0].id === "1", "Filters starred playgrounds");

    const searched = filterAndSortPlaygrounds(sample, { search: "hono" });
    assert(searched.length === 1 && searched[0].id === "2", "Searches across description/template");

    const byTemplate = filterAndSortPlaygrounds(sample, { template: "NEXTJS" });
    assert(byTemplate.length === 1 && byTemplate[0].id === "3", "Filters by template");

    const sortedAlpha = filterAndSortPlaygrounds(sample, { sort: "title-asc" });
    assert(
      sortedAlpha.map((p) => p.id).join(",") === "2,1,3",
      "Sorts alphabetically (title-asc)"
    );

    const sortedRecent = filterAndSortPlaygrounds(sample, { sort: "updated-desc" });
    assert(
      sortedRecent.map((p) => p.id).join(",") === "2,3,1",
      "Sorts by updatedAt descending"
    );
  }

  // 3. Public Docs accessibility
  console.log("\nTest 3: Public Docs accessibility");
  {
    assert(publicRoutes.includes("/docs"), "publicRoutes includes /docs");
    assert(
      fs.existsSync(path.join(process.cwd(), "app/docs/page.tsx")),
      "app/docs/page.tsx exists"
    );
  }

  // 4. Settings persistence
  console.log("\nTest 4: Settings persistence");
  {
    const storage = createMemoryStorage();
    const initial = loadEditorSettings(storage);
    assert(
      initial.fontSize === DEFAULT_EDITOR_SETTINGS.fontSize &&
        initial.tabSize === DEFAULT_EDITOR_SETTINGS.tabSize,
      "Loads defaults when storage is empty"
    );

    saveEditorSettings({ fontSize: 18, wordWrap: "off", aiAutocompleteEnabled: false }, storage);
    const loaded = loadEditorSettings(storage);
    assert(
      loaded.fontSize === 18 && loaded.wordWrap === "off" && loaded.aiAutocompleteEnabled === false,
      "Persists updated editor and AI preferences"
    );

    const clamped = saveEditorSettings({ fontSize: 99, tabSize: 1 }, storage);
    assert(clamped.fontSize === 24 && clamped.tabSize === 2, "Clamps out-of-range settings");

    const reset = resetEditorSettings(storage);
    assert(
      reset.fontSize === DEFAULT_EDITOR_SETTINGS.fontSize &&
        loadEditorSettings(storage).aiAutocompleteEnabled === true,
      "Resets settings to defaults"
    );
  }

  // 5. Navigation destinations & API link removal
  console.log("\nTest 5: Navigation destinations & API link removal");
  {
    const headerSrc = fs.readFileSync(path.join(process.cwd(), "modules/home/header.tsx"), "utf8");
    assert(!headerSrc.includes("codesnippetui.pro"), "Header has no codesnippetui promo link");
    assert(!headerSrc.includes("/pricing"), "Header has no broken /pricing link");
    assert(!headerSrc.includes("/docs/components/"), "Header has no broken /docs/components/ links");
    assert(headerSrc.includes('href="/docs"'), "Header links Docs to /docs");

    const sidebarSrc = fs.readFileSync(
      path.join(process.cwd(), "modules/dashboard/components/dashboard-sidebar.tsx"),
      "utf8"
    );
    assert(sidebarSrc.includes('href="/playgrounds"'), "Sidebar links to /playgrounds");
    assert(sidebarSrc.includes('href="/settings"'), "Sidebar links to /settings");
    assert(
      fs.existsSync(path.join(process.cwd(), "app/playgrounds/page.tsx")),
      "app/playgrounds/page.tsx exists"
    );
    assert(
      fs.existsSync(path.join(process.cwd(), "app/settings/page.tsx")),
      "app/settings/page.tsx exists"
    );
  }

  // 6. Playground updatedAt, ownership, and token safety
  console.log("\nTest 6: Playground updatedAt, ownership, and OAuth token safety");
  {
    const playgroundActions = fs.readFileSync(
      path.join(process.cwd(), "modules/playground/actions/index.ts"),
      "utf8"
    );
    assert(
      playgroundActions.includes("db.playground.update") &&
        playgroundActions.includes("updatedAt: new Date()"),
      "SaveUpdatedCode bumps Playground.updatedAt"
    );
    assert(
      playgroundActions.includes('revalidatePath("/dashboard")') &&
        playgroundActions.includes('revalidatePath("/playgrounds")'),
      "SaveUpdatedCode revalidates /dashboard and /playgrounds"
    );

    const dashboardActions = fs.readFileSync(
      path.join(process.cwd(), "modules/dashboard/actions/index.ts"),
      "utf8"
    );
    assert(
      dashboardActions.includes("where: { id: playgroundId, userId: user.id }"),
      "toggleStarMarked verifies playground ownership"
    );

    const settingsPage = fs.readFileSync(path.join(process.cwd(), "app/settings/page.tsx"), "utf8");
    assert(
      !settingsPage.includes("access_token") && !settingsPage.includes("refresh_token"),
      "Settings page never selects or exposes OAuth tokens"
    );
  }

  // 7. Starter template path resolution & Next.js output file tracing
  console.log("\nTest 7: Starter template paths & outputFileTracingIncludes");
  {
    const templateDirs = Object.values(templatePaths);
    for (const relPath of templateDirs) {
      const fullDir = path.join(process.cwd(), relPath);
      assert(fs.existsSync(fullDir), `Starter directory exists: ${relPath}`);
      assert(
        fs.existsSync(path.join(fullDir, "package.json")),
        `Starter contains package.json: ${relPath}`
      );
    }

    const includes = nextConfig.outputFileTracingIncludes || {};
    const keys = Object.keys(includes);
    assert(
      keys.some((k) => k === "/api/template/**" && includes[k]?.includes("./starters/**/*")),
      "next.config.ts traces ./starters/**/* for /api/template/**"
    );
    assert(
      !keys.some((k) => k.includes("[id]")),
      "next.config.ts avoids picomatch character-class [id] in outputFileTracingIncludes"
    );

    const nftPath = path.join(
      process.cwd(),
      ".next/server/app/api/template/[id]/route.js.nft.json"
    );
    if (fs.existsSync(nftPath)) {
      const nft = JSON.parse(fs.readFileSync(nftPath, "utf8")) as { files?: string[] };
      const traced = nft.files || [];
      for (const relPath of templateDirs) {
        const folderName = relPath.replace(/^\/starters\//, "");
        assert(
          traced.some((f) => f.includes(`starters/${folderName}/package.json`)),
          `Traced .nft.json includes ${folderName}/package.json`
        );
      }
    }
  }

  console.log("\nALL AUDIT FEATURES TESTS PASSED SUCCESSFULLY!");
  process.exit(0);
}

runTests();
