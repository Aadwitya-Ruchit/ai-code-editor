import Link from "next/link";
import { Header } from "@/modules/home/header";
import { Footer } from "@/modules/home/footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Code2, Cpu, GitBranch, Keyboard, Layers, Terminal } from "lucide-react";

const templates = [
  { name: "React", badge: "Frontend", desc: "React + TypeScript Vite starter for interactive UIs." },
  { name: "Next.js", badge: "Fullstack", desc: "Next.js App Router starter with React and TypeScript." },
  { name: "Express", badge: "Backend", desc: "Lightweight Node.js HTTP server starter." },
  { name: "Vue", badge: "Frontend", desc: "Vue 3 single-file component starter." },
  { name: "Hono", badge: "Backend", desc: "Fast edge-ready Hono Node.js starter." },
  { name: "Angular", badge: "Frontend", desc: "Angular TypeScript starter workspace." },
];

const shortcuts = [
  { keys: "Ctrl + S", action: "Save the active file" },
  { keys: "Ctrl + Shift + S", action: "Save all modified files" },
  { keys: "Ctrl + Space", action: "Trigger AI inline code completion" },
  { keys: "Tab", action: "Accept active AI inline suggestion" },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black/[0.96]">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 space-y-10">
        <section className="space-y-4">
          <Badge variant="secondary">Documentation</Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            VibeCode Editor Guide
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            Browser-based cloud IDE powered by Monaco Editor, WebContainers, and an AI coding assistant.
            Create playgrounds from built-in starters or import public GitHub repositories.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild>
              <Link href="/dashboard">Open Dashboard</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/playgrounds">Browse Playgrounds</Link>
            </Button>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Layers className="h-5 w-5" />
                Supported Templates
              </CardTitle>
              <CardDescription>Pre-configured starters ready to boot in your browser.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {templates.map((tpl) => (
                <div key={tpl.name} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-sm">{tpl.name}</p>
                    <p className="text-xs text-muted-foreground">{tpl.desc}</p>
                  </div>
                  <Badge variant="outline">{tpl.badge}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Terminal className="h-5 w-5" />
                WebContainers Runtime
              </CardTitle>
              <CardDescription>In-browser Node.js execution via WebAssembly.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Playgrounds install packages, run dev servers, and stream terminal output directly inside
                your browser using <code className="text-foreground">@webcontainer/api</code> and xterm.js.
              </p>
              <p>
                <strong className="text-foreground">Browser requirements:</strong> Use a modern desktop
                browser (Chrome, Edge, or Firefox) with cross-origin isolation enabled (<code className="text-foreground">COOP/COEP</code>).
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Cpu className="h-5 w-5" />
                AI Chat &amp; Code Completion
              </CardTitle>
              <CardDescription>Context-aware assistant integrated with your workspace.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>
                Use the AI sidebar panel to ask questions, review, fix, or optimize code with automatic
                context from your active file and selection.
              </p>
              <p>
                Inline AI suggestions can be toggled per session in the playground toolbar or configured
                in <Link href="/settings" className="underline text-foreground">Settings</Link>.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Keyboard className="h-5 w-5" />
                Editor Shortcuts
              </CardTitle>
              <CardDescription>Essential Monaco Editor &amp; workspace keybindings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {shortcuts.map((item) => (
                <div key={item.keys} className="flex items-center justify-between text-sm border-b pb-2 last:border-0 last:pb-0">
                  <span className="text-muted-foreground">{item.action}</span>
                  <kbd className="rounded bg-muted px-2 py-0.5 text-xs font-mono">{item.keys}</kbd>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <GitBranch className="h-5 w-5" />
                GitHub Repository Import
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              From the dashboard, click <strong>Open Github Repository</strong> and paste an{" "}
              <code className="text-foreground">owner/repo</code> or GitHub URL. Public repositories
              (up to 800 files / 20 MB uncompressed) are imported directly into a new playground.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Code2 className="h-5 w-5" />
                Persistence &amp; Export
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Saved files are stored per authenticated user in your workspace database. You can rename,
              star, duplicate, or delete playgrounds anytime from{" "}
              <Link href="/playgrounds" className="underline text-foreground">Playgrounds</Link>.
            </CardContent>
          </Card>
        </section>
      </main>
      <Footer />
    </div>
  );
}
