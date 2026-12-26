import type {
  AbilityDefinition,
  BedrockBone,
  BedrockCube,
  BonePose,
} from '../types/addon';

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function makeBox(
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  region: BedrockCube['region'],
  opts?: Partial<Pick<BedrockCube, 'pivot' | 'rotation' | 'emissive'>>
): BedrockCube {
  return {
    origin: [cx - w / 2, cy - h / 2, cz - d / 2],
    size: [w, h, d],
    region,
    ...opts,
  };
}

function makeOctRing(
  radiusPx: number,
  yPx: number,
  zPx: number,
  thickPx: number,
  heightPx: number,
  region: BedrockCube['region'],
  vertical = false,
  emissive = true
): BedrockCube[] {
  const cubes: BedrockCube[] = [];
  const segLen = radiusPx * 0.86;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (vertical) {
      const x = Math.cos(a) * radiusPx;
      const y = yPx + Math.sin(a) * radiusPx;
      const deg = (a * 180) / Math.PI;
      cubes.push(
        makeBox(x, y, zPx, thickPx, segLen, heightPx, region, {
          pivot: [x, y, zPx],
          rotation: [0, 0, deg],
          emissive,
        })
      );
    } else {
      const x = Math.cos(a) * radiusPx;
      const z = zPx + Math.sin(a) * radiusPx;
      const deg = (-a * 180) / Math.PI;
      cubes.push(
        makeBox(x, yPx, z, thickPx, heightPx, segLen, region, {
          pivot: [x, yPx, z],
          rotation: [0, deg, 0],
          emissive,
        })
      );
    }
  }
  return cubes;
}

function makeMartialCasterPose(
  liftDeg: number,
  spreadDeg: number,
  phase: 'idle' | 'skill' | 'ult_charge' | 'ult_release',
  t: number
) {
  const p = clamp01(t);
  if (phase === 'idle') {
    const b = Math.sin(p * Math.PI * 2) * 3.5;
    return {
      leftArm: [-10 + b, 6, -12] as [number, number, number],
      rightArm: [-14 - b, -6, 12] as [number, number, number],
      torsoY: b * 0.01,
      torsoLean: 0,
    };
  }
  if (phase === 'skill') {
    const s = Math.sin(p * Math.PI);
    return {
      leftArm: [-62 * s, 14 * s, -spreadDeg * s * 0.65] as [number, number, number],
      rightArm: [-92 * s, -10 * s, spreadDeg * s * 0.65] as [number, number, number],
      torsoY: -0.05 * s,
      torsoLean: 10 * s,
    };
  }
  if (phase === 'ult_charge') {
    const e = easeInOutCubic(p);
    return {
      leftArm: [-liftDeg * e, 18 * e, -spreadDeg * e] as [number, number, number],
      rightArm: [-liftDeg * e, -18 * e, spreadDeg * e] as [number, number, number],
      torsoY: -0.08 * e,
      torsoLean: -12 * e,
    };
  }
  const e = easeOutCubic(p);
  return {
    leftArm: [-liftDeg + 52 * e, 8, -16] as [number, number, number],
    rightArm: [-liftDeg + 52 * e, -8, 16] as [number, number, number],
    torsoY: 0,
    torsoLean: 18 * e,
  };
}

/* ============================================================================
 * 16. 爆炎の型（Combustionbending — 第三の眼・超遠距離爆閃 / 50キル解放）
 * ============================================================================ */
const combustionSkillBones: BedrockBone[] = [
  {
    name: 'spark_orb',
    pivot: [0, 22, 16],
    cubes: [
      makeBox(0, 22, 16, 10, 10, 10, 'core', { emissive: true }),
      makeBox(0, 22, 16, 14, 4, 4, 'secondary', {
        pivot: [0, 22, 16],
        rotation: [0, 0, 45],
        emissive: true,
      }),
      makeBox(0, 22, 16, 14, 4, 4, 'secondary', {
        pivot: [0, 22, 16],
        rotation: [0, 0, -45],
        emissive: true,
      }),
    ],
  },
  {
    name: 'spark_ring',
    pivot: [0, 22, 16],
    cubes: makeOctRing(14, 22, 16, 2.8, 3.0, 'primary', true, true),
  },
];

