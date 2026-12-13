"use strict";

globalThis.mountWizardArena = function mountWizardArena(canvas, readFrame, reducedMotion) {
  const ctx = canvas.getContext("2d");
  const { wizards } = globalThis.WizardRoster;
  const images = new Map();
  const noExtraPoses = [];
  const backgroundFrames = ["ink-stage-0", "ink-stage-1", "ink-stage-2", "ink-stage-1"];
  const frameInterval = 1000 / 7;
  const poses = ["idle", "blink", "inspect", "windup", "release", "hit", "defeated", "victory-ready", "victory"];
  let width = 1;
  let height = 1;
  let density = 1;

  function sprite(path) {
    if (!images.has(path)) {
      const image = new Image();
      image.src = "assets/" + path + ".png";
      images.set(path, image);
    }
    return images.get(path);
  }

  function ready(image) {
    return image.complete && image.naturalWidth > 0;
  }

  function drawSprite(path, x, y, w, h) {
    const image = sprite(path);
    if (!ready(image)) return false;
    ctx.drawImage(image, x, y, w, h);
    return true;
  }

  function loadWizards(lineup) {
    for (const id of new Set(Object.values(lineup))) {
      const wizard = wizards[id];
      for (const pose of [...poses, ...(wizard.extraPoses || [])]) sprite(wizard.sprite + pose);
    }
  }

  function sizeToCanvas() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    density = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }

  const resize = new ResizeObserver(sizeToCanvas);
  resize.observe(canvas);
  sizeToCanvas();

  function drawBackdrop(time) {
    const index = reducedMotion.matches ? 1 : Math.floor(time / frameInterval) % backgroundFrames.length;
    const selected = sprite("arena/" + backgroundFrames[index]);
    const backdrop = ready(selected) ? selected : sprite("arena/ink-stage-1");
    if (!ready(backdrop)) {
      ctx.fillStyle = "#ac909f";
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const scale = Math.max(width / backdrop.naturalWidth, height / backdrop.naturalHeight);
    const w = backdrop.naturalWidth * scale;
    const h = backdrop.naturalHeight * scale;
    const y = Math.min(0, Math.max(height - h, height * .56 - h * .67));
    ctx.drawImage(backdrop, (width - w) / 2, y, w, h);
  }

  function scenePositions() {
    const scale = Math.min(width / 900, height / 300);
    return {
      player: { x: width * .29, y: height * .82, scale: scale * 1.18, facing: 1 },
      rival: { x: width * .71, y: height * .67, scale: scale * .96, facing: -1 }
    };
  }

  function drawEnvironment(time, anchors) {
    drawBackdrop(time);
    for (const anchor of [anchors.rival, anchors.player]) {
      const w = 107 * anchor.scale;
      const h = 22 * anchor.scale;
      drawSprite("arena/contact-shadow", anchor.x - w / 2, anchor.y - h / 2, w, h);
    }
  }

  function wizardPose(side, time, elapsed, frame) {
    const { duel, animation, openingAt, outcomeAt, lineup } = frame;
    const character = duel[side];
    const extra = wizards[lineup[side]].extraPoses || noExtraPoses;
    const still = reducedMotion.matches;
    if (!character.hp) {
      if (!still && animation?.damaged?.includes(side) && elapsed < 240) {
        return { pose: elapsed < 100 || !extra.includes("collapse") ? "hit" : "collapse", lift: 0 };
      }
      return { pose: "defeated", lift: 0 };
    }

    if (duel.winner === side && outcomeAt !== null) {
      const age = time - outcomeAt;
      if (!still && age < 170) return { pose: "victory-ready", lift: 0 };
      if (!still && age < 390) return { pose: extra.includes("victory-lift") ? "victory-lift" : "victory", lift: age < 275 ? 10 : 5 };
      return { pose: extra.includes("victory-hold") ? "victory-hold" : "victory", lift: 0 };
    }

    if (character.snail) return { pose: "snail", lift: 0 };
    if (still) return { pose: "idle", lift: 0 };

    if (animation?.stage === "cast" && animation.side === side) {
      return { pose: elapsed < animation.launch * .58 ? "windup" : "release", lift: 0 };
    }
    if (animation?.damaged?.includes(side) && elapsed < 285) {
      return { pose: elapsed < 125 || !extra.includes("stagger") ? "hit" : "stagger", lift: 0 };
    }

    const openingAge = time - openingAt;
    if (openingAge >= 210 && openingAge < 510) return { pose: "inspect", lift: 0 };
    const cycle = (time + (side === "player" ? 0 : 2390)) % 6100;
    if (cycle >= 1650 && cycle < 1790) return { pose: "blink", lift: 0 };
    if (cycle >= 4040 && cycle < 4500) return { pose: "inspect", lift: 0 };
    if (cycle >= 4500 && cycle < 4740 && extra.includes("idle-shift")) return { pose: "idle-shift", lift: 0 };
    return { pose: "idle", lift: 0 };
  }

  function drawWizard(side, anchor, time, elapsed, frame) {
    if (!reducedMotion.matches && frame.animation?.trapKey === "seal" &&
        frame.animation.other === side && elapsed < 85) return;
    const { pose, lift } = wizardPose(side, time, elapsed, frame);
    const prefix = wizards[frame.lineup[side]].sprite;
    const path = pose === "snail" ? "comic/wizard-snail" : prefix + pose;

    ctx.save();
    ctx.translate(anchor.x, anchor.y - lift * anchor.scale);
    if (pose === "idle" && !reducedMotion.matches) {
      const beat = Math.floor((time + (side === "player" ? 0 : 930)) / frameInterval);
      ctx.rotate(Math.sin(beat * Math.PI / 9) * .014);
    }
    ctx.scale(anchor.scale * anchor.facing, anchor.scale);
    if (!drawSprite(path, -128, -220, 256, 256)) drawSprite(prefix + "idle", -128, -220, 256, 256);
    ctx.restore();

    if (frame.duel[side].trap) {
      drawSprite("comic/card-card-back",
        anchor.x + (side === "player" ? 68 : -99) * anchor.scale,
        anchor.y - 22 * anchor.scale, 34 * anchor.scale, 23 * anchor.scale);
    }
  }

  function draw(time) {
    const frame = readFrame();
    if (!frame.choosing && frame.duel) {
      ctx.setTransform(density, 0, 0, density, 0, 0);
      const anchors = scenePositions();
      drawEnvironment(time, anchors);
      const { animation } = frame;
      const elapsed = animation ? Math.max(0, time - animation.start) : 0;
      for (const side of ["rival", "player"]) drawWizard(side, anchors[side], time, elapsed, frame);
      if (animation && animation.stage !== "cast" && !reducedMotion.matches && elapsed < 320) {
        const target = anchors[animation.other];
        const size = 74 * target.scale;
        ctx.globalAlpha = elapsed < 170 ? 1 : .45;
        drawSprite("arena/ink-" + animation.effect, target.x - size / 2, target.y - 124 * target.scale, size, size);
        ctx.globalAlpha = 1;
      }
    }
    requestAnimationFrame(draw);
  }

  for (const name of new Set(backgroundFrames)) sprite("arena/" + name);
  for (const name of ["ink-hit", "ink-trap", "ink-mirror", "contact-shadow"]) sprite("arena/" + name);
  for (const item of ["comic/wizard-snail", "comic/card-card-back"]) sprite(item);
  requestAnimationFrame(draw);
  return { loadWizards };
};
