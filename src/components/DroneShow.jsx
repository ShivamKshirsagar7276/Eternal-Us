import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { PORTRAITS } from '../config.js'
import { imageToParticles } from '../utils/imageToParticles.js'
import { ParticleMorph } from '../utils/particleTransition.js'
import { heartShape, groundShape, swarmShape, dissolveFrom, composeFinal } from '../utils/shapes.js'

/*
  Drone light show: one THREE.Points object, N drones, one ParticleMorph moving them between formations.
  ground -> rise -> heart -> dust -> portrait -> dust -> portrait ... -> final portrait -> heart ring -> message
  Formations are stored normalised (height 1) and scaled to the screen when a morph starts.
*/
const FOV = 45, CAM_Z = 10, RING_FRAC = 0.22   // share of drones reserved for the final heart

const VERT = /* glsl */`
attribute float aBright; attribute float aRand;
uniform float uTime, uSize, uPx, uPR;
varying float vB, vTw;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  vB = aBright;
  vTw = 0.86 + 0.14*sin(uTime*(2.0+aRand*3.0)+aRand*40.0);            // every drone twinkles on its own
  float px = uSize*(0.5+0.6*aBright)*(0.92+0.16*aRand)*uPx*uPR/(-mv.z); // brighter drone = bigger light
  gl_PointSize = aBright < 0.02 ? 0.0 : max(px, 2.2*uPR);              // parked drones are invisible
  gl_Position = projectionMatrix*mv;
}`
const FRAG = /* glsl */`
varying float vB, vTw;
void main(){
  float d = length(gl_PointCoord-0.5)*2.0; if(d>1.0) discard;
  float core = smoothstep(0.40,0.05,d), halo = pow(1.0-d,3.0)*0.42;     // crisp centre + soft glow
  float a = min(1.0,(core+halo)*1.7*(0.28+0.72*vB))*vTw;   // gain: bright skin glows like the reference
  vec3 col = mix(vec3(1.0,0.30,0.58), vec3(1.0,0.96,0.98), smoothstep(0.10,0.50,vB)); // pink -> white
  gl_FragColor = vec4(col, a);
}`

