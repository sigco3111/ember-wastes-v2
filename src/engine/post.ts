import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, GodRaysEffect, HueSaturationEffect, BrightnessContrastEffect, NoiseEffect, BlendFunction, KernelSize } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
export interface Quality { simple?: boolean; ao: boolean; rays: boolean; shadow: number; grass: number; scale: number; lights: number }
export const QUALITY: Record<string, Quality> = {
  low: { simple: true, ao: false, rays: false, shadow: 1024, grass: 7000, scale: .72, lights: 3 }, medium: { ao: true, rays: false, shadow: 2048, grass: 34000, scale: 1, lights: 6 },
  high: { ao: true, rays: true, shadow: 4096, grass: 70000, scale: 1, lights: 8 }, ultra: { ao: true, rays: true, shadow: 4096, grass: 120000, scale: 1.25, lights: 10 },
};
export class Post {
  c?: EffectComposer; ao: any; rays?: GodRaysEffect;
  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, private cam: THREE.PerspectiveCamera, q: Quality, sun: THREE.Mesh) {
    if (q.simple) {
      r.setPixelRatio(q.scale);
      r.shadowMap.enabled = false;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      return;
    }
    this.c = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); this.c.addPass(new RenderPass(scene, cam));
    if (q.ao) { this.ao = new N8AOPostPass(scene, cam, innerWidth, innerHeight); Object.assign(this.ao.configuration, { aoRadius: 1.6, distanceFalloff: .8, intensity: 2.6, halfRes: true, depthAwareUpsampling: true, gammaCorrection: false }); this.ao.configuration.color.set(0x140806); this.ao.setQualityMode('Medium'); this.c.addPass(this.ao); }
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 1.0, luminanceSmoothing: .35, intensity: .75, radius: .72 });
    if (q.rays) { this.rays = new GodRaysEffect(cam, sun, { density: .92, decay: .94, weight: .22, exposure: .32, samples: 50, clampMax: .7, kernelSize: KernelSize.SMALL, blur: true, blendFunction: BlendFunction.ADD, resolutionScale: .5 }); this.c.addPass(new EffectPass(cam, this.rays)); }
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }); const vig = new VignetteEffect({ darkness: .46, offset: .28 }); const hs = new HueSaturationEffect({ saturation: .06 }); const n = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false }); n.blendMode.opacity.value = .035;
    this.c.addPass(new EffectPass(cam, bloom, tone, hs, new BrightnessContrastEffect({ contrast: .05, brightness: .0 }), vig, n)); this.c.addPass(new EffectPass(cam, new SMAAEffect()));
  }
  size(w: number, h: number) { if (this.c) this.c.setSize(w, h); else this.r.setSize(w, h); }
  render(dt: number) { if (this.c) this.c.render(dt); else this.r.render(this.scene, this.cam); }
}
