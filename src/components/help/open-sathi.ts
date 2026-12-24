/** Open Sathi's chat popup from anywhere (it is a chat in the chat dock): `openSathi("optional question")`. */
export function openSathi(question?: string) {
  window.dispatchEvent(new CustomEvent("nd:sathi", { detail: { question } }));
}