export default function DroneShow({ onFinale, onCue }) {
  const mount = useRef(null)
  const cue = useRef(onCue); cue.current = onCue
  useEffect(() => {
    const el = mount.current
    const mobile = innerWidth < 700 || /Android|iPhone|iPad/i.test(navigator.userAgent)
    const weak = (navigator.hardwareConcurrency || 8) <= 4
    const N = mobile ? 5600 : weak ? 7600 : 9800
    let alive = true, raf

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
    const PR = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2)
    renderer.setPixelRatio(PR); renderer.setClearColor(0x000000, 0)
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200); camera.position.set(0, 0, CAM_Z)

    // night sky: far stars
    const sp = new Float32Array(1100 * 3)
    for (let i = 0; i < 1100; i++) sp.set([(Math.random() - 0.5) * 130, (Math.random() - 0.3) * 80, -20 - Math.random() * 50], i * 3)
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    const starMat = new THREE.PointsMaterial({ size: 1.3, sizeAttenuation: false, color: 0xb88aa8, transparent: true, opacity: 0, depthWrite: false })
    scene.add(new THREE.Points(sg, starMat))

    const morph = new ParticleMorph(N)
    const geo = new THREE.BufferGeometry()
    const posAttr = new THREE.BufferAttribute(morph.pos, 3).setUsage(THREE.DynamicDrawUsage)
    const brAttr = new THREE.BufferAttribute(morph.bright, 1).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', posAttr); geo.setAttribute('aBright', brAttr)
    geo.setAttribute('aRand', new THREE.BufferAttribute(Float32Array.from({ length: N }, Math.random), 1))
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: 0.05 }, uPx: { value: 500 }, uPR: { value: PR } } })
    const drones = new THREE.Points(geo, mat); drones.frustumCulled = false
    const group = new THREE.Group(); group.add(drones); scene.add(group)

    // viewport fit: S = world height of a normalised formation (fits both width and height)
    let visH = 1, visW = 1, last = null
    const layout = (shape, { scale = 1, dy = 0 } = {}) => {
      if (shape.world) return { pos: shape.pos, bright: shape.bright, size: 0.05 }
      const asp = shape.aspect || 1, S = Math.min(visH * 0.76, (visW * 0.84) / asp) * scale
      const pos = new Float32Array(N * 3)
      for (let i = 0; i < N * 3; i += 3) { pos[i] = shape.pos[i] * S; pos[i + 1] = shape.pos[i + 1] * S + dy * visH; pos[i + 2] = shape.pos[i + 2] * S }
      return { pos, bright: shape.bright, size: shape.size * S, pulse: shape.pulse }
    }
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
      visH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z; visW = visH * camera.aspect
      mat.uniforms.uPx.value = h / (2 * Math.tan((FOV * Math.PI) / 360))
      if (last && !morph.active) morph.snap(layout(last.shape, last.opts))     // re-fit a held formation
    }
    resize(); addEventListener('resize', resize)
    const go = (shape, dur, mo = {}, lo = {}) => { last = { shape, opts: lo }; return morph.go(layout(shape, lo), dur, mo) }

    const timers = []
    const sleep = (s) => new Promise((r) => timers.push(setTimeout(r, s * 1000)))
    const cam = { z: CAM_Z, x: 0, y: 0 }, fx = { pulse: false, star: 0 }

    async function run() {
      const ground = groundShape(N), swarm = swarmShape(N), heart = heartShape(N)
      // portraits are prepared while the drones launch (densest lattice this device can show)
      const loading = PORTRAITS.map((p, i) => imageToParticles(p.src, { ...p, count: p.final ? Math.round(N * (1 - RING_FRAC)) : N, seed: i + 3 }))
      morph.snap(layout(ground)); last = { shape: ground, opts: {} }
      fx.star = 1
      await sleep(1.8); if (!alive) return
      cue.current?.('launch')
      cam.z = CAM_Z; await go(swarm, 4.2, { stagger: 0.6, amp: 0.6 }); if (!alive) return           // 1-2 drones rise into the sky
      fx.pulse = true; cue.current?.('heart')
      await go(heart, 4.8); if (!alive) return; await sleep(2.6)                                     // 3 heart
      for (let i = 0; i < loading.length; i++) {
        if (!alive) return
        const isFinal = !!PORTRAITS[i].final
        await morph.go(layout(dissolveFrom(morph.pos, N)), 1.6, { stagger: 0.3, amp: 1.5 })          // 4/7 dissolve into light
        if (!alive) return; fx.pulse = false
        const shape = await loading[i]
        cue.current?.('portrait'); cam.z = CAM_Z
        await go(shape, 5.0, { stagger: 0.55, amp: 0.8 }); if (!alive) return                        // 5 particles gather into her face
        cam.z = 9.3; cam.x = (i % 2 ? -1 : 1) * 0.25                                                 // slow push-in while we hold
        await sleep(isFinal ? 5.5 : 7.0); if (!alive) return                                         // 6 hold
        if (isFinal) {
          cue.current?.('ring'); cam.z = CAM_Z; cam.x = 0; fx.pulse = true
          await go(composeFinal(shape, N), 5.0, { stagger: 0.5, amp: 0.9 }, { scale: mobile ? 1.12 : 0.84, dy: mobile ? 0.04 : 0.075 }); if (!alive) return      // 11 heart around the portrait
          cam.z = 9.6; onFinale?.()                                                                   // 12 message
        }
      }
    }
    run().catch((e) => console.error(e))

    const mouse = { x: 0, y: 0 }
    const onMove = (e) => { mouse.x = (e.clientX / innerWidth - 0.5) * 2; mouse.y = (e.clientY / innerHeight - 0.5) * 2 }
    addEventListener('pointermove', onMove)
    const clock = new THREE.Clock()
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime, k = 1 - Math.exp(-dt * 0.7)
      if (morph.update(dt)) { posAttr.needsUpdate = true; brAttr.needsUpdate = true }
      mat.uniforms.uTime.value = t; mat.uniforms.uSize.value += (morph.size - mat.uniforms.uSize.value) * 0.1
      starMat.opacity += (fx.star * 0.55 - starMat.opacity) * 0.02
      group.scale.setScalar(fx.pulse ? 1 + Math.sin(t * 2.2) * 0.015 : 1)
      // smooth cinematic camera: slow dolly + drift, tiny parallax so the face never distorts
      camera.position.z += (cam.z - camera.position.z) * k
      camera.position.x += (cam.x + mouse.x * 0.25 + Math.sin(t * 0.12) * 0.15 - camera.position.x) * k
      camera.position.y += (-mouse.y * 0.12 + Math.sin(t * 0.09) * 0.08 - camera.position.y) * k
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
    }
    loop()

    return () => {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout)
      removeEventListener('resize', resize); removeEventListener('pointermove', onMove)
      geo.dispose(); mat.dispose(); sg.dispose(); starMat.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [onFinale])
  return <div className="drone-mount" ref={mount} />
}
