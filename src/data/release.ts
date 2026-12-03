// Current release (live termic.dev on 2026-12-03). Bump on every release.
const version = "2.5.10";
const base = `https://github.com/simion/termic/releases/download/v${version}`;
export const REL = {
  version,
  exe: `${base}/Termic_${version}_x64-setup.exe`,
  appimage: `${base}/Termic_${version}_amd64.AppImage`,
  latest: "https://github.com/simion/termic/releases/latest",
};
export const LINKS = {
  github: "https://github.com/simion/termic",
  testflight: "https://testflight.apple.com/join/SqxhPr6a",
  play: "https://play.google.com/store/apps/details?id=dev.termic.remote",
};
