import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { Maximize, Minimize, Minus, Plus, RotateCcw } from "lucide-react";
import { useFullscreen } from "../lib/useFullscreen";
import { COUNTRY_BY_CODE } from "../data/countries";
import { FLAGS } from "../data/flags";
import { MAP_SHAPES } from "../data/mapPaths";
const earthDayUrl = "/assets/earth-blue-marble.jpg";
const earthBumpUrl = "/assets/earth-topology.png";

/**
 * Kapagi's home globe: a real three.js sphere wrapped in the NASA Blue
 * Marble photographic earth texture (real continents, oceans, deserts,
 * forests and ice caps) with a topology bump map for terrain relief. A
 * transparent overlay sphere carries the Natural Earth country borders
 * and the gold home-country highlight, so the photo stays untouched
 * underneath. It spins on its own, drags to rotate, zooms with buttons /
 * wheel / pinch, and when the player has a home country that country
 * lights up gold with a pin on it and the player's profile chip rides
 * the pin around the globe. The default view is pulled back so the whole
 * globe reads clearly with its atmosphere halo around it.
 */

// Path space is equirectangular: x 0..960 -> lon -180..180, y 0..480 -> lat 90..-90.
const PATH_W = 960;
const PATH_H = 480;

/** Camera-distance zoom range. The floor is closer than the old 2.5 so
 *  players can actually inspect a region, and the cap is farther than
 *  the old 6 so the whole globe plus halo can sit in frame. */
const MIN_ZOOM = 2.3;
const MAX_ZOOM = 6.5;
const DEFAULT_ZOOM = 3.95;

/** Countries whose bbox centre is not a usable pin spot (antimeridian
 *  wrap, or no Natural Earth shape at all) get hand-set coordinates. */
const PIN_OVERRIDES: Record<string, { lon: number; lat: number }> = {
  fj: { lon: 178.4, lat: -17.7 },
  tv: { lon: 179.2, lat: -8.5 },
  vc: { lon: -61.2, lat: 13.25 },
};

export function countryLatLon(code: string): { lon: number; lat: number } | null {
  const override = PIN_OVERRIDES[code];
  if (override) return override;
  const shape = MAP_SHAPES[code];
  if (!shape) return null;
  const [x0, y0, x1, y1] = shape.bbox;
  return {
    lon: ((x0 + x1) / 2 / PATH_W) * 360 - 180,
    lat: 90 - ((y0 + y1) / 2 / PATH_H) * 180,
  };
}

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

/** Paint the transparent overlay texture: only the country borders and,
 *  when a player has joined, their home country filled in gold. It sits
 *  on a sphere a hair above the photographic earth so the real texture
 *  shows through everywhere else. Returns null when a 2D canvas is
 *  unavailable. */
function paintOverlayTexture(highlightCode: string | null): HTMLCanvasElement | null {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const sx = W / PATH_W;
  const sy = H / PATH_H;

  const draw = (code: string, fill: string | null, stroke: string, width: number) => {
    const shape = MAP_SHAPES[code];
    if (!shape) return;
    const path = new Path2D(shape.d);
    ctx.save();
    ctx.scale(sx, sy);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width / sx;
    ctx.stroke(path);
    ctx.restore();
  };

  // Borders only: a soft light line over the photo, no fill, so the real
  // terrain stays visible inside every country.
  for (const code of Object.keys(MAP_SHAPES)) {
    if (code !== highlightCode) draw(code, null, "rgba(235, 245, 255, 0.28)", 1.1);
  }
  if (highlightCode) {
    ctx.save();
    ctx.shadowColor = "rgba(255, 197, 49, 0.95)";
    ctx.shadowBlur = 26;
    draw(highlightCode, "rgba(255, 197, 49, 0.82)", "#ffe9a8", 2.4);
    ctx.restore();
    draw(highlightCode, "rgba(255, 197, 49, 0.82)", "#fff3c4", 1.5);
  }
  return canvas;
}

interface GlobeProps {
  /** ISO code of the player's home country, or null before they join. */
  countryCode: string | null;
  username: string | null;
}