const combustionUltBones: BedrockBone[] = [
  {
    // アバター伝説の「燃焼の第三の眼」の額紋＆瞳
    name: 'third_eye_seal',
    pivot: [0, 44, 18],
    cubes: [
      // 外枠（ひし形の額印）
      makeBox(0, 56, 18, 8, 8, 3, 'primary', {
        pivot: [0, 56, 18],
        rotation: [0, 0, 45],
        emissive: true,
      }),
      makeBox(0, 32, 18, 8, 8, 3, 'primary', {
        pivot: [0, 32, 18],
        rotation: [0, 0, 45],
        emissive: true,
      }),
      makeBox(-14, 44, 18, 12, 5, 3, 'dark', {
        pivot: [-14, 44, 18],
        rotation: [0, 0, 22],
      }),
      makeBox(14, 44, 18, 12, 5, 3, 'dark', {
        pivot: [14, 44, 18],
        rotation: [0, 0, -22],
      }),
      // 光る紅金の瞳と白熱核
      makeBox(0, 44, 18, 18, 9, 4, 'secondary', { emissive: true }),
      makeBox(0, 44, 19, 8, 8, 4.5, 'core', {
        pivot: [0, 44, 19],
        rotation: [0, 0, 45],
        emissive: true,
      }),
      makeBox(0, 44, 20.5, 4, 4, 2, 'dark'),
    ],
  },
  {
    name: 'eye_halo_outer',
    pivot: [0, 44, 22],
    cubes: makeOctRing(28, 44, 22, 3.6, 4.0, 'primary', true, true),
  },
  {
    name: 'eye_halo_inner',
    pivot: [0, 44, 26],
    cubes: makeOctRing(18, 44, 26, 2.8, 3.2, 'core', true, true),
  },
  {
    // 遠距離を貫く爆閃弾＋衝撃波カラー×3
    name: 'combustion_beam',
    pivot: [0, 24, 34],
    cubes: [
      makeBox(0, 24, 38, 12, 12, 32, 'core', { emissive: true }),
      ...makeOctRing(16, 24, 26, 3.2, 3.4, 'secondary', true, true),
      ...makeOctRing(22, 24, 42, 3.4, 3.6, 'primary', true, true),
      ...makeOctRing(13, 24, 58, 2.8, 3.0, 'core', true, true),
    ],
  },
];

const combustionWeaponBones: BedrockBone[] = [
  {
    name: 'weapon_root',
    pivot: [0, 0, 0],
    cubes: [
      // 爆印の鉄甲（燃焼の第三の眼を刻んだ紅金の籠手爪）
      makeBox(0, 4, 0, 5.5, 8, 5.5, 'dark'),
      makeBox(0, 5.5, 2.8, 4, 4, 1.5, 'secondary', { emissive: true }),
      makeBox(0, 5.5, 3.4, 2, 2, 1.2, 'core', {
        pivot: [0, 5.5, 3.4],
        rotation: [0, 0, 45],
        emissive: true,
      }),
      makeBox(-2, 11.5, 0.5, 1.6, 9, 2.2, 'primary', { emissive: true }),
      makeBox(0, 12.5, 0.8, 1.8, 11, 2.4, 'core', { emissive: true }),
      makeBox(2, 11.5, 0.5, 1.6, 9, 2.2, 'primary', { emissive: true }),
    ],
  },
];

