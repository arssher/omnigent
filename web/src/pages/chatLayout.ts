// All chat-column elements share this width to stay aligned: the responsive
// default, or wider when the Chat width setting asks for more room.
export const CHAT_COLUMN_WIDTH =
  "max-w-[var(--chat-column-width)] [--chat-column-auto-width:48rem] min-[1921px]:[--chat-column-auto-width:56rem] min-[2561px]:[--chat-column-auto-width:clamp(64rem,40vw,100rem)] [--chat-column-width:max(var(--chat-column-auto-width),var(--chat-column-min-width,0px))]";
