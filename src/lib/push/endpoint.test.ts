import { describe, expect, it } from "vitest";

import { isPushEndpoint } from "./endpoint";

describe("isPushEndpoint", () => {
  it("accepts the browsers' push services", () => {
    for (const u of [
      "https://fcm.googleapis.com/fcm/send/abc:def",
      "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
      "https://web.push.apple.com/QGx_abc",
      "https://api.push.apple.com/3/device/x",
      "https://wns2-par02p.notify.windows.com/w/?token=abc",
    ])
      expect(isPushEndpoint(u)).toBe(true);
  });
  it("refuses anything else", () => {
    for (const u of [
      "http://fcm.googleapis.com/fcm/send/x",
      "https://evil.example/fcm.googleapis.com",
      "https://fcm.googleapis.com.evil.example/x",
      "https://notify.windows.com/x",
      "https://user:pw@fcm.googleapis.com/x",
      "https://fcm.googleapis.com:8443/x",
      "https://169.254.169.254/latest",
      "not a url",
    ])
      expect(isPushEndpoint(u)).toBe(false);
  });
});