const combustionAbility: AbilityDefinition = {
  id: 'combustion',
  entitySkillId: 'elemental:combustion_pulse',
  entityUltId: 'elemental:combustion_beam',
  itemSkillId: 'elemental:combustion_skill_scroll',
  itemUltId: 'elemental:combustion_ult_scroll',
  nameJa: '爆炎',
  styleJa: '燃焼の型',
  avatarMotifJa: '第三の眼・遠距離爆閃（50キル解放）',
  descriptionJa:
    '累計50キルで解放される遠距離砲撃型。アバター伝説「燃焼の型」の第三の眼を頭上に開き、最大24m先の敵や着弾点を一気に吹き飛ばす。',
  accentHex: '#DC2626',
  secondaryHex: '#F97316',
  coreHex: '#FEF08A',
  darkHex: '#2B0A0A',
  ambientTintHex: '#1F0B0B',
  roleTag: 'combustion',
  bonusHpHearts: 13,
  weapon: {
    itemId: 'elemental:combustion_weapon',
    iconName: 'elemental_combustion_weapon',
    nameJa: '爆印の鉄甲',
    summaryJa: '第三の眼を宿した紅金の鉄甲。命中時に短い加速で間合いを整える。',
    attackDamage: 8,
    swingDelaySec: 0.15,
    swingCooldownSec: 0.46,
    onHitEffectId: 'speed',
    onHitDurationSec: 1.5,
    onHitAmplifier: 0,
    onHitKnockback: 0.55,
  },
  telegraphCueJa: '頭上に紅金の「第三の眼」と二重環が開き、空気が低く鳴り響く',
  skill: {
    id: 'combustion_pulse',
    nameJa: '焦熱の脈動',
    summaryJa: '照準方向へ13.5m飛ぶ燃焼光球を射出！ 着弾または命中地点で小爆発を起こして炎上(3秒)＆吹飛。',
    mechanicId: 'spark_shot',
    mechanicLabelJa: '遠距離・着弾爆散光球(13.5m)',
    mechanicDetailJa: '視点方向へ高速で飛び、敵かブロック接触で範囲爆破(半径3.2m)＆3秒炎上。',
    damage: 7,
    cooldownSec: 7.0,
    castTimeSec: 0.16,
    activeDurationSec: 0.72,
    travelDistance: 13.5,
    knockbackHorizontal: 1.45,
    knockbackVertical: 0.42,
    effectId: 'fire_resistance',
    effectDurationSec: 0,
    effectAmplifier: 0,
    hitbox: { width: 2.8, height: 2.4, depth: 2.8, offsetForward: 1.8, centerY: 1.4 },
    particleId: 'minecraft:basic_flame_particle',
    particleCount: 5,
    selfShakeIntensity: 0.25,
    selfShakeDurationSec: 0.2,
    selfSlowDurationSec: 0.2,
    selfSlowAmplifier: 0,
  },
  ult: {
    id: 'combustion_beam',
    nameJa: '第三の眼・破滅光',
    summaryJa: '額の第三の眼から最大24m先まで飛ぶ超遠距離の爆閃弾を発射！ 命中地点・壁・終点で半径5mの大爆発。',
    mechanicId: 'third_eye_blast',
    mechanicLabelJa: '超遠距離・第三の眼爆閃(24m)',
    mechanicDetailJa: '照準(上下含む)に沿って24m直進し、初弾命中や着弾点で16dmg＆大衝撃波を叩き込む。',
    damage: 16,
    cooldownSec: 34,
    castTimeSec: 1.85,
    activeDurationSec: 1.35,
    travelDistance: 24.0,
    knockbackHorizontal: 2.6,
    knockbackVertical: 0.85,
    effectId: 'fire_resistance',
    effectDurationSec: 0,
    effectAmplifier: 0,
    hitbox: { width: 4.0, height: 3.4, depth: 4.4, offsetForward: 2.2, centerY: 1.8 },
    particleId: 'minecraft:basic_flame_particle',
    particleCount: 6,
    selfShakeIntensity: 0.42,
    selfShakeDurationSec: 0.5,
    selfSlowDurationSec: 0.4,
    selfSlowAmplifier: 1,
    followCasterDuringCharge: true,
    chargeOffsetForward: 0,
  },
  skillBones: combustionSkillBones,
  ultBones: combustionUltBones,
  weaponBones: combustionWeaponBones,
  evaluateWeaponPose: (_bone, t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return { rotation: [-46 * s, 14 * s, 0], position: [0, 1.5 * s, 4.5 * s] };
  },
  evaluateWeaponCasterPose: (t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return {
      body: [0, -24 * s, 0],
      rightArm: [-88 * s - 10, -8 * s, 8 * s],
      leftArm: [18 * s, 10 * s, -12 * s],
      torsoY: -0.05 * s,
    };
  },
  evaluateWeaponFirstPersonPose: (t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return {
      position: [-1.5 * s, 1.5 * s, 5 * s],
      rotation: [-32 * s, 16 * s, -8 * s],
    };
  },
  evaluateCasterPose: (phase, t) => makeMartialCasterPose(120, 26, phase, t),
  evaluateSkillPose(boneName, t): BonePose {
    const p = easeOutCubic(t);
    const fade = t < 0.84 ? 1 : Math.max(0, (1 - t) / 0.16);
    if (boneName === 'spark_orb') {
      return {
        position: [0, 0, p * 78],
        rotation: [t * 480, t * 320, 0],
        scale: [(0.9 + p * 0.45) * fade, (0.9 + p * 0.45) * fade, (0.9 + p * 0.45) * fade],
      };
    }
    return {
      position: [0, 0, p * 78],
      rotation: [0, 0, -t * 540],
      scale: [(0.75 + p * 0.9) * fade, (0.75 + p * 0.9) * fade, fade],
    };
  },
  evaluateUltPose(boneName, t, phase): BonePose {
    if (phase === 'ult_charge') {
      const p = easeInOutCubic(t);
      if (boneName === 'third_eye_seal') {
        return {
          position: [0, (1 - p) * 14, 0],
          scale: [0.35 + p * 0.75, 0.35 + p * 0.75, 1],
        };
      }
      if (boneName === 'eye_halo_outer') {
        return {
          rotation: [0, 0, p * 280],
          scale: [1.4 - p * 0.45, 1.4 - p * 0.45, 1],
        };
      }
      if (boneName === 'eye_halo_inner') {
        return {
          rotation: [0, 0, -p * 360],
          scale: [1.3 - p * 0.35, 1.3 - p * 0.35, 1],
        };
      }
      return { scale: [0.01, 0.01, 0.01] };
    }
    const p = easeOutCubic(Math.min(1, t * 1.15));
    const fade = t < 0.88 ? 1 : Math.max(0, (1 - t) / 0.12);
    if (boneName === 'third_eye_seal') {
      return {
        scale: [1.15 * fade, 1.15 * fade, fade],
      };
    }
    if (boneName === 'eye_halo_outer') {
      return {
        rotation: [0, 0, t * 520],
        scale: [(1.0 + p * 0.65) * fade, (1.0 + p * 0.65) * fade, fade],
      };
    }
    if (boneName === 'eye_halo_inner') {
      return {
        rotation: [0, 0, -t * 720],
        scale: [(1.0 + p * 0.5) * fade, (1.0 + p * 0.5) * fade, fade],
      };
    }
    return {
      position: [0, 4, p * 140],
      rotation: [0, 0, t * 420],
      scale: [(0.95 + p * 0.65) * fade, (0.95 + p * 0.65) * fade, (0.9 + p * 0.4) * fade],
    };
  },
  evaluateSkillHitboxOffset(t, cfg) {
    return {
      x: 0,
      y: cfg.hitbox.centerY,
      z: cfg.hitbox.offsetForward + cfg.travelDistance * easeOutCubic(t),
      scale: t < 0.86 ? 1 : 1.35,
      active: t >= 0.04 && t <= 0.96,
    };
  },
  evaluateUltHitboxOffset(t, cfg) {
    return {
      x: 0,
      y: cfg.hitbox.centerY,
      z: cfg.hitbox.offsetForward + cfg.travelDistance * easeOutCubic(Math.min(1, t * 1.08)),
      scale: t >= 0.78 ? 1.55 : 1.0,
      active: t >= 0.04 && t <= 0.96,
    };
  },
};

