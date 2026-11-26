import type { ReactElement } from "react";
import { PING } from "@time-tracking/shared";

export default function Page(): ReactElement {
  return (
    <main>
      <h1>Time Tracking</h1>
      <p>Frontend skeleton — shared ping: {PING}</p>
    </main>
  );
}
