import { TemplateFile, TemplateFolder } from "./path-to-json";

/**
 * Searches the folder tree for the given file and returns its relative path (e.g. "src/App.tsx").
 * Prioritizes strict reference equality and tracked originalObject references to ensure
 * files sharing the same name in different directories (e.g., page.tsx) never collide.
 */
export function findFilePath(
  file: TemplateFile,
  folder: TemplateFolder,
  pathSoFar: string[] = []
): string | null {
  // If file already has its relative path stored as id, prefer that
  if ("id" in file && typeof (file as any).id === "string" && (file as any).id.length > 0) {
    return (file as any).id;
  }

  const targetOriginal = "originalObject" in file ? (file as any).originalObject : null;

  // Pass 1: Strict reference match
  for (const item of folder.items) {
    if ("folderName" in item) {
      const res = findFilePath(file, item, [...pathSoFar, item.folderName]);
      if (res) return res;
    } else {
      const isExactMatch = item === file || (targetOriginal !== null && item === targetOriginal);
      if (isExactMatch) {
        return [
          ...pathSoFar,
          item.filename + (item.fileExtension ? "." + item.fileExtension : ""),
        ].join("/");
      }
    }
  }

  // Pass 2: Fallback to filename + extension match only when top-level search didn't find reference
  if (pathSoFar.length === 0) {
    function fallbackFind(f: TemplateFolder, currentPath: string[] = []): string | null {
      for (const item of f.items) {
        if ("folderName" in item) {
          const res = fallbackFind(item, [...currentPath, item.folderName]);
          if (res) return res;
        } else {
          if (
            item.filename === file.filename &&
            item.fileExtension === file.fileExtension
          ) {
            return [
              ...currentPath,
              item.filename + (item.fileExtension ? "." + item.fileExtension : ""),
            ].join("/");
          }
        }
      }
      return null;
    }

    return fallbackFind(folder);
  }

  return null;
}

/**
 * Immutably updates the content of a file located at an exact relative path (e.g. "app/dashboard/page.tsx").
 * Guarantees that only the file at `targetPath` is modified, completely preventing corruption of
 * identically named files in sibling or parent directories.
 */
export function updateFileContentByPath(
  rootFolder: TemplateFolder,
  targetPath: string,
  newContent: string
): TemplateFolder {
  const normalizedPath = targetPath.replace(/^\/+/, "");
  const segments = normalizedPath.split("/").filter(Boolean);
  if (segments.length === 0) return rootFolder;

  function updateItems(
    items: (TemplateFile | TemplateFolder)[],
    pathSegments: string[]
  ): (TemplateFile | TemplateFolder)[] {
    if (pathSegments.length === 1) {
      const targetFileName = pathSegments[0];
      return items.map((item) => {
        if (!("folderName" in item)) {
          const fullName = item.filename + (item.fileExtension ? `.${item.fileExtension}` : "");
          if (fullName === targetFileName) {
            return { ...item, content: newContent };
          }
        }
        return item;
      });
    }

    const [currentFolderName, ...remainingSegments] = pathSegments;
    return items.map((item) => {
      if ("folderName" in item && item.folderName === currentFolderName) {
        return {
          ...item,
          items: updateItems(item.items, remainingSegments),
        };
      }
      return item;
    });
  }

  return {
    ...rootFolder,
    items: updateItems(rootFolder.items, segments),
  };
}

/**
 * Generates a unique file ID based on file location in folder structure
 * @param file The template file
 * @param rootFolder The root template folder containing all files
 * @returns A unique file identifier including full path
 */
export const generateFileId = (file: TemplateFile, rootFolder: TemplateFolder): string => {
  // Find the file's path in the folder structure
  const path = findFilePath(file, rootFolder)?.replace(/^\/+/, '') || '';
  return path;
};
