import { computeLayoutReply, type LayoutRequest } from "../../lib/brain-layout-worker.ts";

self.onmessage = ({data}: MessageEvent<LayoutRequest>) => {
  const reply = computeLayoutReply(data);
  self.postMessage(reply, {transfer:[reply.positions.buffer]});
};