/* ============================================================================
 * 17. 輪廻の型（Avatar State — 四元素オービット＆超遠距離神光砲 / 100キル解放）
 * ============================================================================ */
const avatarSkillBones: BedrockBone[] = [
  {
    name: 'triad_fire',
    pivot: [-10, 24, 16],
    cubes: [
      makeBox(-10, 24, 16, 9, 9, 9, 'secondary', { emissive: true }),
      makeBox(-10, 24, 16, 5, 5, 5, 'core', { emissive: true }),
    ],
  },
  {
    name: 'triad_water',
    pivot: [10, 22, 22],
    cubes: makeOctRing(9, 22, 22, 2.5, 2.8, 'primary', true, true),
  },
  {
    name: 'triad_air',
    pivot: [0, 26, 28],
    cubes: makeOctRing(12, 26, 28, 2.4, 2.8, 'core', false, true),
  },
];

const avatarUltBones: BedrockBone[] = [
  {
    // アバター状態・火の環（赤金傾斜リング）
    name: 'ring_fire',
    pivot: [0, 26, 0],
    cubes: makeOctRing(30, 26, 0, 3.2, 3.4, 'secondary', false, true),
  },
  {
    // アバター状態・水の環（蒼水縦リング）
    name: 'ring_water',
    pivot: [0, 26, 0],
    cubes: makeOctRing(32, 26, 0, 3.2, 3.4, 'primary', true, true),
  },
  {
    // アバター状態・土の環（浮遊岩塊オービット）
    name: 'ring_earth',
    pivot: [0, 26, 0],
    cubes: [
      makeBox(-34, 26, 0, 8, 8, 8, 'dark'),
      makeBox(34, 26, 0, 8, 8, 8, 'dark'),
      makeBox(0, 26, -34, 8, 8, 8, 'secondary', { emissive: true }),
      makeBox(0, 26, 34, 8, 8, 8, 'dark'),
      makeBox(-24, 34, 24, 6, 6, 6, 'secondary', { emissive: true }),
      makeBox(24, 18, -24, 6, 6, 6, 'primary', { emissive: true }),
    ],
  },
  {
    // アバター状態・風の環（純白神光リング）
    name: 'ring_air',
    pivot: [0, 26, 0],
    cubes: makeOctRing(25, 26, 0, 2.8, 3.0, 'core', true, true),
  },
  {
    // 解放時の「蒼白の矢」＝遠距離貫通・神光ランス
    name: 'spirit_arrow_lance',
    pivot: [0, 26, 26],
    cubes: [
      makeBox(0, 26, 40, 11, 11, 56, 'core', { emissive: true }),
      // 先端の矢じり（アバターの額の矢モチーフ！）
      makeBox(0, 26, 74, 22, 6, 18, 'primary', { emissive: true }),
      makeBox(-12, 26, 66, 8, 5, 18, 'primary', {
        pivot: [-12, 26, 66],
        rotation: [0, -28, 0],
        emissive: true,
      }),
      makeBox(12, 26, 66, 8, 5, 18, 'primary', {
        pivot: [12, 26, 66],
        rotation: [0, 28, 0],
        emissive: true,
      }),
      ...makeOctRing(18, 26, 34, 3.2, 3.6, 'secondary', true, true),
    ],
  },
];

