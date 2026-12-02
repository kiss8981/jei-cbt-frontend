// 환경마다 그림 버킷이 다를 수 있어 주소를 환경변수로 받는다. 비워 두면 기존 버킷이다.
const CDN_URL =
  process.env.NEXT_PUBLIC_CDN_URL ||
  "https://jei-cbt-project.s3.ap-northeast-2.amazonaws.com";

/**
 * CDN URL과 이미지 경로를 조합하여 완전한 이미지 URL을 생성합니다.
 * @param imagePath 이미지 경로
 * @returns 완전한 이미지 URL
 */
export const getImageUrl = (imagePath: string): string => {
  if (!imagePath) return "";

  if (/^(https?:)?\/\//.test(imagePath) || imagePath.startsWith("data:")) {
    return imagePath;
  }

  return `${CDN_URL}/${imagePath.replace(/^\/+/, "")}`;
};
