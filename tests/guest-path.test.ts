import { expect, it } from "vitest";
import { guestPath, guestRoomPath } from "../deploy/android/full/host/guest-path.ts";

it("手机开房只认写得规矩的地址", () => {
  for (const url of [
    "/api/table",
    "/api/rooms/ABC123",
    "/api/rooms/ABC123/join",
    "/api/packs/0123456789abcdef",
  ])
    expect(guestPath(url)).toBe(url);
  expect(guestPath("/api/rooms/ABC123?wait66=../x")).toBe("/api/rooms/ABC123");
  for (const url of [
    "/api/rooms/ABC123/../OTHER1",
    "/api/rooms/ABC123/../../rooms",
    "/api/rooms/ABC123/%2e%2e/OTHER1",
    "/api/rooms/ABC123/.%2E/OTHER1",
    "/api/rooms/ABC123/..\\OTHER1",
    "/api/rooms/ABC123/.\t./OTHER1",
    "/api/rooms/ABC123/#/../x",
    "//other/api/rooms/ABC123/",
    "http://other/api/table",
    "",
  ])
    expect(guestPath(url), url).toBeNull();
});
const root = "/api/rooms/ABC123";
it("只转发当前房间的规范路径", () => {
  for (const tail of ["", "/join", "/history?from=1", "/saves/ab-c_1"])
    expect(guestRoomPath(root + tail, "ABC123")).toBe(true);
  for (const tail of [
    "4",
    "/../other",
    "/%2e%2e/other",
    "/a\\b",
    "//a",
    "/%2F",
    "/./a",
    "/a#b",
  ])
    expect(guestRoomPath(root + tail, "ABC123")).toBe(false);
});
