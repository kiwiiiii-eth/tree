import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import type { OrnamentKind } from '../scene/ornaments';
import type { CustomThemePalette, TopperKind } from '../scene/toppers';
import {
  createTreeScene,
  type LightBrightness,
  type ThemeMode,
  type TreeFormation,
  type TreeSceneHandle,
} from '../scene/treeScene';

export interface TreeCanvasRef {
  rotateBy: (deltaRadians: number) => void;
  setGestureRotationState: (active: boolean, coastVelocity?: number, coastDamping?: number) => void;
  autoPlaceOrnament: (kind: OrnamentKind) => boolean;
  clearOrnaments: () => void;
  getOrnamentCount: () => number;
  triggerSheepParade: () => void;
  triggerXFlash: () => void;
  setPinchPreview: (active: boolean, kind: OrnamentKind, normX: number, normY: number) => void;
  commitPinchOrnament: (kind: OrnamentKind, normX: number, normY: number) => boolean;
  setSnowWind: (active: boolean, density: number, windX: number) => void;
  captureTreeDataUrl: () => string;
  resetScene: () => void;
  resetCamera: () => void;
}

interface TreeCanvasProps {
  theme: ThemeMode;
  brightness: LightBrightness;
  formation: TreeFormation;
  autoRotate: boolean;
  snowEnabled: boolean;
  selectedOrnament: OrnamentKind | null;
  topper: TopperKind;
  customTopperUrl: string | null;
  customPalette: CustomThemePalette | null;
  angryMode: boolean;
  onOrnamentCountChange: (count: number) => void;
  onOrnamentLimitReached: () => void;
  onSheepCountChange: (count: number) => void;
}

export const TreeCanvas = forwardRef<TreeCanvasRef, TreeCanvasProps>(function TreeCanvas(
  {
    theme,
    brightness,
    formation,
    autoRotate,
    snowEnabled,
    selectedOrnament,
    topper,
    customTopperUrl,
    customPalette,
    angryMode,
    onOrnamentCountChange,
    onOrnamentLimitReached,
    onSheepCountChange,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TreeSceneHandle | null>(null);
  const callbacksRef = useRef({ onOrnamentCountChange, onOrnamentLimitReached, onSheepCountChange });
  callbacksRef.current = { onOrnamentCountChange, onOrnamentLimitReached, onSheepCountChange };

  const initialOptionsRef = useRef({
    theme,
    brightness,
    formation,
    autoRotate,
    snowEnabled,
    selectedOrnament,
    topper,
    customTopperUrl,
    customPalette,
    angryMode,
  });

  useImperativeHandle(ref, () => ({
    rotateBy(deltaRadians: number) {
      sceneRef.current?.rotateBy(deltaRadians);
    },
    setGestureRotationState(active: boolean, coastVelocity = 0, coastDamping = 5.2) {
      sceneRef.current?.setGestureRotationState(active, coastVelocity, coastDamping);
    },
    autoPlaceOrnament(kind: OrnamentKind) {
      return sceneRef.current?.autoPlaceOrnament(kind) ?? false;
    },
    clearOrnaments() {
      sceneRef.current?.clearOrnaments();
    },
    getOrnamentCount() {
      return sceneRef.current?.getOrnamentCount() ?? 0;
    },
    triggerSheepParade() {
      sceneRef.current?.triggerSheepParade();
    },
    triggerXFlash() {
      sceneRef.current?.triggerXFlash();
    },
    setPinchPreview(active: boolean, kind: OrnamentKind, normX: number, normY: number) {
      sceneRef.current?.setPinchPreview(active, kind, normX, normY);
    },
    commitPinchOrnament(kind: OrnamentKind, normX: number, normY: number) {
      return sceneRef.current?.commitPinchOrnament(kind, normX, normY) ?? false;
    },
    setSnowWind(active: boolean, density: number, windX: number) {
      sceneRef.current?.setSnowWind(active, density, windX);
    },
    captureTreeDataUrl() {
      return sceneRef.current?.captureTreeDataUrl() ?? '';
    },
    resetScene() {
      sceneRef.current?.resetScene();
    },
    resetCamera() {
      sceneRef.current?.resetCamera();
    },
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handle = createTreeScene(el, initialOptionsRef.current, {
      onOrnamentCountChange: (count) => callbacksRef.current.onOrnamentCountChange(count),
      onOrnamentLimitReached: () => callbacksRef.current.onOrnamentLimitReached(),
      onSheepCountChange: (count) => callbacksRef.current.onSheepCountChange(count),
    });
    sceneRef.current = handle;

    return () => {
      handle.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setOptions({
      theme,
      brightness,
      formation,
      autoRotate,
      snowEnabled,
      selectedOrnament,
      topper,
      customTopperUrl,
      customPalette,
      angryMode,
    });
  }, [
    theme,
    brightness,
    formation,
    autoRotate,
    snowEnabled,
    selectedOrnament,
    topper,
    customTopperUrl,
    customPalette,
    angryMode,
  ]);

  return (
    <div
      ref={containerRef}
      onDoubleClick={() => {
        if (!selectedOrnament) sceneRef.current?.resetCamera();
      }}
      className="h-full w-full select-none"
      role="img"
      aria-label="可拖曳旋轉並點擊掛置飾品的 3D 粒子聖誕樹場景"
    />
  );
});
