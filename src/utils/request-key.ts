/**
 * 재시도해도 같은 요청임을 서버가 알아볼 수 있게 하는 요청 키(UUID v4 형식)를 만든다.
 *
 * `crypto.randomUUID`는 HTTPS나 localhost에서만 제공된다. `http://192.168.x.x`처럼
 * IP 주소로 접속하면 없으므로, 어디서나 쓸 수 있는 `crypto.getRandomValues`로 대신 만든다.
 */
export function createRequestKey(): string {
  const source = globalThis.crypto;
  if (source && typeof source.randomUUID === "function")
    return source.randomUUID();

  const bytes = new Uint8Array(16);
  if (source && typeof source.getRandomValues === "function")
    source.getRandomValues(bytes);
  else
    for (let index = 0; index < bytes.length; index++)
      bytes[index] = Math.floor(Math.random() * 256);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
