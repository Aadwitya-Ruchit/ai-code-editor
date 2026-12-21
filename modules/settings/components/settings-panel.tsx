"use client";

import { useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  DEFAULT_EDITOR_SETTINGS,
  type EditorSettings,
  loadEditorSettings,
  resetEditorSettings,
  saveEditorSettings,
} from "@/lib/settings";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { KeyRound, Monitor, Moon, RotateCcw, Sliders, Sun, User } from "lucide-react";

interface SettingsPanelProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role?: string | null;
  };
  connectedProviders: Array<{
    provider: string;
    type: string;
  }>;
}

const emptySubscribe = () => () => {};

export function SettingsPanel({ user, connectedProviders }: SettingsPanelProps) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [settings, setSettings] = useState<EditorSettings>(() =>
    typeof window !== "undefined" ? loadEditorSettings() : DEFAULT_EDITOR_SETTINGS
  );

  const updateSetting = <K extends keyof EditorSettings>(key: K, value: EditorSettings[K]) => {
    const updated = saveEditorSettings({ [key]: value });
    setSettings(updated);
    toast.success("Preferences saved");
  };

  const handleReset = () => {
    const defaults = resetEditorSettings();
    setSettings(defaults);
    toast.success("Preferences reset to defaults");
  };

  return (
    <div className="space-y-6 w-full">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <User className="h-5 w-5" />
            Account
          </CardTitle>
          <CardDescription>Your authenticated profile details.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
              <AvatarFallback>
                <User className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user.name || "Developer"}</p>
              <p className="text-sm text-muted-foreground">{user.email || "No email"}</p>
            </div>
          </div>
          <Badge variant="secondary">{user.role || "USER"}</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <KeyRound className="h-5 w-5" />
            Connected OAuth Providers
          </CardTitle>
          <CardDescription>Sign-in providers linked to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          {connectedProviders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No OAuth providers linked.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {connectedProviders.map((acc) => (
                <Badge key={`${acc.provider}-${acc.type}`} variant="outline" className="capitalize px-3 py-1">
                  {acc.provider} ({acc.type})
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Appearance</CardTitle>
          <CardDescription>Choose your preferred interface theme.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant={mounted && theme === "light" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("light")}
            className="gap-2"
          >
            <Sun className="h-4 w-4" />
            Light
          </Button>
          <Button
            variant={mounted && theme === "dark" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("dark")}
            className="gap-2"
          >
            <Moon className="h-4 w-4" />
            Dark
          </Button>
          <Button
            variant={mounted && theme === "system" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("system")}
            className="gap-2"
          >
            <Monitor className="h-4 w-4" />
            System
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sliders className="h-5 w-5" />
              Editor &amp; AI Preferences
            </CardTitle>
            <CardDescription>
              Saved locally in your browser and applied when opening playgrounds.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="editor-font-size">Font Size (px)</Label>
              <Select
                value={String(settings.fontSize)}
                onValueChange={(v) => updateSetting("fontSize", Number(v))}
              >
                <SelectTrigger id="editor-font-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[12, 13, 14, 15, 16, 18, 20].map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="editor-tab-size">Tab Size</Label>
              <Select
                value={String(settings.tabSize)}
                onValueChange={(v) => updateSetting("tabSize", Number(v))}
              >
                <SelectTrigger id="editor-tab-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">2 spaces</SelectItem>
                  <SelectItem value="4">4 spaces</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <Label htmlFor="setting-word-wrap">Word Wrap</Label>
              <p className="text-xs text-muted-foreground">Wrap long lines inside Monaco Editor.</p>
            </div>
            <Switch
              id="setting-word-wrap"
              checked={settings.wordWrap === "on"}
              onCheckedChange={(checked) => updateSetting("wordWrap", checked ? "on" : "off")}
            />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <Label htmlFor="setting-minimap">Editor Minimap</Label>
              <p className="text-xs text-muted-foreground">Show code overview minimap on the right.</p>
            </div>
            <Switch
              id="setting-minimap"
              checked={settings.minimap}
              onCheckedChange={(checked) => updateSetting("minimap", checked)}
            />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <Label htmlFor="setting-ai-autocomplete">AI Inline Autocomplete</Label>
              <p className="text-xs text-muted-foreground">Enable AI code suggestions by default in playgrounds.</p>
            </div>
            <Switch
              id="setting-ai-autocomplete"
              checked={settings.aiAutocompleteEnabled}
              onCheckedChange={(checked) => updateSetting("aiAutocompleteEnabled", checked)}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
