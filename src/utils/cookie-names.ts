// 같은 상위 도메인(.jeischool.kr) 아래에 환경을 여러 개 띄우면 로그인 쿠키 이름이 겹친다.
// 환경마다 NEXT_PUBLIC_COOKIE_PREFIX를 다르게 주면 서로 섞이지 않는다.
// 백엔드의 COOKIE_PREFIX와 같은 값이어야 한다. 비워 두면 기존 이름 그대로다.
const prefix = process.env.NEXT_PUBLIC_COOKIE_PREFIX ?? "";

export const ACCESS_TOKEN = `${prefix}accessToken`;
export const REFRESH_TOKEN = `${prefix}refreshToken`;
export const ADMIN_ACCESS_TOKEN = `${prefix}accessToken-admin`;
export const ADMIN_REFRESH_TOKEN = `${prefix}refreshToken-admin`;
