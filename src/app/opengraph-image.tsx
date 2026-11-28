import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/data/site";
import { PROFILE_IMAGE } from "@/lib/seo";

/* Rendered once at build time, so the shared host never draws it. */
export const alt = `${site.name}, ${site.role} in ${site.location}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#060606";
const FG = "#f3f3f3";
const MUTED = "#8a8a8a";
const ACCENT = "#dfff00";

export default async function OpenGraphImage() {
  const portrait = await readFile(join(process.cwd(), "public", PROFILE_IMAGE));
  const portraitSrc = `data:image/png;base64,${portrait.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, color: FG }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0 56px 72px", width: 700 }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: MUTED, textTransform: "uppercase" }}>
            Portfolio
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 0.92, letterSpacing: -4 }}>LEVI</div>
            <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 0.92, letterSpacing: -4 }}>GATIMU</div>
            <div style={{ display: "flex", marginTop: 36 }}>
              <div style={{ background: ACCENT, color: BG, fontSize: 34, fontWeight: 700, padding: "8px 18px", textTransform: "uppercase", letterSpacing: 1 }}>
                {site.role}
              </div>
            </div>
            <div style={{ marginTop: 22, fontSize: 28, color: MUTED }}>{`Full-stack · ${site.location}`}</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 600 }}>levigatimu.com</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "flex-end", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portraitSrc} width={500} height={500} alt="" style={{ objectFit: "contain" }} />
        </div>
      </div>
    ),
    size,
  );
}
