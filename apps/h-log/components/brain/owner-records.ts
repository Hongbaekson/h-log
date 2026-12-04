export const messages: Record<string, string> = {
  invalid_review: "다시 확인할 이유와 메모 길이(500자 이내)를 확인해 주세요.",
  invalid_draft: "제목과 원문, 출처·질문의 빈 값이나 중복, 각 항목의 길이를 확인해 주세요.",
  invalid_link: "자기 자신이나 없는 기록에는 연결할 수 없습니다. 연결 대상을 다시 골라 주세요.",
  public_copy_required: "공개용 제목·요약·본문을 모두 적어 주세요.",
  public_copy_blocked: "공개용 내용에 연락처, 내부 주소나 비공개 식별자가 있는지 확인해 주세요.",
  revision_conflict: "다른 창에서 먼저 수정했습니다. 입력한 내용을 따로 보관한 뒤 기록을 다시 열어 주세요.",
  request_too_large: "입력한 내용이 너무 깁니다. 기록을 나눠서 저장해 주세요.",
  storage_unavailable: "저장소에 연결하지 못했습니다. 입력한 내용은 이 화면에 남아 있습니다.",
  command_metadata_required: "화면이 이전 버전입니다. 입력한 내용을 따로 보관한 뒤 새로고침해 주세요.",
  invalid_command_metadata: "요청을 확인할 수 없습니다. 입력한 내용을 따로 보관한 뒤 새로고침해 주세요.",
  command_revision_conflict: "다른 창에서 저장하거나 공개 여부를 바꿨습니다. 입력한 내용을 따로 보관한 뒤 기록을 다시 열어 주세요.",
  command_conflict: "같은 요청으로 다른 내용을 보낼 수 없습니다. 입력한 내용을 따로 보관한 뒤 기록을 다시 열어 주세요.",
};
export class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
export async function request<T>(path = "", command?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/admin/brain/records${path}`, {
    cache: "no-store", signal,
    ...(command ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(command) } : {}),
  });
  if ([401, 403, 404].includes(response.status)) throw new RequestError("접근 권한이나 기록을 확인할 수 없습니다. 화면을 다시 열어 주세요.", response.status);
  const result = await response.json();
  if (!response.ok) throw new RequestError(messages[result.error] ?? "요청을 처리하지 못했습니다. 입력한 내용은 이 화면에 남아 있습니다.", response.status);
  return result as T;
}
