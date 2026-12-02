/**
 * 글자를 클립보드에 복사하고 성공 여부를 돌려준다.
 *
 * `navigator.clipboard`는 HTTPS나 localhost에서만 제공된다. 없거나 실패하면
 * 화면 밖 입력칸을 잠깐 만들어 브라우저의 복사 명령으로 대신한다.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 방식으로 다시 시도한다 */
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  const active = document.activeElement as HTMLElement | null;
  try {
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    active?.focus();
  }
}
