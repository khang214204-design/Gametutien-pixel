/** Hậu kỳ cho phòng chơi: tia nắng xiên, làm mờ nhẹ hai mép trên dưới, tối dần ra góc. Chỉ chạy với WebGL. */
import * as Phaser from 'phaser';

const NAME = 'Lens';
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMainSampler;
uniform vec2 uSize;
uniform vec2 uScroll;
uniform float uTime;
uniform float uBlur;
uniform vec3 uRay;
varying vec2 outTexCoord;

vec3 at(vec2 offset) { return texture2D(uMainSampler, outTexCoord + offset / uSize).rgb; }

void main() {
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y);
  vec3 color = at(vec2(0.0));

  float edge = max(smoothstep(0.2, 0.0, p.y), smoothstep(0.8, 1.0, p.y)) * uBlur;
  if (edge > 0.02) {
    float r = edge * 2.0;
    vec3 sum = at(vec2(r, 0.0)) + at(vec2(-r, 0.0)) + at(vec2(0.0, r)) + at(vec2(0.0, -r));
    r *= 0.7;
    sum += at(vec2(r, r)) + at(vec2(-r, r)) + at(vec2(r, -r)) + at(vec2(-r, -r));
    color = mix(color, (sum + color) / 9.0, min(1.0, edge * 2.0));
  }

  // Tia nắng toả từ góc phải trên, trôi chậm và trượt nhẹ khi camera di chuyển.
  vec2 ray = p * uSize - vec2(uSize.x * 1.05, -90.0);
  float angle = atan(-ray.x, ray.y) + uScroll.x * 0.0007;
  float beams = sin(angle * 21.0 + uTime * 0.13) * 0.6 + sin(angle * 47.0 - uTime * 0.21) * 0.4;
  float fade = 1.0 - smoothstep(0.15, 1.0, length(ray) / (uSize.y * 1.25));
  // Chỗ tối như màn đen chuyển cảnh, mí mắt lúc tỉnh dậy thì không hắt nắng.
  float lit = smoothstep(0.13, 0.24, max(color.r, max(color.g, color.b)));
  color += uRay * lit * smoothstep(0.05, 0.95, beams) * fade * (0.25 + 0.75 * uBlur);

  float corner = smoothstep(0.42, 0.86, length((p - vec2(0.5, 0.48)) * vec2(1.0, 0.94)));
  color *= mix(vec3(1.0), vec3(0.58, 0.48, 0.56), corner);
  gl_FragColor = vec4(color, 1.0);
}`;

export class Lens extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  /** 0 là nét hoàn toàn và nắng dịu đi, dùng khi đang đọc thoại. */
  blur = 1;
  seconds = 0;
  /** Màu và độ mạnh của tia nắng. */
  ray: readonly [number, number, number] = [0, 0, 0];
  private camera!: Phaser.Cameras.Scene2D.Camera;

  constructor(game: Phaser.Game) {
    super({ game, name: NAME, fragShader: FRAGMENT });
  }

  static attach(camera: Phaser.Cameras.Scene2D.Camera): Lens | null {
    const { renderer } = camera.scene.game;
    if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return null;
    renderer.pipelines.addPostPipeline(NAME, Lens);
    camera.setPostPipeline(NAME);
    const lens = camera.getPostPipeline(NAME) as Lens;
    lens.camera = camera;
    return lens;
  }

  override onPreRender(): void {
    this.set2f('uSize', this.renderer.width, this.renderer.height);
    this.set2f('uScroll', this.camera.scrollX, this.camera.scrollY);
    this.set1f('uTime', this.seconds);
    this.set1f('uBlur', this.blur);
    this.set3f('uRay', ...this.ray);
  }
}
