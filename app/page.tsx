"use client";

import dynamic from "next/dynamic";

// The game is fully client-side: it reads localStorage, speaks with the
// device voice, synthesizes sound with WebAudio, and renders a WebGL
// globe. Server rendering would only produce hydration mismatches, so the
// app mounts in the browser only. There is no server code in this project.
const App = dynamic(() => import("../src/App").then((m) => m.App), {
  ssr: false,
  loading: () => (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0d1220",
        color: "#eef1f8",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      Loading Kapagi…
    </div>
  ),
});

export default function Home() {
  return <App />;
}
