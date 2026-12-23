/* Slow revolving pod for the welcome slide. Loaded only when that slide is shown; falls back to the still image. */
let started = null;
export function mountPodSpin(host) {
  if (started) return started;
  started = (async () => {
    const canvas = host.querySelector('canvas'); if (!canvas) return;
    try {
      const THREE = await import('three');
      const { buildPod } = await import('../../js/pod.js');
      const { addLightmaps } = await import('../../js/lightmaps.js');
      const { createStage, webglOK } = await import('../../js/stage.js');
      if (!webglOK()) return;
      const { renderer, scene, sun } = createStage(canvas, { alpha: true, shadows: false, sky: false });
      renderer.setClearColor(0x000000, 0);
      const pod = buildPod(); scene.add(pod.root); pod.api.setRoof(true);
      await addLightmaps({ pod: pod.pod, roof: pod.parts.roof, chair: pod.parts.chair.children.find(c => c.name === 'chair.slide') });
      const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7); fill.position.set(-300, 180, 200); scene.add(fill);
      const box = new THREE.Box3().setFromObject(pod.root), T = box.getCenter(new THREE.Vector3()); T.y -= 6;
      const R = box.getSize(new THREE.Vector3()).length();
      const camera = new THREE.PerspectiveCamera(26, 1, 40, 4000);
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let ang = 0.7, raf = 0, last = 0, on = false;
      const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
      const draw = t => {
        raf = 0; if (!on) return;
        const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (!reduce) ang += dt * 0.22;
        const asp = camera.aspect, dist = (R * 1.85) / Math.min(1, asp * 1.1);
        camera.position.set(T.x + Math.sin(ang) * dist, T.y + dist * 0.4, T.z + Math.cos(ang) * dist);
        camera.lookAt(T); renderer.render(scene, camera);
        if (!reduce) raf = requestAnimationFrame(draw);
      };
      const run = v => { on = v; last = 0; if (v) { size(); if (!raf) raf = requestAnimationFrame(draw); } };
      // only draw while the welcome slide is on screen and the tab is visible
      const slide = host.closest('.slide');
      const check = () => run(!document.hidden && slide.classList.contains('on'));
      new MutationObserver(check).observe(slide, { attributes: true, attributeFilter: ['class'] });
      document.addEventListener('visibilitychange', check); new ResizeObserver(() => { size(); if (on) draw(performance.now()); }).observe(host);
      host.classList.add('live'); check();
    } catch (e) { /* keep the still image */ }
  })();
  return started;
}
