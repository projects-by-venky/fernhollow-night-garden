import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

import cameraPath from "@/assets/valley/camera-path07.glb.asset.json";
import dustTexture from "@/assets/valley/dust-particle.png.asset.json";
import ambientAudio from "@/assets/valley/audio/ge-ambient.mp3.asset.json";
import summerFlowers from "@/assets/valley/flowers/pool_summer.png.asset.json";
import winterFlowers from "@/assets/valley/flowers/pool_winter.png.asset.json";
import rayOne from "@/assets/valley/rays/ray1.png.asset.json";
import rayTwo from "@/assets/valley/rays/ray2.png.asset.json";
import rayThree from "@/assets/valley/rays/ray3.png.asset.json";
import terrainTexture from "@/assets/valley/terrain.png.asset.json";
import vignetteTexture from "@/assets/valley/vignette.png.asset.json";

type ValleyEngine = {
  startHoverTransition: () => void;
  stopHoverTransition: () => void;
  destroy: () => void;
};

type ValleyAudioStore = {
  initAudio: () => Promise<void>;
  isInitialized: boolean;
  toggleMute: () => boolean;
  destroy: () => void;
};

declare global {
  interface Window {
    __req?: (id: number) => unknown;
    __GE?: {
      et: () => new (
        element: HTMLElement,
        onLoaded: () => void,
        onIntroDone: () => void,
      ) => ValleyEngine;
      Y: () => () => ValleyAudioStore;
    };
    webpackChunk_N_E?: unknown[];
  }
}

const ASSETS: Record<string, string> = {
  "valley/camera-path07.glb": `${cameraPath.url}?name=camera-path.glb`,
  "valley/flowers/pool_summer.png": summerFlowers.url,
  "valley/flowers/pool_winter.png": winterFlowers.url,
  "valley/vignette.png": vignetteTexture.url,
  "valley/dust-particle.png": dustTexture.url,
  "valley/rays/ray1.png": rayOne.url,
  "valley/rays/ray2.png": rayTwo.url,
  "valley/rays/ray3.png": rayThree.url,
  "valley/terrain.png": terrainTexture.url,
  "valley/audio/ge-ambient.mp3": ambientAudio.url,
};

