import { describe, expect, it } from "vitest";

import { videoEmbed } from "./video";

describe("videoEmbed", () => {
  it("handles YouTube watch, short and youtu.be links", () => {
    expect(videoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")?.src).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
    expect(videoEmbed("https://youtu.be/dQw4w9WgXcQ")?.kind).toBe("iframe");
    expect(videoEmbed("https://youtube.com/shorts/dQw4w9WgXcQ")?.src).toContain("dQw4w9WgXcQ");
  });
  it("handles Vimeo and plain files", () => {
    expect(videoEmbed("https://vimeo.com/76979871")?.src).toBe("https://player.vimeo.com/video/76979871");
    expect(videoEmbed("/api/media/courses/a.mp4")).toEqual({ kind: "file", src: "/api/media/courses/a.mp4" });
    expect(videoEmbed("javascript:alert(1)")).toBeNull();
  });
});
