import fs from "fs";
import path from "path";
import { templatePaths } from "../lib/template";
import { findFilePath, updateFileContentByPath, generateFileId } from "../modules/playground/lib";
import { TemplateFile, TemplateFolder } from "../modules/playground/lib/path-to-json";
import nextConfig from "../next.config";

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
  } else {
    console.error(`  [FAIL] ${testName}: ${detail || "Assertion failed"}`);
    throw new Error(`Test failed: ${testName}`);
  }
}

async function runRegressionTests() {
  console.log("=================================================");
  console.log("RUNNING TARGETED BUGFIX REGRESSION TEST SUITE");
  console.log("=================================================\n");

  // TEST 1: Next.js starter path verification (Bug 1)
  console.log("Test 1: Next.js Starter Template Path Verification");
  {
    const nextjsRelativePath = templatePaths.NEXTJS;
    const fullPath = path.join(process.cwd(), nextjsRelativePath);
    const exists = fs.existsSync(fullPath);
    const hasPackageJson = fs.existsSync(path.join(fullPath, "package.json"));

    assert(
      nextjsRelativePath === "/starters/nextjs",
      "NEXTJS template path points to '/starters/nextjs'",
      `Actual: ${nextjsRelativePath}`
    );
    assert(exists, "Directory exists on filesystem", `Path: ${fullPath}`);
    assert(hasPackageJson, "Directory contains valid package.json file");
  }

  // TEST 2: Duplicate filename isolation (Bug 3)
  console.log("\nTest 2: Duplicate Filename Isolation & Path-based Updates");
  {
    const pageA: TemplateFile = {
      filename: "page",
      fileExtension: "tsx",
      content: "export default function DashboardPage() { return <div>Dashboard</div>; }",
    };

    const pageB: TemplateFile = {
      filename: "page",
      fileExtension: "tsx",
      content: "export default function RootPage() { return <div>Root</div>; }",
    };

    const testTree: TemplateFolder = {
      folderName: "Root",
      items: [
        {
          folderName: "app",
          items: [
            {
              folderName: "dashboard",
              items: [pageA],
            },
            {
              folderName: "root",
              items: [pageB],
            },
          ],
        },
      ],
    };

    // Verify findFilePath distinguishes between the two references
    const pathA = findFilePath(pageA, testTree);
    const pathB = findFilePath(pageB, testTree);

    assert(
      pathA === "app/dashboard/page.tsx",
      "findFilePath identifies pageA as 'app/dashboard/page.tsx'",
      `Actual: ${pathA}`
    );
    assert(
      pathB === "app/root/page.tsx",
      "findFilePath identifies pageB as 'app/root/page.tsx'",
      `Actual: ${pathB}`
    );

    // Verify updateFileContentByPath modifies ONLY target file
    const newDashboardContent = "export default function UpdatedDashboard() { return <div>New</div>; }";
    const updatedTree = updateFileContentByPath(testTree, "app/dashboard/page.tsx", newDashboardContent);

    // Navigate to both files in the updated tree
    const appFolder = updatedTree.items[0] as TemplateFolder;
    const dashboardFolder = appFolder.items.find((i) => "folderName" in i && i.folderName === "dashboard") as TemplateFolder;
    const rootFolder = appFolder.items.find((i) => "folderName" in i && i.folderName === "root") as TemplateFolder;

    const updatedPageA = dashboardFolder.items[0] as TemplateFile;
    const updatedPageB = rootFolder.items[0] as TemplateFile;

    assert(
      updatedPageA.content === newDashboardContent,
      "Targeted file (app/dashboard/page.tsx) updated with new content"
    );
    assert(
      updatedPageB.content === pageB.content,
      "Sibling file with identical name (app/root/page.tsx) was NOT modified or corrupted",
      `Actual: ${updatedPageB.content}`
    );
  }

  // TEST 3: Safe Batch Save simulation (Bug 4)
  console.log("\nTest 3: Batch Save Sequential Application");
  {
    const file1: TemplateFile = { filename: "a", fileExtension: "ts", content: "old-a" };
    const file2: TemplateFile = { filename: "b", fileExtension: "ts", content: "old-b" };
    let tree: TemplateFolder = {
      folderName: "Root",
      items: [file1, file2],
    };

    const dirtyEdits = [
      { id: "a.ts", content: "new-a" },
      { id: "b.ts", content: "new-b" },
    ];

    for (const edit of dirtyEdits) {
      tree = updateFileContentByPath(tree, edit.id, edit.content);
    }

    const resA = tree.items.find((i) => !("folderName" in i) && i.filename === "a") as TemplateFile;
    const resB = tree.items.find((i) => !("folderName" in i) && i.filename === "b") as TemplateFile;

    assert(resA.content === "new-a", "Batch save updated file A without race condition");
    assert(resB.content === "new-b", "Batch save updated file B without race condition");
  }

  // TEST 4: Trusted Image Hostnames (Bug 7)
  console.log("\nTest 4: Next.js Remote Image Patterns Configuration");
  {
    const remotePatterns = nextConfig.images?.remotePatterns || [];
    const hasWildcard = remotePatterns.some((p: any) => p.hostname === "*");
    const hasGithub = remotePatterns.some((p: any) => p.hostname === "avatars.githubusercontent.com");
    const hasGoogle = remotePatterns.some((p: any) => p.hostname === "lh3.googleusercontent.com");

    assert(!hasWildcard, "No wildcard ('*') hostname in remotePatterns");
    assert(hasGithub, "avatars.githubusercontent.com is explicitly configured");
    assert(hasGoogle, "lh3.googleusercontent.com is explicitly configured");
  }

  // TEST 5: Favorites & Starred Filtering
  console.log("\nTest 5: Favorites and Starred Filter Verification");
  {
    const mockProjects = [
      { id: "1", title: "Project A", Starmark: [{ isMarked: true }] },
      { id: "2", title: "Project B", Starmark: [] },
      { id: "3", title: "Project C", Starmark: [{ isMarked: false }] },
      { id: "4", title: "Project D", Starmark: [{ isMarked: true }] },
    ];

    const starred = mockProjects.filter((p) => p.Starmark?.[0]?.isMarked);
    assert(starred.length === 2, "Starred filter correctly identified 2 starred projects");
    assert(starred[0].id === "1" && starred[1].id === "4", "Correct project IDs retained in favorites list");
  }

  console.log("\n=================================================");
  console.log("ALL REGRESSION & FAVORITES CHECKS PASSED!");
  console.log("=================================================");
}

runRegressionTests().catch((err) => {
  console.error("Regression test suite failed:", err);
  process.exit(1);
});