const ENGINE_CHUNKS = [
  "webpack-a76c04a7ba9aa4ef.js",
  "fd9d1056-76aadce26f555392.js",
  "123-3b7f3df3cc5866d7.js",
  "450-96e2a31dde902aa5.js",
  "567-6466d5cc81546a43.js",
  "340-4c85e05b44fc7370.js",
  "15-91b52fecfdd8e21a.js",
  "780-35f43a00462f78e8.js",
  "419-c9aec889e32d9e7b.js",
  "131-8efcfd03f067c029.js",
  "app/layout-681f1a9fe4dd4628.js",
  "4b5b508e-6dceef0b9f02cb18.js",
  "8-5234b317a5794281.js",
  "785-3ec288b614fa287f.js",
  "b536a0f1-51636bd4ac051d8f.js",
  "596-40a806be0d0d2bb3.js",
];

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Unable to load valley script: ${src}`));
    document.head.append(script);
  });
}

function loadOriginalEngine(): Promise<void> {
  if (window.__GE && window.__req) return Promise.resolve();

  const prefix = "https://gladeye.com/_next/static/chunks/";
  const load = async () => {
    for (const chunk of ENGINE_CHUNKS) {
      await loadScript(`${prefix}${chunk}`);
    }

    const webpack = window.webpackChunk_N_E;
    if (!webpack) throw new Error("The original valley runtime did not start.");
    await loadScript("/fern-valley-engine.js");
    webpack.push([[90001], {}, (require: unknown) => {
      window.__req = require as (id: number) => unknown;
    }]);
    if (!window.__req) throw new Error("The original valley runtime did not start.");
    window.__req?.(889);
  };

  return load().catch((error: unknown) => {
    throw error;
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function Fernhollow() {
  const valleyRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ValleyEngine | null>(null);
  const audioStoreRef = useRef<(() => ValleyAudioStore) | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [hasIntro, setHasIntro] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let engine: ValleyEngine | null = null;
    const valleyElement = valleyRef.current;
    if (!valleyElement) return;

    // The loader covers the page in black; if the external valley runtime hangs
    // (blocked network, no WebGL), lift it anyway so the site stays visible.
    const failsafe = setTimeout(() => {
      if (!isCancelled) {
        setIsReady(true);
        setHasIntro(true);
      }
    }, 12000);

    const start = async () => {
      try {
        await withTimeout(loadOriginalEngine(), 15000, "The valley runtime");
        if (isCancelled || !window.__GE || !window.__req) return;

        const Valley = window.__GE.et();
        if (typeof Valley !== "function") {
          throw new Error("The original valley scene is not available.");
        }

        engine = new Valley(
          valleyElement,
          () => {
            setIsReady(true);
          },
          () => setHasIntro(true),
        );
        engineRef.current = engine;
        const audioStore = window.__GE.Y();
        audioStoreRef.current = audioStore;
        void audioStore().initAudio();
      } catch (error) {
        console.error("Fernhollow valley failed to load", error);
        setLoadError(true);
        setIsReady(true);
        setHasIntro(true);
      }
    };

    void start();

    return () => {
      isCancelled = true;
      clearTimeout(failsafe);
      engine?.destroy();
      engineRef.current = null;
      audioStoreRef.current?.().destroy();
      audioStoreRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const store = audioStoreRef.current?.();
    if (!store?.isInitialized) return;
    setIsMuted(store.toggleMute());
  };

  return (
    <main className="fern-page">
      <div className="fern-valley" ref={valleyRef} aria-hidden="true">
        <div className="js-canvas-container" />
      </div>

      <div className={`fern-ui${hasIntro ? " fern-ui--on" : ""}`}>
        <header className="fern-header">
          <a className="fern-wordmark" href="#" aria-label="Fernhollow home">
            Fernhollow
          </a>
          <nav className="fern-nav" aria-label="Main navigation">
            <a href="#">Work</a>
            <a href="#">About</a>
            <a href="#">Journal</a>
            <a className="fern-pill" href="#">Let’s talk</a>
          </nav>
        </header>

        <section className="fern-hero" aria-labelledby="fern-title">
          <h1 id="fern-title">Grown, not built.</h1>
          <p className="fern-caption">Rooted in nature.<br />Built for what’s next.</p>
          <a
            className="fern-go"
            href="#"
            aria-label="See our work"
            onPointerEnter={() => engineRef.current?.startHoverTransition()}
            onPointerLeave={() => engineRef.current?.stopHoverTransition()}
          >
            <ArrowRight aria-hidden="true" />
          </a>
        </section>

        <div className="fern-corner">
          <span>Scroll to wander</span>
          <i aria-hidden="true" />
          <Button
            variant="ghost"
            size="icon"
            className="fern-sound"
            type="button"
            aria-pressed={!isMuted}
            aria-label={isMuted ? "Turn ambient sound on" : "Turn ambient sound off"}
            onClick={toggleSound}
          >
            {isMuted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {loadError && (
        <div className="fern-engine-notice" role="status">
          The valley could not connect right now. Refresh to wander again.
        </div>
      )}

      <div className={`fern-loader${isReady ? " fern-loader--gone" : ""}`} aria-hidden="true">
        <span />
      </div>
    </main>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fernhollow" },
      {
        name: "description",
        content: "A regenerative design studio. Wander through a night valley of flowers that grows as you move.",
      },
      { property: "og:title", content: "Fernhollow" },
      {
        property: "og:description",
        content: "A regenerative design studio. Wander through a night valley of flowers that grows as you move.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Antonio:wght@400&family=Manrope:wght@400;500&display=swap",
      },
    ],
  }),
  component: Fernhollow,
});