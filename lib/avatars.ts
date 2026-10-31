// ============================================================
// SCOREUP TOEIC - Avatar Constants & Helpers
// ============================================================

export const BOY_AVATARS = [
  "boy-01.png",
  "boy-02.png",
  "boy-03.png",
  "boy-04.png",
  "boy-05.png",
  "boy-07.png",
  "boy-08.png",
  "boy-09.png",
  "boy-10.png",
  "boy-11.png",
  "boy-12.png",
  "boy-13.png",
  "boy-16.png",
  "boy-17.png",
  "boy-18.png",
  "boy-19.png",
].map((file) => `/avatar-user/boy/${file}`);

export const GIRL_AVATARS = Array.from(
  { length: 20 },
  (_, i) => `/avatar-user/girl/girl-${String(i + 1).padStart(2, "0")}.png`
);

export const AVATAR_BG_COLORS = [
  "#FEF3C7", // Vàng kem pastel
  "#E0F2FE", // Xanh da trời pastel
  "#DCFCE7", // Xanh bạc hà pastel
  "#FCE7F3", // Hồng pastel
  "#EDE9FE", // Tím lavender
  "#FFEDD5", // Cam đào pastel
  "#F1F5F9", // Xám bạc sáng
  "#D9F99D", // Xanh chanh tươi
  "#0B2F64", // Xanh navy ScoreUp
  "#FFB800", // Vàng đậm ScoreUp
];

export function parseAvatarInfo(photoURL?: string | null): { avatarUrl: string | null; avatarBg: string } {
  if (!photoURL) {
    return { avatarUrl: null, avatarBg: "transparent" };
  }
  const [url, query] = photoURL.split("?");
  const bg = query ? new URLSearchParams(query).get("bg") || "transparent" : "transparent";
  return { avatarUrl: url, avatarBg: bg };
}

export function buildAvatarPhotoURL(avatarPath: string, bgHex: string): string {
  return `${avatarPath}?bg=${encodeURIComponent(bgHex)}`;
}
