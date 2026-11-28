import { keepFile } from "#/platform/transfer";
import { resumePosts, usePosts } from "../posts";

/** The device's storage, at the edge: paths of folders and of files with their text. */
const disk = new Map<string, string | null>();
const mockDisk = () => disk;
jest.mock("expo-file-system", () => {
  const path = (parent: { uri: string } | string, name?: string) => {
    const base = typeof parent === "string" ? parent : parent.uri;
    return name === undefined ? base : `${base}/${name}`;
  };
  class Directory {
    readonly uri: string;
    constructor(parent: { uri: string } | string, name?: string) {
      this.uri = path(parent, name);
    }
    get name() {
      return this.uri.split("/").pop()!;
    }
    get exists() {
      return mockDisk().get(this.uri) === null;
    }
    create() {
      mockDisk().set(this.uri, null);
    }
    delete() {
      for (const key of [...mockDisk().keys()])
        if (key === this.uri || key.startsWith(`${this.uri}/`)) mockDisk().delete(key);
    }
    list() {
      return [...mockDisk().entries()]
        .filter(([key]) => key.slice(0, key.lastIndexOf("/")) === this.uri)
        .map(([key, text]) => (text === null ? new Directory(key) : new File(key)));
    }
  }
  class File {
    readonly uri: string;
    constructor(parent: { uri: string } | string, name?: string) {
      this.uri = path(parent, name);
    }
    get exists() {
      return typeof mockDisk().get(this.uri) === "string";
    }
    get size() {
      return mockDisk().get(this.uri)?.length ?? 0;
    }
    delete() {
      mockDisk().delete(this.uri);
    }
    async copy(to: File) {
      mockDisk().set(to.uri, mockDisk().get(this.uri) ?? "");
    }
    async text() {
      return mockDisk().get(this.uri) ?? "";
    }
    writeSync(text: string) {
      mockDisk().set(this.uri, text);
    }
  }
  return { Directory, File, Paths: { document: "documents", cache: "cache" } };
});

const folderExists = (name: string) => disk.get(`documents/uploads/${name}`) === null;

beforeEach(() => {
  usePosts.setState({ posts: [] });
});

describe("coming back to the front", () => {
  it("keeps the folder of a draft whose picked photo was just copied", async () => {
    disk.set("picker/photo.jpg", "bytes");
    await keepFile("moment-draft", "picker/photo.jpg", "back-photo.jpg");
    await resumePosts(new Set());
    expect(disk.get("documents/uploads/moment-draft/back-photo.jpg")).toBe("bytes");
  });

  it("sweeps a folder left by an earlier run", async () => {
    disk.set("documents/uploads", null);
    disk.set("documents/uploads/killed-post", null);
    disk.set("documents/uploads/killed-post/0-video.mp4", "bytes");
    await resumePosts(new Set());
    expect(folderExists("killed-post")).toBe(false);
  });
});
