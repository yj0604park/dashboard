/**
 * 백엔드 base URL 반환.
 * REACT_APP_BACKEND_URL env가 설정된 경우 그 값을 사용하고,
 * 없으면 현재 접속 호스트명 + :8000 포트로 동적 추론.
 * (localhost, Tailscale 등 어떤 호스트로 접근해도 올바르게 동작)
 */
export function getBackendBaseUrl(): string {
  if (process.env.REACT_APP_BACKEND_URL) {
    return process.env.REACT_APP_BACKEND_URL;
  }
  return `${window.location.protocol}//${window.location.hostname}:8000`;
}
