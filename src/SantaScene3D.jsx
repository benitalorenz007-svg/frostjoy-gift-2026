import { useEffect, useRef, useState } from 'react';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export function supports3D() {
  return hasWebGL();
}

export default function SantaScene3D({ config, onFirstPress, onAllRead, onError }) {
  const mountRef = useRef(null);
  const killRef = useRef(null);
  const [hold, setHold] = useState(0);
  const [unboxed, setUnboxed] = useState(false);
  const [active, setActive] = useState(-1);
  const [read, setRead] = useState([]);
  const pressedRef = useRef(false);
  const readRef = useRef([]);
  const onAllReadRef = useRef(onAllRead);
  onAllReadRef.current = onAllRead;

  const letters = [
    { badge: '🎄 Letter 1 of 3', title: 'A little note for you', body: config.q1 },
    { badge: '✨ Letter 2 of 3', title: 'One more thing…', body: config.q2 },
    { badge: '🎁 Letter 3 of 3', title: 'Your real surprise', body: config.q3 },
  ];

  const closeLetter = (i) => {
    setActive(-1);
    killRef.current?.(i);
    if (!readRef.current.includes(i)) {
      readRef.current = [...readRef.current, i];
      setRead(readRef.current);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};

    import(/* @vite-ignore */ THREE_URL)
      .then((THREE) => {
        if (cancelled || !mountRef.current) return;
        const container = mountRef.current;

        const scene = new THREE.Scene();
        const bgCanvas = document.createElement('canvas');
        bgCanvas.width = 8;
        bgCanvas.height = 256;
        const bgCtx = bgCanvas.getContext('2d');
        const skyGrad = bgCtx.createLinearGradient(0, 0, 0, 256);
        skyGrad.addColorStop(0, '#100d20');
        skyGrad.addColorStop(0.5, '#221a42');
        skyGrad.addColorStop(1, '#3c2a58');
        bgCtx.fillStyle = skyGrad;
        bgCtx.fillRect(0, 0, 8, 256);
        const skyTex = new THREE.CanvasTexture(bgCanvas);
        skyTex.colorSpace = THREE.SRGBColorSpace;
        scene.background = skyTex;

        const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 100);
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        container.appendChild(renderer.domElement);

        const updateCamera = () => {
          const width = container.clientWidth;
          const height = container.clientHeight;
          const aspect = width / height;
          camera.aspect = aspect;
          if (aspect < 0.75) {
            camera.position.set(0, 3.6, 12.2);
            camera.lookAt(0, 1.8, 0);
          } else {
            camera.position.set(0, 3.2, 9.5);
            camera.lookAt(0, 1.5, 0);
          }
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        };
        updateCamera();

        scene.add(new THREE.AmbientLight(0xffffff, 0.8));
        const dir = new THREE.DirectionalLight(0xfff5e4, 1.0);
        dir.position.set(6, 12, 8);
        dir.castShadow = true;
        scene.add(dir);

        const toon = (hex) => new THREE.MeshToonMaterial({ color: hex });

        const ground = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 6.5, 1.5, 32), toon(0xf8fafc));
        ground.position.y = -0.75;
        ground.receiveShadow = true;
        scene.add(ground);

        const gift = new THREE.Group();
        scene.add(gift);
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2), toon(0xb3261e));
        box.position.y = 0.9;
        box.castShadow = true;
        const rib1 = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.82, 0.42), toon(0xf2c14e));
        rib1.position.y = 0.9;
        const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.82, 2.26), toon(0xf2c14e));
        rib2.position.y = 0.9;
        gift.add(box, rib1, rib2);

        const lid = new THREE.Group();
        lid.position.set(0, 1.85, 0);
        gift.add(lid);
        const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.4), toon(0x9b261e));
        const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.47, 0.44), toon(0xf2c14e));
        const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.47, 2.45), toon(0xf2c14e));
        const lidSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.14, 2.52), toon(0x7a1611));
        lidSkirt.position.y = -0.26;
        const bowGeo = new THREE.TorusGeometry(0.34, 0.13, 14, 28);
        const bowL = new THREE.Mesh(bowGeo, toon(0xf2c14e));
        bowL.position.set(-0.36, 0.4, 0);
        bowL.rotation.set(0.5, 0.45, 0.25);
        bowL.scale.set(1, 0.75, 1);
        const bowR = new THREE.Mesh(bowGeo, toon(0xf2c14e));
        bowR.position.set(0.36, 0.4, 0);
        bowR.rotation.set(0.5, -0.45, -0.25);
        bowR.scale.set(1, 0.75, 1);
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), toon(0xf2c14e));
        knot.position.set(0, 0.4, 0);
        const tailGeo = new THREE.BoxGeometry(0.2, 0.5, 0.05);
        const tailL = new THREE.Mesh(tailGeo, toon(0xf2c14e));
        tailL.position.set(-0.16, 0.1, 0.12);
        tailL.rotation.set(0.3, 0, 0.5);
        const tailR = new THREE.Mesh(tailGeo, toon(0xf2c14e));
        tailR.position.set(0.16, 0.1, 0.12);
        tailR.rotation.set(0.3, 0, -0.5);
        const tag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.05), toon(0xfdf6e7));
        tag.position.set(0.62, 0.28, 0.3);
        tag.rotation.set(0.15, -0.3, 0.28);
        lid.add(lidMesh, lidSkirt, lidRib1, lidRib2, bowL, bowR, knot, tailL, tailR, tag);

        const studGeo = new THREE.SphereGeometry(0.08, 12, 12);
        [
          [-1.0, 1.86, -1.0],
          [1.0, 1.86, -1.0],
          [-1.0, 1.86, 1.0],
          [1.0, 1.86, 1.0],
        ].forEach(([sx, sy, sz]) => {
          const stud = new THREE.Mesh(studGeo, toon(0xf2c14e));
          stud.position.set(sx, sy, sz);
          lid.add(stud);
        });

        const makeTree = (x, z, scale) => {
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 12), toon(0x78350f));
          trunk.position.y = 0.4;
          tree.add(trunk);
          [0x14532d, 0x166534, 0x15803d].forEach((col, i) => {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1 - i * 0.25, 1.3, 16), toon(col));
            cone.position.y = 1.2 + i * 0.75;
            tree.add(cone);
          });
          tree.position.set(x, 0, z);
          tree.scale.setScalar(scale);
          scene.add(tree);
        };
        makeTree(-3.8, -2.5, 1.1);
        makeTree(3.9, -2.2, 1.25);
        makeTree(-2.5, -4.5, 0.9);
        makeTree(2.4, -4.8, 0.95);

        const envelopes = [];
        const envColors = [0xfdf6e7, 0xfce7b5, 0xf9d4d0];
        for (let i = 0; i < 3; i++) {
          const g = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.9, 0.14), toon(envColors[i]));
          const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 20), toon(0xb3261e));
          seal.rotation.x = Math.PI / 2;
          const trim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.97, 0.1), toon(0xf2c14e));
          g.add(body, seal, trim);
          g.position.set(0, 1.0, 0);
          g.scale.setScalar(0.001);
          g.userData = { index: i, dead: false, dying: false, gone: false };
          scene.add(g);
          envelopes.push(g);
        }

        killRef.current = (i) => {
          if (envelopes[i]) envelopes[i].userData.dying = true;
        };

        const snowCount = 200;
        const snowGeo = new THREE.BufferGeometry();
        const snowPos = new Float32Array(snowCount * 3);
        for (let i = 0; i < snowCount * 3; i += 3) {
          snowPos[i] = (Math.random() - 0.5) * 20;
          snowPos[i + 1] = Math.random() * 14;
          snowPos[i + 2] = (Math.random() - 0.5) * 16;
        }
        snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
        const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16 }));
        scene.add(snow);

        const starGeo = new THREE.BufferGeometry();
        const starPos = new Float32Array(90 * 3);
        for (let i = 0; i < 90 * 3; i += 3) {
          starPos[i] = (Math.random() - 0.5) * 44;
          starPos[i + 1] = 7 + Math.random() * 14;
          starPos[i + 2] = (Math.random() - 0.5) * 36 - 6;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        const stars = new THREE.Points(
          starGeo,
          new THREE.PointsMaterial({ color: 0xfff7e8, size: 0.1, transparent: true, opacity: 0.85 }),
        );
        scene.add(stars);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        let holding = false;
        let progress = 0;
        let unboxed = false;
        let openAnim = 0;
        let lastHold = -1;

        const updatePointer = (e) => {
          const rect = renderer.domElement.getBoundingClientRect();
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        };

        const onDown = (e) => {
          updatePointer(e);
          raycaster.setFromCamera(pointer, camera);
          if (!unboxed) {
            if (!pressedRef.current) {
              pressedRef.current = true;
              onFirstPress?.();
            }
            holding = true;
          } else {
            for (const env of envelopes) {
              if (env.userData.dead || env.userData.gone || env.userData.dying) continue;
              if (raycaster.intersectObjects(env.children, true).length > 0) {
                setActive(env.userData.index);
                break;
              }
            }
          }
        };
        const onUp = () => {
          holding = false;
        };
        const dom = renderer.domElement;
        dom.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        window.addEventListener('resize', updateCamera);

        const clock = new THREE.Clock();
        let frame = 0;
        const animate = () => {
          frame = requestAnimationFrame(animate);
          const dt = Math.min(clock.getDelta(), 0.05);
          const t = clock.getElapsedTime();

          if (!unboxed) {
            if (holding) progress = Math.min(100, progress + dt * 65);
            else progress = Math.max(0, progress - dt * 80);
            const p = Math.round(progress);
            if (p !== lastHold) {
              lastHold = p;
              setHold(p);
            }
            if (progress >= 100) {
              unboxed = true;
              setUnboxed(true);
              if (navigator.vibrate) navigator.vibrate([40, 30, 80]);
            }
            const charge = progress / 100;
            gift.rotation.z = Math.sin(t * 45) * charge * 0.22;
            gift.rotation.y = Math.sin(t * 1.5) * 0.35;
            gift.position.y = Math.abs(Math.sin(t * 3)) * 0.16 + charge * 0.25;
            const squash = 1 + Math.sin(t * 30) * charge * 0.08;
            gift.scale.set(squash, 1 / squash, squash);
          } else {
            gift.scale.set(1, 1, 1);
            gift.rotation.z = 0;
            openAnim = Math.min(1, openAnim + dt * 1.8);
            lid.position.y = 1.85 + openAnim * 4.8;
            lid.position.x = openAnim * 2.2;
            lid.rotation.z = -openAnim * 1.4;
            lid.rotation.x = openAnim * 0.8;
            const shrink = 1 - openAnim * 0.35;
            box.scale.setScalar(shrink);
            rib1.scale.setScalar(shrink);
            rib2.scale.setScalar(shrink);

            const isMobile = container.clientWidth < 640;
            const spreadX = isMobile ? 1.55 : 2.35;
            const targets = [
              new THREE.Vector3(-spreadX, isMobile ? 2.4 : 2.7, 1.5),
              new THREE.Vector3(0, isMobile ? 3.5 : 3.2, 2.0),
              new THREE.Vector3(spreadX, isMobile ? 2.4 : 2.7, 1.5),
            ];
            envelopes.forEach((env, i) => {
              if (env.userData.gone) return;
              if (env.userData.dying) {
                const s = env.scale.x - dt * 3;
                if (s <= 0.03) {
                  scene.remove(env);
                  env.userData.gone = true;
                  env.userData.dying = false;
                  env.userData.dead = true;
                } else {
                  env.scale.setScalar(s);
                }
                return;
              }
              env.scale.setScalar(openAnim * (isMobile ? 0.95 : 1.15));
              env.position.lerp(targets[i], 0.09);
              env.position.y += Math.sin(t * 2.5 + i) * 0.006;
              env.rotation.y = Math.sin(t * 1.8 + i) * 0.22;
            });
          }

          const arr = snow.geometry.attributes.position.array;
          for (let i = 1; i < arr.length; i += 3) {
            arr[i] -= 0.035;
            if (arr[i] < 0) arr[i] = 14;
          }
          snow.geometry.attributes.position.needsUpdate = true;
          renderer.render(scene, camera);
        };
        animate();

        dispose = () => {
          cancelAnimationFrame(frame);
          dom.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          window.removeEventListener('resize', updateCamera);
          scene.traverse((obj) => {
            obj.geometry?.dispose?.();
            const mats = obj.material;
            if (Array.isArray(mats)) mats.forEach((m) => m?.dispose?.());
            else if (mats) mats.dispose?.();
          });
          renderer.dispose();
          renderer.forceContextLoss?.();
          if (dom.parentNode === container) container.removeChild(dom);
          killRef.current = null;
        };
      })
      .catch(() => {
        if (!cancelled) onError?.();
      });

    return () => {
      cancelled = true;
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.q1, config.q2, config.q3, config.from]);

  return (
    <div className="scene3d">
      <div className="scene3d-banner">
        <span className="scene3d-name">{`A Christmas gift for ${config.to}`}</span>
        <span className="scene3d-status">
          {!unboxed
            ? hold > 0
              ? `Unwrapping… ${hold}%`
              : 'Press & hold to unbox'
            : read.length < 3
              ? `Tap the letters · ${read.length}/3 read`
              : 'All letters read ✨'}
        </span>
      </div>

      {!unboxed && (
        <div className="scene3d-progress" aria-hidden="true">
          <span style={{ width: `${hold}%` }} />
        </div>
      )}

      {unboxed && read.length === 3 && (
        <button type="button" className="button-primary scene3d-done" onClick={onAllRead}>
          Open your card
        </button>
      )}

      <div ref={mountRef} className="scene3d-canvas" />

      {active >= 0 && (
        <div className="letter-overlay" onClick={() => closeLetter(active)}>
          <div className="letter-modal" onClick={(e) => e.stopPropagation()}>
            <span className="letter-seal" aria-hidden="true">✦</span>
            <span className="letter-ornaments" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="letter-badge">{letters[active].badge}</span>
            <h2 className="letter-title">{letters[active].title}</h2>
            <p className="letter-body">{letters[active].body}</p>
            <span className="letter-foot" aria-hidden="true">
              ❅ ❅ ❅
            </span>
            <button type="button" className="button-primary" onClick={() => closeLetter(active)}>
              Close letter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
