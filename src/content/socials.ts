export interface Social {
  id: string;
  label: string;
  handle: string;
  url: string;
}

export const socials: Social[] = [
  { id: "youtube", label: "YouTube", handle: "@shaizfr", url: "https://www.youtube.com/@shaizfr" },
  {
    id: "instagram",
    label: "Instagram",
    handle: "shaizaanvaliyani",
    url: "https://www.instagram.com/shaizaanvaliyani/",
  },
  { id: "tiktok", label: "TikTok", handle: "@shaizaanvaliyani", url: "https://www.tiktok.com/@shaizaanvaliyani" },
  { id: "x", label: "X", handle: "@shaizaanvali", url: "https://x.com/shaizaanvali" },
  { id: "github", label: "GitHub", handle: "shaizaanv", url: "https://github.com/shaizaanv" },
  { id: "codeforces", label: "Codeforces", handle: "shaizaan", url: "https://codeforces.com/profile/shaizaan" },
];

export const email = "shaizaanv@gmail.com";
