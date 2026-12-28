import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Pantulan ruangan untuk logam dan kaca. */
export function Pantulan({ kuat }: { kuat: number }) {
  const { gl, scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const p = new PMREMGenerator(gl);
    const t = p.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = t.texture;
    scene.environmentIntensity = kuat;
    invalidate();
    return () => { t.dispose(); p.dispose(); };
  }, [gl, scene, invalidate, kuat]);
  return null;
}
