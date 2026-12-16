/** Rendering layer: traces refraction through the emerald's actual convex facets. */
import { Matrix4, ShaderMaterial, Vector3, Vector4 } from 'three';
import type { BufferGeometry } from 'three';

import { EMERALD_LOOK } from './gem-looks';
import type { GemLook } from './gem-looks';

const MAX_FACET_PLANES = 80;

function vec3(values: readonly [number, number, number]): string {
  return `vec3(${values.map((value: number): string => value.toFixed(3)).join(', ')})`;
}

/** Creates a bounded, eight-bounce crystal shader from the gemstone's facet planes. */
export function createEmeraldMaterial(
  geometry: BufferGeometry,
  look: GemLook = EMERALD_LOOK,
): ShaderMaterial {
  const ior = look.ior.toFixed(3);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const planes: Vector4[] = [];
  const uniquePlanes = new Set<string>();
  for (let index = 0; index < positions.count; index += 3) {
    const normal = new Vector3().fromBufferAttribute(normals, index);
    const point = new Vector3().fromBufferAttribute(positions, index);
    const distance = normal.dot(point);
    const key = [normal.x, normal.y, normal.z, distance]
      .map((value: number): string => value.toFixed(3))
      .join(',');
    if (!uniquePlanes.has(key)) {
      uniquePlanes.add(key);
      planes.push(new Vector4(normal.x, normal.y, normal.z, distance));
    }
  }
  planes.push(new Vector4(0, 0, -1, 0.72));
  if (planes.length > MAX_FACET_PLANES)
    throw new Error('Emerald exceeds the supported facet budget.');
  const planeCount = planes.length;
  while (planes.length < MAX_FACET_PLANES)
    planes.push(new Vector4(0, 0, 1, 100));
  return new ShaderMaterial({
    uniforms: {
      uPlanes: { value: planes },
      uPlaneCount: { value: planeCount },
      uCameraLocal: { value: new Vector3(0, 0, 12) },
      uWorldMatrix: { value: new Matrix4() },
    },
    vertexShader: `
      varying vec3 vPosition;
      varying vec3 vNormal;
      void main() {
        vPosition = position;
        vNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec4 uPlanes[80];
      uniform int uPlaneCount;
      uniform vec3 uCameraLocal;
      uniform mat4 uWorldMatrix;
      varying vec3 vPosition;
      varying vec3 vNormal;

      vec3 studio(vec3 direction) {
        vec3 ray = normalize(mat3(uWorldMatrix) * direction);
        float window = smoothstep(0.65, 0.82, dot(ray, normalize(vec3(-1.0, 1.0, 1.0))));
        float strip = pow(max(0.0, dot(ray, normalize(vec3(1.0, 0.2, 0.8)))), 35.0);
        float ceiling = smoothstep(0.55, 0.8, ray.y);
        float darkPanel = smoothstep(0.3, 0.7, dot(ray, normalize(vec3(0.3, -0.2, -1.0))));
        return vec3(0.2) + vec3(2.8) * window + vec3(4.0) * strip + vec3(0.6) * ceiling - vec3(0.12) * darkPanel;
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 incoming = normalize(vPosition - uCameraLocal);
        float fresnel = 0.055 + 0.945 * pow(1.0 - max(0.0, dot(-incoming, normal)), 5.0);
        vec3 reflected = studio(reflect(incoming, normal));
        vec3 direction = refract(incoming, normal, 1.0 / ${ior});
        vec3 origin = vPosition + direction * 0.002;
        vec3 transmitted = studio(direction) * 0.3;
        float distanceTravelled = 0.0;
        bool hasEscaped = false;
        // Eight internal bounces and 80 planes cap GPU work on mobile.
        for (int bounce = 0; bounce < 8; bounce++) {
          float nearest = 1000.0;
          vec3 exitNormal = normal;
          for (int index = 0; index < 80; index++) {
            if (index >= uPlaneCount) break;
            vec3 facetNormal = uPlanes[index].xyz;
            float denominator = dot(direction, facetNormal);
            if (denominator > 0.0001) {
              float distanceToFacet = (uPlanes[index].w - dot(origin, facetNormal)) / denominator;
              if (distanceToFacet > 0.0001 && distanceToFacet < nearest) {
                nearest = distanceToFacet;
                exitNormal = facetNormal;
              }
            }
          }
          if (nearest > 999.0) break;
          distanceTravelled += nearest;
          origin += direction * nearest;
          vec3 escaped = refract(direction, -exitNormal, ${ior});
          if (dot(escaped, escaped) > 0.01) {
            transmitted = studio(escaped);
            hasEscaped = true;
            break;
          }
          direction = reflect(direction, exitNormal);
          origin += direction * 0.002;
        }
        if (!hasEscaped) transmitted = studio(direction) * 0.65;
        vec3 absorption = exp(-${vec3(look.absorption)} * distanceTravelled);
        vec3 body = transmitted * absorption * ${vec3(look.body)};
        vec3 color = mix(body, reflected * ${vec3(look.reflection)}, fresnel);
        float polish = pow(max(0.0, dot(reflect(incoming, normal), normalize(vec3(-0.8, 0.7, 1.0)))), 80.0);
        color += ${vec3(look.floor)} + vec3(1.4) * polish;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
