/**
 * 朋友发来的地址里的路径。服务端会把「..」之类的写法化简，
 * 化简前后不一样的一律不认，免得绕过「只能碰这一间房」的检查。
 */
export function guestPath(url: string): string | null {
  const path = url.split("?")[0];
  try {
    return new URL(url, "http://phone").pathname === path ? path : null;
  } catch {
    return null;
  }
}

export function guestRoomPath(url: string, room: string): boolean {
  const path = guestPath(url);
  if (!path || !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path))
    return false;
  const root = "/api/rooms/" + room;
  return path === root || path.startsWith(root + "/");
}