const avatarWeaponBones: BedrockBone[] = [
  {
    name: 'weapon_root',
    pivot: [0, 0, 0],
    cubes: [
      // 四元の大杖（アバターの滑空杖＆蒼白コア）
      makeBox(0, 10, 0, 2.2, 24, 2.2, 'dark'),
      makeBox(-5.5, 17, 0, 9, 2.2, 1.4, 'secondary', {
        pivot: [-5.5, 17, 0],
        rotation: [0, 0, -18],
        emissive: true,
      }),
      makeBox(5.5, 17, 0, 9, 2.2, 1.4, 'secondary', {
        pivot: [5.5, 17, 0],
        rotation: [0, 0, 18],
        emissive: true,
      }),
      makeBox(0, 22, 0, 5.2, 5.2, 5.2, 'primary', { emissive: true }),
      makeBox(0, 22, 0, 3.2, 3.2, 3.2, 'core', {
        pivot: [0, 22, 0],
        rotation: [0, 45, 45],
        emissive: true,
      }),
    ],
  },
];

const avatarAbility: AbilityDefinition = {
  id: 'avatar',
  entitySkillId: 'elemental:avatar_triad',
  entityUltId: 'elemental:avatar_convergence',
  itemSkillId: 'elemental:avatar_skill_scroll',
  itemUltId: 'elemental:avatar_ult_scroll',
  nameJa: '輪廻',
  styleJa: '輪廻の型',
  avatarMotifJa: 'アバター状態・四元素神光（100キル解放）',
  descriptionJa:
    '累計100キルで解放される伝説の最終役職。浮遊しながら火・水・土・風の四元素環を纏い、最大28m先まで貫く蒼白の神光ランスを放つ。',
  accentHex: '#38BDF8',
  secondaryHex: '#F59E0B',
  coreHex: '#F0F9FF',
  darkHex: '#0F172A',
  ambientTintHex: '#0B1A2E',
  roleTag: 'avatar',
  bonusHpHearts: 15,
  weapon: {
    itemId: 'elemental:avatar_weapon',
    iconName: 'elemental_avatar_weapon',
    nameJa: '四元の大杖',
    summaryJa: '滑空杖を模した輪廻の大杖。命中時に短い跳躍上昇を宿す。',
    attackDamage: 8,
    swingDelaySec: 0.15,
    swingCooldownSec: 0.45,
    onHitEffectId: 'jump_boost',
    onHitDurationSec: 2,
    onHitAmplifier: 1,
    onHitKnockback: 0.55,
  },
  telegraphCueJa: '術者が静かに浮遊し、火・水・土・風の四元素の環が身体を包み回転する',
  skill: {
    id: 'avatar_triad',
    nameJa: '四元の連弾',
    summaryJa: '最大16m先へ火→水→風の3連元素弾を連続射出！ 炎上・吹飛・打上の3連続コンボで遠距離から制圧する。',
    mechanicId: 'element_triad',
    mechanicLabelJa: '遠距離・3連元素弾(16m)',
    mechanicDetailJa: '照準方向へ①火弾(2秒炎上)→②水弾(押出)→③風弾(打上)を高速連射する。',
    damage: 4,
    cooldownSec: 7.5,
    castTimeSec: 0.14,
    activeDurationSec: 0.92,
    travelDistance: 16.0,
    knockbackHorizontal: 1.25,
    knockbackVertical: 0.62,
    effectId: 'speed',
    effectDurationSec: 0,
    effectAmplifier: 0,
    hitbox: { width: 2.6, height: 2.2, depth: 2.8, offsetForward: 1.8, centerY: 1.45 },
    particleId: 'minecraft:endrod',
    particleCount: 5,
    selfShakeIntensity: 0.2,
    selfShakeDurationSec: 0.22,
    selfSlowDurationSec: 0.15,
    selfSlowAmplifier: 0,
  },
  ult: {
    id: 'avatar_convergence',
    nameJa: '神域・四元素破',
    summaryJa: '四元素の環を纏って浮遊後、照準方向へ28m貫通する蒼白の神光ランスを発射！ 終着点で全方位の聖爆発を起こす。',
    mechanicId: 'avatar_state_lance',
    mechanicLabelJa: '四元素浮遊＋28m貫通神光砲',
    mechanicDetailJa: '照準(上下含む)へ28m貫通し軌道上の敵を全弾ヒット＆打上。着弾/終点で12dmgの神光爆発。',
    damage: 10,
    cooldownSec: 36,
    castTimeSec: 2.0,
    activeDurationSec: 1.9,
    travelDistance: 28.0,
    knockbackHorizontal: 2.4,
    knockbackVertical: 0.95,
    effectId: 'speed',
    effectDurationSec: 0,
    effectAmplifier: 0,
    hitbox: { width: 4.4, height: 3.6, depth: 5.5, offsetForward: 2.4, centerY: 1.85 },
    particleId: 'minecraft:endrod',
    particleCount: 6,
    selfShakeIntensity: 0.38,
    selfShakeDurationSec: 0.55,
    selfSlowDurationSec: 0.25,
    selfSlowAmplifier: 0,
    followCasterDuringCharge: true,
    chargeOffsetForward: 0,
  },
  skillBones: avatarSkillBones,
  ultBones: avatarUltBones,
  weaponBones: avatarWeaponBones,
  evaluateWeaponPose: (_bone, t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return { rotation: [-40 * s, 26 * s, 10 * s], position: [0, 2 * s, 3 * s] };
  },
  evaluateWeaponCasterPose: (t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return {
      body: [0, -20 * s, 0],
      rightArm: [-78 * s - 12, -16 * s, 12 * s],
      leftArm: [-24 * s, 14 * s, -18 * s],
      torsoY: -0.04 * s,
    };
  },
  evaluateWeaponFirstPersonPose: (t) => {
    const s = Math.sin(clamp01(t) * Math.PI);
    return {
      position: [-2 * s, 2.5 * s, 4 * s],
      rotation: [-34 * s, 28 * s, -14 * s],
    };
  },
  evaluateCasterPose: (phase, t) => makeMartialCasterPose(118, 38, phase, t),
  evaluateSkillPose(boneName, t): BonePose {
    const delay = boneName === 'triad_fire' ? 0 : boneName === 'triad_water' ? 0.18 : 0.36;
    const lt = clamp01((t - delay) / 0.62);
    const fade = lt > 0.02 && lt < 0.96 ? 1 : 0.04;
    const p = easeOutCubic(lt);
    return {
      position: [
        boneName === 'triad_fire' ? (1 - p) * 10 : boneName === 'triad_water' ? -(1 - p) * 10 : 0,
        Math.sin(lt * Math.PI) * 5,
        p * 90,
      ],
      rotation: [lt * 420, lt * 360, lt * 240],
      scale: [fade, fade, fade],
    };
  },
  evaluateUltPose(boneName, t, phase): BonePose {
    if (phase === 'ult_charge') {
      const p = easeInOutCubic(t);
      const scaleIn = 0.4 + p * 0.72;
      if (boneName === 'ring_fire') {
        return { rotation: [24, p * 420, 12], scale: [scaleIn, scaleIn, scaleIn] };
      }
      if (boneName === 'ring_water') {
        return { rotation: [-18, p * 360, p * 260], scale: [scaleIn, scaleIn, scaleIn] };
      }
      if (boneName === 'ring_earth') {
        return { rotation: [p * 180, -p * 320, 16], scale: [scaleIn, scaleIn, scaleIn] };
      }
      if (boneName === 'ring_air') {
        return { rotation: [35, p * 520, -p * 340], scale: [scaleIn, scaleIn, scaleIn] };
      }
      return { scale: [0.01, 0.01, 0.01] };
    }
    const fade = t < 0.88 ? 1 : Math.max(0, (1 - t) / 0.12);
    const p = easeOutCubic(Math.min(1, t * 1.12));
    if (boneName === 'ring_fire') {
      return { rotation: [24, t * 620, 12], scale: [1.12 * fade, 1.12 * fade, 1.12 * fade] };
    }
    if (boneName === 'ring_water') {
      return { rotation: [-18, t * 520, t * 380], scale: [1.12 * fade, 1.12 * fade, 1.12 * fade] };
    }
    if (boneName === 'ring_earth') {
      return { rotation: [t * 240, -t * 480, 16], scale: [1.12 * fade, 1.12 * fade, 1.12 * fade] };
    }
    if (boneName === 'ring_air') {
      return { rotation: [35, t * 720, -t * 480], scale: [1.12 * fade, 1.12 * fade, 1.12 * fade] };
    }
    return {
      position: [0, 0, p * 165],
      rotation: [0, 0, t * 360],
      scale: [(0.95 + p * 0.45) * fade, (0.95 + p * 0.45) * fade, (1.0 + p * 0.35) * fade],
    };
  },
  evaluateSkillHitboxOffset(t, cfg) {
    const boltIdx = Math.min(2, Math.floor(t * 3));
    const boltT = (t * 3) - boltIdx;
    return {
      x: 0,
      y: cfg.hitbox.centerY,
      z: cfg.hitbox.offsetForward + cfg.travelDistance * easeOutCubic(boltT),
      scale: 1,
      active: t >= 0.03 && t <= 0.96,
    };
  },
  evaluateUltHitboxOffset(t, cfg) {
    return {
      x: 0,
      y: cfg.hitbox.centerY,
      z: cfg.hitbox.offsetForward + cfg.travelDistance * easeOutCubic(Math.min(1, t * 1.08)),
      scale: t >= 0.84 ? 1.55 : 1.05,
      active: t >= 0.04 && t <= 0.96,
    };
  },
};

export const KILL_UNLOCK_ABILITIES: AbilityDefinition[] = [
  combustionAbility,
  avatarAbility,
];
