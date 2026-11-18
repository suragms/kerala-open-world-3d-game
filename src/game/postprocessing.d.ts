// Type declarations for Three.js r180 examples/jsm post-processing modules.
// @types/three does not ship these; declare the surface we use for dynamic imports.
declare module "three/examples/jsm/postprocessing/EffectComposer" {
  export class EffectComposer {
    constructor(renderer: any);
    render(): void;
    addPass(pass: any): void;
    insertPass(pass: any, index: number): void;
    removePass(pass: any): void;
    pixelRatio: number;
    width: number;
    height: number;
  }
}
declare module "three/examples/jsm/postprocessing/RenderPass" {
  export class RenderPass {
    constructor(scene: any, camera: any);
  }
}
declare module "three/examples/jsm/postprocessing/ShaderPass" {
  export class ShaderPass {
    constructor(material: any);
    uniforms: Record<string, { value: any }>;
  }
}
declare module "three/examples/jsm/postprocessing/SSAOPass" {
  export class SSAOPass {
    constructor(scene: any, camera: any, width?: number, height?: number);
    radius: number;
    output: number;
    samples: number;
  }
}
declare module "three/examples/jsm/postprocessing/FXAAPass" {
  export class FXAAPass {
    constructor(width?: number, height?: number);
  }
}
declare module "three/examples/jsm/postprocessing/BloomPass" {
  export class BloomPass {
    constructor(strength?: number, radius?: number, threshold?: number);
  }
}