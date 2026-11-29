import type { Message } from "../../i18n.ts";

// The voice step of first run. Every key starts with "agent" and then this part's name.
export const hi = {
  agentFirstRunTitle: "बोलकर भरें",
  agentFirstRunBody: "आप बोलिए। मैं आपका नाम, काम और जगह पूछकर भर दूँगा।",
  agentFirstRunGo: "बोलना शुरू करें",
  agentFirstRunTap: "टैप से भरें",
} satisfies Record<string, Message>;

export const en: Record<keyof typeof hi, Message> = {
  agentFirstRunTitle: "Fill this in by talking",
  agentFirstRunBody: "Just talk. I will ask for your name, your work and your place, and fill them in.",
  agentFirstRunGo: "Start talking",
  agentFirstRunTap: "Fill in by tap",
};

export const ta: Record<keyof typeof hi, Message> = {
  agentFirstRunTitle: "பேசியே நிரப்புங்கள்",
  agentFirstRunBody: "நீங்கள் பேசுங்கள். உங்கள் பெயர், வேலை, இடத்தைக் கேட்டு நான் நிரப்புகிறேன்.",
  agentFirstRunGo: "பேசத் தொடங்குங்கள்",
  agentFirstRunTap: "தட்டி நிரப்புங்கள்",
};