export function Globe({ countryCode, username }: GlobeProps) {
  // The mount node is tracked as state, not just a ref: when full screen
  // falls back to the overlay, the tree is re-rendered through a portal
  // and React replaces the mount's DOM node. A plain ref would leave the
  // WebGL canvas attached to the detached old node — the globe would
  // vanish and never repaint. Keying the setup effect on the node itself
  // rebuilds the renderer inside whichever node is actually on screen.
  const [mountEl, setMountEl] = useState<HTMLDivElement | null>(null);
  const mountRef = useCallback((node: HTMLDivElement | null) => {
    setMountEl(node);
  }, []);
  const chipRef = useRef<HTMLDivElement>(null);
  // Default distance 3.95 (was 3.1): the view starts pulled back so the
  // whole globe, atmosphere included, reads clearly with room around it.
  const zoomRef = useRef<{ target: number; current: number }>({
    target: DEFAULT_ZOOM,
    current: DEFAULT_ZOOM,
  });
  const [error, setError] = useState<string | null>(null);
  const fs = useFullscreen<HTMLDivElement>();
  // The three.js group + its "home" rotation, so Reset can put the globe
  // back exactly where it started (facing the player's country).
  const spinRef = useRef<{ group: THREE.Group | null; home: { x: number; y: number } }>({
    group: null,
    home: { x: 0, y: 0 },
  });
  const [zoomPct, setZoomPct] = useState(100);
  const setZoomTarget = useCallback((next: number) => {
    const clamped = THREE.MathUtils.clamp(next, MIN_ZOOM, MAX_ZOOM);
    zoomRef.current.target = clamped;
    setZoomPct(Math.round((DEFAULT_ZOOM / clamped) * 100));
  }, []);
  const resetView = useCallback(() => {
    setZoomTarget(DEFAULT_ZOOM);
    const s = spinRef.current;
    if (s.group) s.group.rotation.set(s.home.x, s.home.y, 0);
  }, [setZoomTarget]);

  const country = countryCode ? COUNTRY_BY_CODE[countryCode] : undefined;

  useEffect(() => {
    const mount = mountEl;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setError("This device could not start WebGL, so the globe cannot spin here.");
      return;
    }
    const overlayCanvas = paintOverlayTexture(countryCode);
    if (!overlayCanvas) {
      setError("The globe texture could not be drawn on this device.");
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute(
      "aria-label",
      country
        ? `Spinning 3D globe with ${country.name} highlighted and pinned`
        : "Spinning 3D globe of the Earth",
    );

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, zoomRef.current.current);

    // Real photographic earth: NASA Blue Marble day texture for the
    // surface colour, the matching topology map as a bump map so
    // mountain ranges and ocean ridges catch the light.
    const loader = new THREE.TextureLoader();
    const earthTexture = loader.load(earthDayUrl);
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    earthTexture.anisotropy = 8;
    const bumpTexture = loader.load(earthBumpUrl);
    bumpTexture.anisotropy = 4;

    const overlayTexture = new THREE.CanvasTexture(overlayCanvas);
    overlayTexture.colorSpace = THREE.SRGBColorSpace;
    overlayTexture.anisotropy = 8;

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 96),
      new THREE.MeshStandardMaterial({
        map: earthTexture,
        bumpMap: bumpTexture,
        bumpScale: 0.18,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    globeGroup.add(sphere);

    // Borders + gold highlight on a shell just above the photo surface.
    const overlay = new THREE.Mesh(
      new THREE.SphereGeometry(1.004, 96, 96),
      new THREE.MeshBasicMaterial({ map: overlayTexture, transparent: true, depthWrite: false }),
    );
    globeGroup.add(overlay);

    // A quiet starfield far behind the globe sells the space setting and
    // keeps the pulled-back framing from feeling empty.
    const starCount = 1100;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(28 + Math.random() * 30);
      starPos[i * 3] = v.x;
      starPos[i * 3 + 1] = v.y;
      starPos[i * 3 + 2] = v.z;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.14, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false }),
    );
    scene.add(stars);

    // Atmosphere: fresnel shell, additive, drawn on the back side.
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.14, 48, 48),
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.5);
            gl_FragColor = vec4(0.18, 0.48, 1.0, 1.0) * intensity;
          }`,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    );
    scene.add(atmosphere);

    // Pin + profile anchor for the player's home country. The pin is
    // deliberately modest — head, ring and stem are sized so several
    // players from the same country can stand pins side by side on it
    // without swamping the country or each other.
    let pinAnchor: THREE.Object3D | null = null;
    const pinPos = countryCode ? countryLatLon(countryCode) : null;
    if (pinPos) {
      const group = new THREE.Group();
      const surface = latLonToVec3(pinPos.lat, pinPos.lon, 1);
      const tip = surface.clone().multiplyScalar(1.0);
      const headPos = surface.clone().multiplyScalar(1.11);
      group.position.copy(tip);
      group.lookAt(headPos.clone().multiplyScalar(2));
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, 0.085, 8),
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4 }),
      );
      stem.rotation.x = Math.PI / 2;
      stem.position.z = 0.0425;
      group.add(stem);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 20, 20),
        new THREE.MeshStandardMaterial({
          color: "#ff5c9e",
          emissive: "#ff5c9e",
          emissiveIntensity: 0.9,
          roughness: 0.3,
        }),
      );
      head.position.z = 0.098;
      group.add(head);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.028, 0.004, 10, 32),
        new THREE.MeshStandardMaterial({
          color: "#ffc531",
          emissive: "#ffc531",
          emissiveIntensity: 0.7,
        }),
      );
      ring.position.z = 0.003;
      group.add(ring);
      globeGroup.add(group);
      pinAnchor = head;
      // Start with the home country facing the player.
      globeGroup.rotation.y = -((pinPos.lon * Math.PI) / 180) - Math.PI / 2;
      globeGroup.rotation.x = THREE.MathUtils.clamp((pinPos.lat * Math.PI) / 180 / 2.4, -0.5, 0.5);
    }

    spinRef.current = {
      group: globeGroup,
      home: { x: globeGroup.rotation.x, y: globeGroup.rotation.y },
    };

    scene.add(new THREE.AmbientLight(0xbfd4ff, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(4, 2.5, 3.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x2f7bff, 1.1);
    rim.position.set(-4, -1, -3);
    scene.add(rim);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // On a tall, narrow frame (a phone in full screen) the default
      // vertical FOV crops the globe at the sides. Widen the vertical
      // FOV as the frame narrows so the horizontal field always matches
      // the landscape framing and the whole globe stays in view.
      camera.fov =
        camera.aspect >= 1
          ? 42
          : Math.min(
              78,
              (2 * Math.atan(Math.tan((21 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI,
            );
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Interaction: drag to spin (with inertia), wheel + pinch to zoom.
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velY = 0;
    let velX = 0;
    let lastInteract = performance.now();
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;

    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchDist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      }
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = 0;
      velX = 0;
      lastInteract = performance.now();
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || !pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastInteract = performance.now();
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (pinchDist > 0) {
          setZoomTarget(zoomRef.current.target * (pinchDist / d));
        }
        pinchDist = d;
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.005;
      velX = dy * 0.003;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = THREE.MathUtils.clamp(globeGroup.rotation.x + velX, -0.65, 0.65);
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) dragging = false;
      lastInteract = performance.now();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Proportional to the scroll amount, so trackpads zoom smoothly
      // and a mouse notch lands at a predictable step.
      setZoomTarget(zoomRef.current.target * Math.exp(e.deltaY * 0.0016));
      lastInteract = performance.now();
    };
    const onDblClick = () => {
      setZoomTarget(zoomRef.current.target - 0.7);
      lastInteract = performance.now();
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("dblclick", onDblClick);

    const camDir = new THREE.Vector3();
    const worldPos = new THREE.Vector3();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      try {
        const now = performance.now();
        if (!dragging) {
          globeGroup.rotation.y += velY;
          globeGroup.rotation.x = THREE.MathUtils.clamp(globeGroup.rotation.x + velX, -0.65, 0.65);
          velY *= 0.94;
          velX *= 0.94;
          if (!reduced && now - lastInteract > 2600 && Math.abs(velY) < 0.002) {
            globeGroup.rotation.y += 0.0016;
          }
        }
        zoomRef.current.current += (zoomRef.current.target - zoomRef.current.current) * 0.12;
        camera.position.z = zoomRef.current.current;
        renderer.render(scene, camera);

        // Ride the profile chip on the pin; fade it out on the far side.
        const chip = chipRef.current;
        if (chip && pinAnchor) {
          pinAnchor.getWorldPosition(worldPos);
          camDir.copy(camera.position).normalize();
          const facing = worldPos.clone().normalize().dot(camDir);
          const projected = worldPos.clone().project(camera);
          const w = mount.clientWidth;
          const h = mount.clientHeight;
          chip.style.left = `${((projected.x + 1) / 2) * w}px`;
          chip.style.top = `${((-projected.y + 1) / 2) * h}px`;
          chip.style.opacity = facing > 0.22 ? String(Math.min(1, (facing - 0.22) * 4)) : "0";
          chip.style.pointerEvents = "none";
        }
      } catch {
        // A single bad frame must not kill the loop.
      }
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      if (spinRef.current.group === globeGroup) spinRef.current.group = null;
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("dblclick", onDblClick);
      earthTexture.dispose();
      bumpTexture.dispose();
      overlayTexture.dispose();
      starGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // Rebuild when the pinned country changes so the highlight repaints,
    // and when the mount node itself is replaced (the full-screen
    // overlay portal swaps it) so the canvas lands in the live node.
  }, [mountEl, countryCode, country, setZoomTarget]);

  const zoomBy = (dir: 1 | -1) => {
    setZoomTarget(zoomRef.current.target + dir * 0.5);
  };

  const btnCls =
    "flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#0d1220]/80 text-white backdrop-blur transition hover:bg-white/10";
  // The caption is one short line, set by Joe — no pin talk. The
  // controls hint rides underneath as its own small line.
  const caption = "Join people competing to show how well they know the world.";
  const hint = "Drag to spin, scroll or pinch to zoom, or open it full screen.";
  const controls = (
    <>
      <span
        className="font-mono2 mr-0.5 hidden rounded-full bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white min-[420px]:block"
        aria-label={`Globe zoom level, ${zoomPct} percent`}
      >
        {zoomPct}%
      </span>
      <button type="button" aria-label="Zoom in on the globe" onClick={() => zoomBy(-1)} className={btnCls}>
        <Plus size={18} />
      </button>
      <button type="button" aria-label="Zoom out from the globe" onClick={() => zoomBy(1)} className={btnCls}>
        <Minus size={18} />
      </button>
      <button type="button" aria-label="Reset globe view" onClick={resetView} className={btnCls}>
        <RotateCcw size={17} />
      </button>
      <button
        type="button"
        aria-label={fs.isFull ? "Exit full screen globe" : "Make the globe full screen"}
        onClick={() => void fs.toggle()}
        className={btnCls}
      >
        {fs.isFull ? <Minimize size={18} /> : <Maximize size={18} />}
      </button>
    </>
  );

  const tree = (
    <div
      ref={fs.ref}
      className={
        fs.isFull
          ? `flex flex-col bg-[#0d1220] p-3 sm:p-5 ${fs.overlayFull ? "fixed inset-0 z-[80] h-dvh" : "h-full"}`
          : "relative"
      }
    >
      <div
        ref={mountRef}
        className={
          fs.isFull
            ? "relative min-h-0 w-full flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
            : "relative aspect-[4/3] w-full cursor-grab overflow-hidden active:cursor-grabbing sm:aspect-[16/9]"
        }
        aria-hidden={error ? "true" : undefined}
      >
        {country && username && (
          <div
            ref={chipRef}
            className="absolute z-10 -translate-x-1/2 -translate-y-[135%] opacity-0"
          >
            <div className="flex max-w-[86vw] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--gold)]/60 bg-[#0d1220]/90 py-1 pl-1 pr-2.5 shadow-lg shadow-black/50 backdrop-blur sm:gap-2 sm:py-1.5 sm:pl-1.5 sm:pr-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--pink)] text-[11px] font-bold text-white sm:h-7 sm:w-7 sm:text-xs">
                {username.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-28 truncate text-xs font-semibold text-white sm:max-w-none sm:text-sm">{username}</span>
              <img
                src={FLAGS[country.code]}
                alt={`Flag of ${country.name}`}
                className="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-white/30"
              />
              <span className="hidden text-xs text-[var(--dim)] min-[420px]:inline sm:text-sm">{country.name}</span>
            </div>
          </div>
        )}
        {!fs.isFull && (
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">{controls}</div>
        )}
      </div>
      {error && (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-[var(--dim)]">
          {error}
        </p>
      )}
      {fs.isFull ? (
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="sm:max-w-[62%]">
            <p className="text-sm font-medium leading-snug text-white">{caption}</p>
            <p className="mt-1 text-xs leading-snug text-[var(--dim)]">{hint}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">{controls}</div>
        </div>
      ) : (
        /* On phones the caption drops below the globe in normal flow:
           overlaid, its column and the control buttons collide and bury
           the globe. From sm up it overlays the bottom-left. */
        <div className="mt-2 px-1 sm:absolute sm:bottom-3 sm:left-3 sm:mt-0 sm:max-w-[45%] sm:px-0">
          <p className="text-sm font-medium leading-snug text-white">{caption}</p>
          <p className="mt-1 text-xs leading-snug text-[var(--dim)]">{hint}</p>
        </div>
      )}
    </div>
  );
  return fs.overlayFull ? createPortal(tree, document.body) : tree;
}
