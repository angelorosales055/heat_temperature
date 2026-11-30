/**
 * ============================================================================
 * Cooling Cup Lab 3D — Thermodynamics: Heat & Temperature Interactive 3D Lab
 * ============================================================================
 *
 * Physics Model Summary:
 *  1. Convective Heat Transfer (Newton's Law of Cooling / Heating):
 *       P = dQ/dt = m0 * c_w * k * (T_env - T)
 *     where k = (h * A) / (m0 * c_w) [min^-1] is the convective constant
 *     referenced to initial liquid water mass m0.
 *
 *  2. Sensible Heat (temperature change without phase change):
 *       Q = m * c * ΔT
 *       - Liquid water: c_w   = 4186 J/(kg·°C)
 *       - Solid ice:    c_ice = 2090 J/(kg·°C)
 *
 *  3. Latent Heat of Vaporization (isothermal 100 °C Liquid -> Gas plateau):
 *       Q_v = m_evap * L_v,   L_v = 2,260,000 J/kg
 *
 *  4. Latent Heat of Fusion (isothermal 0 °C Liquid -> Solid plateau):
 *       Q_f = m_ice  * L_f,   L_f =   334,000 J/kg
 *
 * 3D Rendering & Molecular Phase Engine (Zero External Dependencies):
 *  - Custom interactive 3D perspective camera (drag to orbit, scroll to zoom,
 *    cinematic Auto-Orbit mode) rendered onto High-DPI HTML5 Canvas.
 *  - Thermal Color Spectrum: hot liquid glows fiery orange/amber (55–100 °C),
 *    cooling smoothly into crisp arctic blue (0–40 °C), and freezing from the
 *    3D center outward into a faceted snow-white crystalline ice block (≤ 0 °C).
 *  - 3D Solid / Liquid / Gas Molecular Simulation:
 *      * Solid:  3D hexagonal lattice with visible icy hydrogen-bond struts
 *                vibrating in place (locking from center outward during freeze).
 *      * Liquid: Free-flowing 3D H2O molecules with transient neighbor links,
 *                shifting smoothly from hot glowing orange to slow cold blue.
 *      * Gas:    High-energy orange-gold H2O molecules escaping the boiling
 *                100 °C surface into open 3D air with kinetic motion trails.
 *  - Includes a realistic 3D centerpiece glass thermometer and 3D spinning fan.
 */

(function (root) {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. Physical Constants (SI Units)
  // --------------------------------------------------------------------------
  const PHYSICS = Object.freeze({
    C_WATER: 4186,           // Specific heat capacity of liquid water [J/(kg·°C)]
    C_ICE: 2090,             // Specific heat capacity of solid ice [J/(kg·°C)]
    L_VAPORIZATION: 2260000, // Latent heat of vaporization at 100 °C [J/kg]
    L_FUSION: 334000,        // Latent heat of fusion at 0 °C [J/kg]
    T_BOIL: 100.0,           // Normal boiling point of water at 1 atm [°C]
    T_FREEZE: 0.0,           // Normal freezing/melting point of water [°C]
    KELVIN_OFFSET: 273.15    // Conversion offset from °C to Kelvin [K]
  });

  // --------------------------------------------------------------------------
  // 2. Built-in Experiment Scenarios
  // --------------------------------------------------------------------------
  const SCENARIOS = {
    boil_to_ice: {
      name: "Boil to ice",
      description:
        "First 7 min in a 140 °C hot chamber so both cups glow hot orange and boil into steam. Then both move into −25 °C freezer air, cooling to blue and freezing white from the center outward.",
      hasTransfer: true,
      transferTime: 7.0,
      duration: 60.0,
      startTemp: 80,
      chamberTemp: 140,
      airTemp: -25,
      targetTemp: 0,
      kA: 0.12,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    },
    cooling_cup: {
      name: "Cooling cup (Room air)",
      description:
        "Hot 95 °C orange water cools down in 22 °C room air. Compare how still air (Cup A) and the 3D fan (Cup B) calm the simmering orange liquid into cool blue water.",
      hasTransfer: false,
      transferTime: 0,
      duration: 45.0,
      startTemp: 95,
      chamberTemp: 140,
      airTemp: 22,
      targetTemp: 40,
      kA: 0.10,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    },
    rapid_freeze: {
      name: "Cold blue water to solid ice",
      description:
        "Cool 25 °C blue water is placed in a −25 °C freezer. Watch the water settle glassy still at 0 °C, then crystallize from blue liquid to solid white ice starting from the 3D center outward.",
      hasTransfer: false,
      transferTime: 0,
      duration: 50.0,
      startTemp: 25,
      chamberTemp: 140,
      airTemp: -25,
      targetTemp: 0,
      kA: 0.12,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    },
    heat_to_boil: {
      name: "Heat to fiery orange boil",
      description:
        "Cold 15 °C blue water heats inside a 160 °C chamber. Watch it transition from calm blue to glowing hot orange, launching energetic gas molecules into steam at 100 °C.",
      hasTransfer: false,
      transferTime: 0,
      duration: 30.0,
      startTemp: 15,
      chamberTemp: 160,
      airTemp: 160,
      targetTemp: 100,
      kA: 0.11,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    },
    ice_to_boil: {
      name: "Solid ice to boiling gas",
      description:
        "Begin with −20 °C solid white ice in a 150 °C chamber. Observe all three states of matter: rigid solid lattice melting at 0 °C into blue liquid, warming to hot orange, and boiling into gas at 100 °C.",
      hasTransfer: false,
      transferTime: 0,
      duration: 45.0,
      startTemp: -20,
      chamberTemp: 150,
      airTemp: 150,
      targetTemp: 100,
      kA: 0.12,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    },
    manual_explorer: {
      name: "Manual temperature explorer",
      description:
        "Drag the Thermal & Molecular State slider to smoothly transform 3D water from solid frosted-white ice (−25 °C), through center-outward freezing, cold blue liquid, warm amber, and fiery orange boiling gas (100 °C).",
      hasTransfer: true,
      transferTime: 7.0,
      duration: 60.0,
      startTemp: 80,
      chamberTemp: 140,
      airTemp: -25,
      targetTemp: 0,
      kA: 0.12,
      kB: 0.18,
      mass: 0.25,
      initialTime: 0
    }
  };

  // --------------------------------------------------------------------------
  // 3. Thermodynamic Numerical Integrator (Energy-Conserving Substep Solver)
  // --------------------------------------------------------------------------
  function getAmbientTemp(t, config) {
    if (config.hasTransfer && t < config.transferTime) {
      return config.chamberTemp;
    }
    return config.airTemp;
  }

  function computeAgitation(T, phase, iceFraction, heatRatePerKg, isBoiling) {
    if (phase === "solid" || iceFraction >= 0.999) return 0;
    if (phase === "freezing" || phase === "melting") {
      return Math.max(0, (1 - iceFraction) * 0.035);
    }
    if (isBoiling) {
      const fluxFactor = clamp(heatRatePerKg / 38000, 0.12, 1.0);
      return 0.72 + 0.28 * fluxFactor;
    }
    const normT = clamp(T / PHYSICS.T_BOIL, 0, 1);
    return 0.03 + 0.22 * normT + 0.45 * Math.pow(normT, 3.2);
  }

  function simulateCupTrajectory(config, k) {
    const dt = 0.02; // minutes
    const steps = Math.round(config.duration / dt);
    const mass0 = Math.max(0.01, config.mass);

    let T = clamp(config.startTemp, -40, 100);
    let iceMass = T < PHYSICS.T_FREEZE ? 1.0 : 0.0;
    let liquidMass = 1.0 - iceMass;
    let evapMass = 0.0;
    let cumQ = 0.0;

    const samples = new Array(steps + 1);
    let firstTargetTime = null;
    let firstBoilTime = null;
    let firstFreezeStartTime = null;
    let fullFreezeTime = null;

    const startsAboveTarget = T > config.targetTemp;
    const startsBelowTarget = T < config.targetTemp;

    function recordSample(index, t, envT, powerW, dTdt, phase) {
      const remaining = Math.max(1e-9, liquidMass + iceMass);
      const iceFraction = iceMass / remaining;
      const isBoiling = phase === "boiling";
      const heatRatePerKg = PHYSICS.C_WATER * k * Math.max(0, envT - T);
      const agitation = computeAgitation(T, phase, iceFraction, heatRatePerKg, isBoiling);

      samples[index] = {
        t,
        T,
        envT,
        liquidMass,
        iceMass,
        evapMass,
        iceFraction,
        cumQ,
        powerW,
        dTdt,
        phase,
        agitation
      };
    }

    const env0 = getAmbientTemp(0, config);
    const p0 = (mass0 * PHYSICS.C_WATER * k * (env0 - T)) / 60.0;
    const initialPhase =
      iceMass >= 0.999 ? "solid" : T >= PHYSICS.T_BOIL && env0 > PHYSICS.T_BOIL ? "boiling" : "liquid";
    const initHeatCap = iceMass > 0.5 ? PHYSICS.C_ICE : PHYSICS.C_WATER;
    const initSlope =
      initialPhase === "boiling" || (T === 0 && env0 < 0)
        ? 0
        : (PHYSICS.C_WATER / initHeatCap) * k * (env0 - T);

    recordSample(0, 0, env0, p0, initSlope, initialPhase);
    if (Math.abs(T - config.targetTemp) < 1e-6) firstTargetTime = 0;

    for (let i = 1; i <= steps; i++) {
      const tPrev = (i - 1) * dt;
      const tCurr = i * dt;
      const envT = getAmbientTemp(tPrev + 0.5 * dt, config);

      const prevT = T;
      const prevIceFrac = iceMass / Math.max(1e-9, liquidMass + iceMass);

      let dq = PHYSICS.C_WATER * k * (envT - T) * dt;
      const powerW = (mass0 * PHYSICS.C_WATER * k * (envT - T)) / 60.0;

      if (liquidMass + iceMass > 1e-6) {
        cumQ += dq * mass0;
      }

      let guard = 0;
      let stepPhase = "liquid";

      while (Math.abs(dq) > 1e-9 && guard < 6) {
        guard++;
        if (liquidMass + iceMass <= 1e-6) {
          stepPhase = "evaporated";
          dq = 0;
          break;
        }

        if (dq > 0) {
          if (T < PHYSICS.T_FREEZE - 1e-9) {
            const energyToZero = iceMass * PHYSICS.C_ICE * (PHYSICS.T_FREEZE - T);
            if (dq < energyToZero) {
              T += dq / (iceMass * PHYSICS.C_ICE);
              dq = 0;
              stepPhase = "solid";
            } else {
              T = PHYSICS.T_FREEZE;
              dq -= energyToZero;
              stepPhase = "melting";
            }
          } else if (T <= PHYSICS.T_FREEZE + 1e-9 && iceMass > 1e-9) {
            const energyToMeltAll = iceMass * PHYSICS.L_FUSION;
            if (dq < energyToMeltAll) {
              const dm = dq / PHYSICS.L_FUSION;
              iceMass = Math.max(0, iceMass - dm);
              liquidMass += dm;
              T = PHYSICS.T_FREEZE;
              dq = 0;
              stepPhase = "melting";
            } else {
              liquidMass += iceMass;
              iceMass = 0;
              dq -= energyToMeltAll;
              T = PHYSICS.T_FREEZE;
              stepPhase = "liquid";
            }
          } else if (T < PHYSICS.T_BOIL - 1e-9) {
            const energyToBoil = liquidMass * PHYSICS.C_WATER * (PHYSICS.T_BOIL - T);
            if (dq < energyToBoil) {
              T += dq / (liquidMass * PHYSICS.C_WATER);
              dq = 0;
              stepPhase = "liquid";
            } else {
              T = PHYSICS.T_BOIL;
              dq -= energyToBoil;
              stepPhase = "boiling";
            }
          } else {
            const dm = Math.min(liquidMass, dq / PHYSICS.L_VAPORIZATION);
            liquidMass -= dm;
            evapMass += dm;
            T = PHYSICS.T_BOIL;
            dq = 0;
            stepPhase = liquidMass <= 1e-6 ? "evaporated" : "boiling";
          }
        } else {
          const qOut = -dq;
          if (T > PHYSICS.T_FREEZE + 1e-9) {
            const energyToZero = liquidMass * PHYSICS.C_WATER * (T - PHYSICS.T_FREEZE);
            if (qOut < energyToZero) {
              T -= qOut / (liquidMass * PHYSICS.C_WATER);
              dq = 0;
              stepPhase = "liquid";
            } else {
              T = PHYSICS.T_FREEZE;
              dq = -(qOut - energyToZero);
              stepPhase = "freezing";
            }
          } else if (T >= PHYSICS.T_FREEZE - 1e-9 && liquidMass > 1e-9) {
            const energyToFreezeAll = liquidMass * PHYSICS.L_FUSION;
            if (qOut < energyToFreezeAll) {
              const dm = qOut / PHYSICS.L_FUSION;
              liquidMass = Math.max(0, liquidMass - dm);
              iceMass += dm;
              T = PHYSICS.T_FREEZE;
              dq = 0;
              stepPhase = "freezing";
            } else {
              iceMass += liquidMass;
              liquidMass = 0;
              dq = -(qOut - energyToFreezeAll);
              T = PHYSICS.T_FREEZE;
              stepPhase = "solid";
            }
          } else {
            const effMass = Math.max(1e-6, iceMass);
            T -= qOut / (effMass * PHYSICS.C_ICE);
            dq = 0;
            stepPhase = "solid";
          }
        }
      }

      if (guard === 0) {
        if (iceMass > 0.999) stepPhase = "solid";
        else if (iceMass > 1e-5 && liquidMass > 1e-5) stepPhase = "freezing";
        else stepPhase = "liquid";
      }

      const dTdt = (T - prevT) / dt;
      const currIceFrac = iceMass / Math.max(1e-9, liquidMass + iceMass);

      if (firstTargetTime === null) {
        const hitDown = startsAboveTarget && prevT > config.targetTemp && T <= config.targetTemp;
        const hitUp = startsBelowTarget && prevT < config.targetTemp && T >= config.targetTemp;
        if (hitDown || hitUp) {
          const frac = Math.abs(T - prevT) > 1e-9 ? (config.targetTemp - prevT) / (T - prevT) : 1;
          firstTargetTime = tPrev + clamp(frac, 0, 1) * dt;
        }
      }
      if (firstBoilTime === null && stepPhase === "boiling") firstBoilTime = tCurr;
      if (firstFreezeStartTime === null && currIceFrac > 0.001 && prevIceFrac <= 0.001) firstFreezeStartTime = tCurr;
      if (fullFreezeTime === null && currIceFrac >= 0.999 && prevIceFrac < 0.999) fullFreezeTime = tCurr;

      recordSample(i, tCurr, envT, powerW, dTdt, stepPhase);
    }

    return {
      dt,
      duration: config.duration,
      samples,
      milestones: { firstTargetTime, firstBoilTime, firstFreezeStartTime, fullFreezeTime }
    };
  }

  function sampleAtTime(traj, t) {
    const clampedT = clamp(t, 0, traj.duration);
    const exactIdx = clampedT / traj.dt;
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(traj.samples.length - 1, i0 + 1);
    const f = exactIdx - i0;
    const s0 = traj.samples[i0];
    const s1 = traj.samples[i1];
    if (i0 === i1) return s0;

    return {
      t: clampedT,
      T: lerp(s0.T, s1.T, f),
      envT: f < 0.5 ? s0.envT : s1.envT,
      liquidMass: lerp(s0.liquidMass, s1.liquidMass, f),
      iceMass: lerp(s0.iceMass, s1.iceMass, f),
      evapMass: lerp(s0.evapMass, s1.evapMass, f),
      iceFraction: lerp(s0.iceFraction, s1.iceFraction, f),
      cumQ: lerp(s0.cumQ, s1.cumQ, f),
      powerW: lerp(s0.powerW, s1.powerW, f),
      dTdt: lerp(s0.dTdt, s1.dTdt, f),
      phase: f < 0.5 ? s0.phase : s1.phase,
      agitation: lerp(s0.agitation, s1.agitation, f)
    };
  }

  function computeManualStates(sliderVal, mass0) {
    function buildCupState(isFan) {
      let T = 0;
      let iceFraction = 0;
      let evapMass = 0;
      let phase = "liquid";
      let envT = 25;
      let agitation = 0;
      let powerW = 0;

      if (sliderVal <= 18) {
        const u = sliderVal / 18;
        T = lerp(-25, 0, u);
        iceFraction = 1.0;
        phase = "solid";
        envT = -25;
        agitation = 0;
        powerW = (-mass0 * PHYSICS.C_WATER * (isFan ? 0.18 : 0.12) * Math.max(2, T - envT)) / 60;
      } else if (sliderVal <= 36) {
        const u = (sliderVal - 18) / 18;
        const shiftedU = clamp(isFan ? u - 0.08 : u + 0.06, 0, 1);
        T = 0.0;
        iceFraction = 1 - shiftedU;
        phase = iceFraction >= 0.995 ? "solid" : iceFraction <= 0.005 ? "liquid" : "freezing";
        envT = -22;
        agitation = computeAgitation(0, phase, iceFraction, 0, false);
        powerW = -(mass0 * PHYSICS.C_WATER * (isFan ? 0.18 : 0.12) * 22) / 60;
      } else if (sliderVal <= 82) {
        const u = (sliderVal - 36) / 46;
        T = lerp(0.5, 99.5, u);
        iceFraction = 0;
        phase = "liquid";
        envT = T > 50 ? 140 : -5;
        agitation = computeAgitation(T, "liquid", 0, 0, false);
        const k = isFan ? 0.18 : 0.12;
        powerW = (mass0 * PHYSICS.C_WATER * k * (envT - T)) / 60;
      } else {
        const u = (sliderVal - 82) / 18;
        T = 100.0;
        iceFraction = 0;
        phase = "boiling";
        envT = lerp(120, 200, u);
        const k = isFan ? 0.18 : 0.12;
        const heatRatePerKg = PHYSICS.C_WATER * k * (envT - 100);
        agitation = computeAgitation(100, "boiling", 0, heatRatePerKg, true);
        evapMass = clamp(u * (isFan ? 0.14 : 0.09), 0, 0.25);
        powerW = (mass0 * heatRatePerKg) / 60;
      }

      const remaining = 1 - evapMass;
      const iceMass = remaining * iceFraction;
      const liquidMass = remaining * (1 - iceFraction);
      const cumQ =
        mass0 *
        (liquidMass * PHYSICS.C_WATER * T -
          iceMass * PHYSICS.L_FUSION +
          iceMass * PHYSICS.C_ICE * Math.min(0, T) +
          evapMass * (PHYSICS.C_WATER * 100 + PHYSICS.L_VAPORIZATION));

      return {
        t: 0,
        T,
        envT,
        liquidMass,
        iceMass,
        evapMass,
        iceFraction,
        cumQ,
        powerW,
        dTdt: 0,
        phase,
        agitation
      };
    }

    return { A: buildCupState(false), B: buildCupState(true) };
  }

  // --------------------------------------------------------------------------
  // 4. Thermal Color Spectrum & Utility Helpers
  //    Hot = Glowing Fiery Orange | Warm = Golden Amber | Cold = Arctic Blue | Ice = Frost White
  // --------------------------------------------------------------------------
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgb(c1, c2, t) {
    const f = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], f)),
      Math.round(lerp(c1[1], c2[1], f)),
      Math.round(lerp(c1[2], c2[2], f))
    ];
  }

  function rgbStr(rgb, alpha = 1) {
    return alpha >= 0.999
      ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
      : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
  }

  /**
   * Computes a rich 3D lighting palette for the liquid body based on live temperature:
   *   0 °C  -> Deep Arctic Sapphire Blue
   *   25 °C -> Crisp Cold Ocean Blue
   *   46 °C -> Transitional Soft Sky-Amber
   *   68 °C -> Glowing Warm Orange-Amber
   *  100 °C -> Fiery Molten Boiling Orange
   */
  function getThermalLiquidColors(T) {
    const stops = [
      { t: 0,   hi: [78, 186, 248],  mid: [24, 118, 204],  deep: [10, 58, 118],  glow: [66, 182, 248] },
      { t: 30,  hi: [104, 204, 252], mid: [40, 146, 222],  deep: [16, 80, 148],  glow: [86, 196, 248] },
      { t: 44,  hi: [152, 214, 245], mid: [82, 166, 218],  deep: [34, 102, 158], glow: [130, 198, 235] },
      { t: 56,  hi: [255, 206, 112], mid: [238, 138, 44],  deep: [158, 72, 16],  glow: [252, 164, 68] },
      { t: 74,  hi: [255, 192, 84],  mid: [242, 108, 24],  deep: [162, 46, 10],  glow: [255, 136, 40] },
      { t: 100, hi: [255, 196, 76],  mid: [248, 86, 14],   deep: [168, 32, 4],   glow: [255, 112, 22] }
    ];

    const tc = clamp(T, 0, 100);
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (tc >= a.t && tc <= b.t) {
        const f = (tc - a.t) / Math.max(1e-5, b.t - a.t);
        return {
          hi: lerpRgb(a.hi, b.hi, f),
          mid: lerpRgb(a.mid, b.mid, f),
          deep: lerpRgb(a.deep, b.deep, f),
          glow: lerpRgb(a.glow, b.glow, f)
        };
      }
    }
    return stops[stops.length - 1];
  }

  function formatSigned(val, decimals, unit) {
    const sign = val > 0.05 ? "+" : val < -0.05 ? "−" : "";
    return `${sign}${Math.abs(val).toFixed(decimals)} ${unit}`;
  }

  function formatPhaseLabel(state) {
    if (state.phase === "evaporated") return "Fully evaporated (Gas)";
    if (state.phase === "boiling") return `Boiling · ${(state.evapMass * 100).toFixed(2)}% evaporated`;
    if (state.phase === "freezing") return `Freezing · ${(state.iceFraction * 100).toFixed(0)}% solid ice`;
    if (state.phase === "melting") return `Melting · ${(state.iceFraction * 100).toFixed(0)}% ice left`;
    if (state.phase === "solid") return state.T < -10 ? "Deep solid ice · 100% frozen" : "Solid ice · 100% frozen";
    if (state.T >= 82) return "Hot orange · Near boiling";
    if (state.T >= 48) return state.powerW >= 0 ? "Heating · Warm orange" : "Cooling · Warm amber";
    if (state.T >= 20) return state.powerW >= 0 ? "Warming · Cool blue" : "Cooling · Calming blue";
    if (state.T > 3) return "Cold blue · Calm liquid";
    return "Mirror-calm · Ready to freeze";
  }

  function formatMolecularStateLabel(state) {
    if (state.phase === "evaporated") return "State: GAS · Free fast vapor molecules";
    if (state.phase === "boiling") return "State: LIQUID → GAS · Energized orange H₂O escaping into air";
    if (state.phase === "solid") return "State: SOLID · Rigid 3D hexagonal crystal lattice vibrating in place";
    if (state.phase === "freezing") {
      return `State: LIQUID → SOLID · ${(state.iceFraction * 100).toFixed(0)}% locked in center crystal lattice`;
    }
    if (state.phase === "melting") {
      return `State: SOLID → LIQUID · Crystal bonds breaking (${(state.iceFraction * 100).toFixed(0)}% lattice left)`;
    }
    if (state.T >= 75) return "State: HOT LIQUID · High-speed orange molecules + early vapor escape";
    if (state.T >= 45) return "State: WARM LIQUID · Brisk gliding molecules with transient bonds";
    return "State: COLD LIQUID · Slow calm blue molecules approaching freeze";
  }

  function getTempReadoutColor(T, phase) {
    if (phase === "boiling" || T >= 70) return "#ff9842";
    if (T >= 48) return "#f7c26b";
    if (phase === "solid" || phase === "freezing" || T <= 0.1) return "#e3f6ff";
    return "#67c9f5";
  }

  // Export physics engine for automated Node verification
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      PHYSICS,
      SCENARIOS,
      simulateCupTrajectory,
      sampleAtTime,
      computeManualStates,
      getAmbientTemp,
      getThermalLiquidColors
    };
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  // --------------------------------------------------------------------------
  // 5. 3D Perspective Camera & Vector Math
  // --------------------------------------------------------------------------
  const camera = {
    yaw: -0.13,        // Subtle 3/4 view angle showing real cylindrical depth
    pitch: 0.27,       // Elevated ~15.5° looking into the glowing liquid surfaces
    dist: 8.4,
    targetYaw: -0.13,
    targetPitch: 0.27,
    targetDist: 8.4,
    target: { x: 0.12, y: 1.08, z: 0.0 },
    fov: 595,
    autoOrbit: false,
    isDragging: false,
    lastX: 0,
    lastY: 0
  };

  /**
   * Projects a 3D world point (x, y, z) through the orbiting perspective camera
   * onto 2D canvas coordinates { sx, sy, depth, scale }.
   */
  function project3D(wx, wy, wz, W, H) {
    const dx = wx - camera.target.x;
    const dy = wy - camera.target.y;
    const dz = wz - camera.target.z;

    const cy = Math.cos(camera.yaw);
    const sy = Math.sin(camera.yaw);
    const cp = Math.cos(camera.pitch);
    const sp = Math.sin(camera.pitch);

    // Rotate around Y (yaw)
    const x1 = dx * cy + dz * sy;
    const z1 = -dx * sy + dz * cy;

    // Rotate around X (pitch)
    const y2 = dy * cp - z1 * sp;
    const z2 = dy * sp + z1 * cp;

    const camZ = camera.dist - z2; // positive distance in front of camera
    const safeZ = Math.max(0.8, camZ);
    const scale = camera.fov / safeZ;

    return {
      sx: W * 0.5 + x1 * scale,
      sy: H * 0.53 - y2 * scale,
      depth: safeZ,
      scale
    };
  }

  /**
   * Computes camera world position for 3D Fresnel / back-face lighting checks.
   */
  function getCameraWorldPos() {
    const cy = Math.cos(camera.yaw);
    const sy = Math.sin(camera.yaw);
    const cp = Math.cos(camera.pitch);
    const sp = Math.sin(camera.pitch);
    return {
      x: camera.target.x - camera.dist * cp * sy,
      y: camera.target.y + camera.dist * sp,
      z: camera.target.z + camera.dist * cp * cy
    };
  }

  // --------------------------------------------------------------------------
  // 6. Application State & 3D Molecular / Bubble / Steam Pools
  // --------------------------------------------------------------------------
  const appState = {
    scenarioKey: "boil_to_ice",
    config: { ...SCENARIOS.boil_to_ice },
    trajA: null,
    trajB: null,
    currentTime: 0,
    isPlaying: true,
    speed: 1,
    manualSlider: 90,
    molecularView: true, // Enabled by default to showcase Solid/Liquid/Gas 3D transitions
    visualClock: 0,
    fanAngle: 0,
    hoverTime: null,
    isDraggingChart: false
  };

  /**
   * Creates 3D particle pools for each beaker:
   *  - 46 3D boiling bubbles (cylindrical coordinates r, theta, yNorm)
   *  - 18 3D steam plumes rising above rim
   *  - 30 3D H2O molecules organized into a true 3D hexagonal ice crystal lattice
   *    (3 vertical layers × center + hexagonal ring) that dynamically breaks into
   *    flowing liquid and launches escaping gas molecules above the surface!
   *  - 16 dedicated escaping 3D GAS molecules that break free at 100 °C boiling!
   */
  function createCupParticles3D(seedOffset) {
    const bubbles = [];
    for (let i = 0; i < 46; i++) {
      const a = ((i * 137.5 + seedOffset * 29) % 360) * (Math.PI / 180);
      const rNorm = 0.12 + (((i * 31 + seedOffset * 11) % 72) / 100);
      bubbles.push({
        angle: a,
        rNorm,
        yNorm: ((i * 53 + seedOffset * 19) % 100) / 100,
        radius: 0.032 + ((i * 17) % 24) * 0.0018,
        speed: 0.42 + ((i * 23) % 45) / 100,
        wobblePhase: i * 1.4 + seedOffset,
        threshold: i / 46
      });
    }

    const steam = [];
    for (let i = 0; i < 18; i++) {
      const a = ((i * 73 + seedOffset * 41) % 360) * (Math.PI / 180);
      steam.push({
        angle: a,
        rNorm: 0.1 + ((i * 19) % 62) / 100,
        progress: i / 18,
        speed: 0.25 + ((i * 13) % 22) / 100,
        swayPhase: i * 1.2 + seedOffset,
        threshold: i / 18
      });
    }

    // 27 3D H2O molecules arranged in 3 crystal layers (yNorm = 0.20, 0.50, 0.80)
    // Each layer has 1 center molecule + 6 hexagonal ring molecules + 2 outer edge nodes
    const molecules = [];
    const layerHeights = [0.20, 0.50, 0.80];
    let idx = 0;
    for (let ly = 0; ly < layerHeights.length; ly++) {
      const yL = layerHeights[ly];
      const layerRot = ly % 2 === 0 ? 0 : Math.PI / 6;

      // Center core molecule of this layer
      const pts = [{ lx: 0, lz: 0 }];
      // 6 hexagonal crystal ring molecules
      for (let k = 0; k < 6; k++) {
        const ang = layerRot + (k * Math.PI) / 3;
        pts.push({ lx: Math.cos(ang) * 0.56, lz: Math.sin(ang) * 0.56 });
      }
      // 2 outer rim molecules
      for (let k = 0; k < 2; k++) {
        const ang = layerRot + k * Math.PI + 0.52;
        pts.push({ lx: Math.cos(ang) * 0.82, lz: Math.sin(ang) * 0.82 });
      }

      for (const pt of pts) {
        const distCenter = Math.hypot(pt.lx, (yL - 0.5) * 1.45, pt.lz);
        molecules.push({
          id: idx,
          lx: pt.lx,
          ly: yL,
          lz: pt.lz,
          distCenter, // Used so freezing locks center molecules FIRST and expands outward!
          x: pt.lx,
          y: yL,
          z: pt.lz,
          vx: Math.sin(idx * 2.3 + seedOffset) * 0.55,
          vy: Math.cos(idx * 1.9 + seedOffset) * 0.45,
          vz: Math.sin(idx * 3.1 + seedOffset) * 0.55,
          rot: idx * 0.85,
          vibePhase: idx * 1.7 + seedOffset,
          isFrozen: false
        });
        idx++;
      }
    }

    // 16 escaping 3D GAS molecules that launch out of the hot/boiling surface into open air!
    const gasMolecules = [];
    for (let i = 0; i < 16; i++) {
      const ang = ((i * 89 + seedOffset * 37) % 360) * (Math.PI / 180);
      gasMolecules.push({
        x: Math.cos(ang) * 0.45,
        y: 0.1 + (i / 16) * 1.35, // height above fluid surface
        z: Math.sin(ang) * 0.45,
        vx: Math.cos(ang) * (0.35 + (i % 4) * 0.18),
        vy: 0.85 + ((i * 19) % 50) / 100,
        vz: Math.sin(ang) * (0.35 + ((i + 2) % 4) * 0.18),
        rot: i * 1.1,
        life: i / 16,
        threshold: i / 16
      });
    }

    return { bubbles, steam, molecules, gasMolecules };
  }

  const cupVisuals = {
    A: createCupParticles3D(1),
    B: createCupParticles3D(7)
  };

  // --------------------------------------------------------------------------
  // 7. DOM References
  // --------------------------------------------------------------------------
  const dom = {
    benchStage: document.getElementById("benchStage"),
    benchCanvas: document.getElementById("benchCanvas"),
    chartCanvas: document.getElementById("chartCanvas"),
    chartTooltip: document.getElementById("chartTooltip"),
    ambientReadout: document.getElementById("ambientReadout"),
    stageStatusPill: document.getElementById("stageStatusPill"),
    timeReadout: document.getElementById("timeReadout"),
    tempA: document.getElementById("tempA"),
    tempB: document.getElementById("tempB"),
    phaseA: document.getElementById("phaseA"),
    phaseB: document.getElementById("phaseB"),
    heatRateA: document.getElementById("heatRateA"),
    heatRateB: document.getElementById("heatRateB"),
    molStateA: document.getElementById("molStateA"),
    molStateB: document.getElementById("molStateB"),

    timeControlsBar: document.getElementById("timeControlsBar"),
    manualControlsBar: document.getElementById("manualControlsBar"),
    manualThermalSlider: document.getElementById("manualThermalSlider"),
    manualStateReadout: document.getElementById("manualStateReadout"),
    btnPlayPause: document.getElementById("btnPlayPause"),
    playPauseIcon: document.getElementById("playPauseIcon"),
    playPauseLabel: document.getElementById("playPauseLabel"),
    btnReset: document.getElementById("btnReset"),
    timeSlider: document.getElementById("timeSlider"),
    speedButtons: document.querySelectorAll(".speed-btn"),
    presetChips: document.querySelectorAll(".preset-chip"),

    scenarioSelect: document.getElementById("scenarioSelect"),
    scenarioDescription: document.getElementById("scenarioDescription"),
    numericSettingsWrap: document.getElementById("numericSettingsWrap"),
    manualSettingsNote: document.getElementById("manualSettingsNote"),
    rowChamberTemp: document.getElementById("rowChamberTemp"),
    labelAirTemp: document.getElementById("labelAirTemp"),
    inputStartTemp: document.getElementById("inputStartTemp"),
    inputChamberTemp: document.getElementById("inputChamberTemp"),
    inputAirTemp: document.getElementById("inputAirTemp"),
    inputTargetTemp: document.getElementById("inputTargetTemp"),
    inputKA: document.getElementById("inputKA"),
    inputKB: document.getElementById("inputKB"),
    inputMass: document.getElementById("inputMass"),

    targetMilestoneTitle: document.getElementById("targetMilestoneTitle"),
    mileTargetA: document.getElementById("mileTargetA"),
    mileTargetB: document.getElementById("mileTargetB"),
    mileFreezeA: document.getElementById("mileFreezeA"),
    mileFreezeB: document.getElementById("mileFreezeB"),
    mileHeatA: document.getElementById("mileHeatA"),
    mileHeatB: document.getElementById("mileHeatB"),

    liveEqNewton: document.getElementById("liveEqNewton"),
    liveEqSensible: document.getElementById("liveEqSensible"),
    liveEqLatentV: document.getElementById("liveEqLatentV"),
    liveEqLatentF: document.getElementById("liveEqLatentF"),
    liveEqKelvin: document.getElementById("liveEqKelvin"),
    dynamicAnalysisBox: document.getElementById("dynamicAnalysisBox"),

    btnMolecular: document.getElementById("btnMolecular"),
    btnAutoOrbit: document.getElementById("btnAutoOrbit"),
    btnResetCamera: document.getElementById("btnResetCamera"),
    cameraAngleReadout: document.getElementById("cameraAngleReadout"),
    btnExportPng: document.getElementById("btnExportPng"),
    eduTabs: document.querySelectorAll(".edu-tab"),
    eduPanels: document.querySelectorAll(".edu-panel"),
    chartHint: document.getElementById("chartHint")
  };

  // --------------------------------------------------------------------------
  // 8. Recompute Trajectories & Sync Telemetry DOM
  // --------------------------------------------------------------------------
  function recomputeSimulation() {
    appState.trajA = simulateCupTrajectory(appState.config, appState.config.kA);
    appState.trajB = simulateCupTrajectory(appState.config, appState.config.kB);
    dom.timeSlider.max = String(appState.config.duration);
    appState.currentTime = clamp(appState.currentTime, 0, appState.config.duration);
    dom.timeSlider.value = String(appState.currentTime);
    updateMilestonesAndAnalysis();
  }

  function getActiveCupStates() {
    if (appState.scenarioKey === "manual_explorer") {
      return computeManualStates(appState.manualSlider, appState.config.mass);
    }
    return {
      A: sampleAtTime(appState.trajA, appState.currentTime),
      B: sampleAtTime(appState.trajB, appState.currentTime)
    };
  }

  function updateMilestonesAndAnalysis() {
    const cfg = appState.config;
    const mA = appState.trajA.milestones;
    const mB = appState.trajB.milestones;

    dom.targetMilestoneTitle.textContent = `First time at ${cfg.targetTemp} °C`;
    dom.mileTargetA.textContent =
      mA.firstTargetTime !== null ? `A · ${mA.firstTargetTime.toFixed(1)} min` : "A · Not reached";
    dom.mileTargetB.textContent =
      mB.firstTargetTime !== null ? `B · ${mB.firstTargetTime.toFixed(1)} min` : "B · Not reached";

    dom.mileFreezeA.textContent =
      mA.fullFreezeTime !== null ? `A · ${mA.fullFreezeTime.toFixed(1)} min` : "A · —";
    dom.mileFreezeB.textContent =
      mB.fullFreezeTime !== null ? `B · ${mB.fullFreezeTime.toFixed(1)} min` : "B · —";

    const ratio = (cfg.kB / Math.max(0.001, cfg.kA)).toFixed(2);
    let summary = `<strong>Current Comparison:</strong> Cup B's 3D fan boosts convective constant <em>k</em> to <strong>${cfg.kB.toFixed(2)} min⁻¹</strong> (${ratio}× Cup A's <strong>${cfg.kA.toFixed(2)} min⁻¹</strong>). `;

    if (mA.firstTargetTime !== null && mB.firstTargetTime !== null) {
      const saved = (mA.firstTargetTime - mB.firstTargetTime).toFixed(1);
      summary += `Cup B reaches ${cfg.targetTemp} °C in <strong>${mB.firstTargetTime.toFixed(1)} min</strong> versus <strong>${mA.firstTargetTime.toFixed(1)} min</strong> for Cup A (${Math.abs(Number(saved)).toFixed(1)} min ${Number(saved) >= 0 ? "faster" : "slower"}). `;
    }
    if (mA.fullFreezeTime !== null && mB.fullFreezeTime !== null) {
      summary += `Across the 0 °C latent heat plateau, Cup B locks 100% into a white solid crystal lattice at <strong>${mB.fullFreezeTime.toFixed(1)} min</strong> vs. <strong>${mA.fullFreezeTime.toFixed(1)} min</strong> for Cup A.`;
    } else if (cfg.airTemp >= 100) {
      const endA = appState.trajA.samples[appState.trajA.samples.length - 1];
      const endB = appState.trajB.samples[appState.trajB.samples.length - 1];
      summary += `By ${cfg.duration} min, Cup B vaporizes <strong>${(endB.evapMass * 100).toFixed(1)}%</strong> into gas vs. <strong>${(endA.evapMass * 100).toFixed(1)}%</strong> in Cup A.`;
    } else {
      summary += `Both curves follow Newton's Law of Cooling exponentially toward ${cfg.airTemp} °C.`;
    }
    dom.dynamicAnalysisBox.innerHTML = summary;
  }

  function updateTelemetryDOM(stateA, stateB) {
    const isManual = appState.scenarioKey === "manual_explorer";
    const envT = stateA.envT;

    // Dynamically tint the 3D studio rim glow (warm molten copper vs arctic blue)
    const isHotEnv = isManual ? stateA.T >= 50 : envT >= 45;
    dom.benchStage.classList.toggle("env-hot", isHotEnv);
    dom.benchStage.classList.toggle("env-cold", !isHotEnv);

    if (isManual) {
      dom.ambientReadout.textContent = "Interactive 3D Thermal Explorer · Drag bench to orbit 3D view";
      dom.timeReadout.textContent = "Live";
      dom.stageStatusPill.textContent =
        stateA.phase === "boiling"
          ? "Gas / Boil"
          : stateA.phase === "freezing"
            ? "Freezing"
            : stateA.phase === "solid"
              ? "Solid ice"
              : stateA.T >= 55
                ? "Hot liquid"
                : "Cold liquid";
      dom.stageStatusPill.className = "phase-pill manual";
      dom.manualStateReadout.textContent = `${stateA.T.toFixed(1)} °C · ${formatPhaseLabel(stateA)}`;
    } else {
      dom.ambientReadout.textContent = `Surrounding air ${Math.round(envT)} °C · Drag bench to rotate 3D view`;
      dom.timeReadout.textContent = `${appState.currentTime.toFixed(1)} min`;

      if (appState.config.hasTransfer) {
        if (appState.currentTime < appState.config.transferTime) {
          dom.stageStatusPill.textContent = "Hot chamber";
          dom.stageStatusPill.className = "phase-pill hot";
        } else {
          dom.stageStatusPill.textContent = envT <= 0 ? "Freezer air" : "Cooling air";
          dom.stageStatusPill.className = "phase-pill cold";
        }
      } else {
        const heating = envT > appState.config.startTemp;
        dom.stageStatusPill.textContent = heating ? "Hot chamber" : envT <= 0 ? "Freezer air" : "Cooling air";
        dom.stageStatusPill.className = `phase-pill ${heating ? "hot" : "cold"}`;
      }
    }

    // Cup A readouts
    dom.tempA.textContent = `${stateA.T.toFixed(1)} °C`;
    dom.tempA.style.color = getTempReadoutColor(stateA.T, stateA.phase);
    dom.phaseA.textContent = formatPhaseLabel(stateA);
    dom.heatRateA.textContent = formatSigned(stateA.powerW, 0, "W");
    dom.molStateA.textContent = formatMolecularStateLabel(stateA);
    dom.molStateA.style.color = stateA.T >= 60 ? "#ffbe7d" : stateA.iceFraction > 0.3 ? "#dff5ff" : "#89d2f5";

    // Cup B readouts
    dom.tempB.textContent = `${stateB.T.toFixed(1)} °C`;
    dom.tempB.style.color = getTempReadoutColor(stateB.T, stateB.phase);
    dom.phaseB.textContent = formatPhaseLabel(stateB);
    dom.heatRateB.textContent = formatSigned(stateB.powerW, 0, "W");
    dom.molStateB.textContent = formatMolecularStateLabel(stateB);
    dom.molStateB.style.color = stateB.T >= 60 ? "#ffbe7d" : stateB.iceFraction > 0.3 ? "#dff5ff" : "#89d2f5";

    // Cumulative Heat Q
    dom.mileHeatA.textContent = `A · ${(stateA.cumQ / 1000).toFixed(1)} kJ`;
    dom.mileHeatB.textContent = `B · ${(stateB.cumQ / 1000).toFixed(1)} kJ`;

    // Live substituted equations
    const mGrams = appState.config.mass * 1000;
    const tLabel = isManual ? "Manual mode" : `At t = ${appState.currentTime.toFixed(1)} min`;
    dom.liveEqNewton.textContent = `${tLabel}: dT/dt (A) = ${formatSigned(stateA.dTdt, 2, "°C/min")} · (B) = ${formatSigned(stateB.dTdt, 2, "°C/min")}`;
    dom.liveEqSensible.textContent = `Heat rate: P_A = ${formatSigned(stateA.powerW, 1, "W")} · P_B = ${formatSigned(stateB.powerW, 1, "W")}  (Q_A = ${(stateA.cumQ / 1000).toFixed(1)} kJ, Q_B = ${(stateB.cumQ / 1000).toFixed(1)} kJ)`;
    dom.liveEqLatentV.textContent = `Evaporated gas: A = ${(stateA.evapMass * mGrams).toFixed(2)} g (${(stateA.evapMass * 100).toFixed(2)}%) · B = ${(stateB.evapMass * mGrams).toFixed(2)} g (${(stateB.evapMass * 100).toFixed(2)}%)`;
    dom.liveEqLatentF.textContent = `Solid crystal ice: A = ${(stateA.iceMass * mGrams).toFixed(1)} g (${(stateA.iceFraction * 100).toFixed(0)}%) · B = ${(stateB.iceMass * mGrams).toFixed(1)} g (${(stateB.iceFraction * 100).toFixed(0)}%)`;
    dom.liveEqKelvin.textContent = `Absolute temp: T_A = ${(stateA.T + PHYSICS.KELVIN_OFFSET).toFixed(2)} K · T_B = ${(stateB.T + PHYSICS.KELVIN_OFFSET).toFixed(2)} K`;
  }

  // --------------------------------------------------------------------------
  // 9. True 3D Laboratory Scene Renderer
  // --------------------------------------------------------------------------
  function prepCanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  /**
   * Steps 3D bubbles, 3D steam plumes, and 3D Solid/Liquid/Gas H2O molecules.
   */
  function stepParticles3D(particles, state, frameDt) {
    const ag = state.agitation;
    const isSolid = state.iceFraction >= 0.995;

    // 1. Rising 3D boiling / simmering bubbles
    const bubbleActivity =
      isSolid || state.phase === "freezing"
        ? 0
        : state.phase === "boiling"
          ? clamp(0.65 + ag * 0.42, 0, 1)
          : clamp((state.T - 60) / 42, 0, 0.52);

    for (let i = 0; i < particles.bubbles.length; i++) {
      const b = particles.bubbles[i];
      if (bubbleActivity > b.threshold) {
        b.yNorm += b.speed * (0.55 + bubbleActivity * 1.7) * frameDt;
        b.angle += 0.9 * frameDt;
        if (b.yNorm > 1.02) {
          b.yNorm = 0.03 + ((i * 11) % 10) * 0.008;
        }
      }
    }

    // 2. Rising 3D steam plumes
    const mistBoost = state.T > 32 && state.envT < 5 ? clamp((state.T - 32) / 68, 0, 0.35) : 0;
    const steamActivity = isSolid
      ? 0
      : state.phase === "boiling"
        ? clamp(0.68 + ag * 0.38, 0, 1)
        : clamp((state.T - 48) / 55 + mistBoost, 0, 0.54);

    for (let i = 0; i < particles.steam.length; i++) {
      const s = particles.steam[i];
      s.progress += s.speed * (0.5 + steamActivity * 1.15) * frameDt;
      if (s.progress >= 1) s.progress -= 1;
    }

    // 3. 3D Solid / Liquid H2O molecules inside the cup
    //    Radius of frozen center-outward crystal in normalized coordinates [0..1.15]
    const freezeRadius = state.iceFraction > 0.005 ? Math.sqrt(state.iceFraction) * 1.08 + Math.pow(state.iceFraction, 3) * 0.25 : 0;
    const liquidSpeed = 0.22 + clamp(state.T / 100, 0, 1) * 1.35 + (state.phase === "boiling" ? 0.7 : 0);

    for (let i = 0; i < particles.molecules.length; i++) {
      const m = particles.molecules[i];
      m.isFrozen = state.iceFraction >= 0.995 || (state.iceFraction > 0.01 && m.distCenter <= freezeRadius);

      if (m.isFrozen) {
        // SOLID STATE: Snap cleanly into 3D hexagonal crystal lattice, vibrate gently in place!
        const snapRate = Math.min(1, frameDt * 9);
        m.x = lerp(m.x, m.lx, snapRate);
        m.y = lerp(m.y, m.ly, snapRate);
        m.z = lerp(m.z, m.lz, snapRate);
        m.rot += 0.25 * frameDt;
      } else {
        // LIQUID STATE: Free-flowing 3D convective tumbling inside cylindrical beaker bounds!
        // Hotter water has faster convection upward in the center and downward near walls
        const rXZ = Math.hypot(m.x, m.z);
        const convY = state.T > 45 ? (rXZ < 0.45 ? 0.45 : -0.35) * (state.T / 100) : 0;
        m.x += m.vx * liquidSpeed * frameDt;
        m.y += (m.vy + convY) * liquidSpeed * frameDt;
        m.z += m.vz * liquidSpeed * frameDt;

        // Cylindrical containment reflection
        const nr = Math.hypot(m.x, m.z);
        if (nr > 0.78) {
          const nx = m.x / nr;
          const nz = m.z / nr;
          m.x = nx * 0.78;
          m.z = nz * 0.78;
          const dot = m.vx * nx + m.vz * nz;
          if (dot > 0) {
            m.vx -= 2 * dot * nx;
            m.vz -= 2 * dot * nz;
          }
        }
        if (m.y < 0.11 || m.y > 0.91) {
          m.vy = -m.vy;
          m.y = clamp(m.y, 0.11, 0.91);
        }
        m.rot += liquidSpeed * 2.4 * frameDt;
      }
    }

    // 4. Escaping 3D GAS molecules above the water surface (active when boiling or near-boil!)
    const gasActivity =
      isSolid || state.phase === "freezing"
        ? 0
        : state.phase === "boiling"
          ? clamp(0.55 + ag * 0.55, 0, 1)
          : clamp((state.T - 76) / 28, 0, 0.35);

    for (let i = 0; i < particles.gasMolecules.length; i++) {
      const g = particles.gasMolecules[i];
      if (gasActivity > g.threshold) {
        const gSpeed = 0.75 + gasActivity * 1.1;
        g.life += 0.52 * gSpeed * frameDt;
        g.x += g.vx * gSpeed * frameDt;
        g.y += g.vy * gSpeed * frameDt;
        g.z += g.vz * gSpeed * frameDt;
        g.rot += 5.5 * frameDt;
        if (g.life >= 1 || g.y > 1.75) {
          const ang = ((i * 89 + appState.visualClock * 95) % 360) * (Math.PI / 180);
          const rad = 0.12 + ((i * 23) % 55) / 100;
          g.x = Math.cos(ang) * rad;
          g.y = 0.04;
          g.z = Math.sin(ang) * rad;
          g.vx = Math.cos(ang) * (0.3 + (i % 4) * 0.22);
          g.vy = 0.9 + ((i * 19) % 45) / 100;
          g.vz = Math.sin(ang) * (0.3 + ((i + 2) % 4) * 0.22);
          g.life = 0;
        }
      }
    }

    return { bubbleActivity, steamActivity, gasActivity };
  }

  /**
   * Projects a 3D horizontal ring of N vertices at center (cx, y, cz) with radius r.
   */
  function projectRing(cx, y, cz, r, segments, W, H, waveFn = null) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const ang = (i / segments) * Math.PI * 2;
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const wy = waveFn ? y + waveFn(ang, wx, wz) : y;
      const p = project3D(wx, wy, wz, W, H);
      pts.push({ sx: p.sx, sy: p.sy, depth: p.depth, ang, wx, wy, wz });
    }
    return pts;
  }

  /**
   * Draws the glossy 3D reflective laboratory tabletop with perspective grid
   * and live thermal floor caustics (glowing orange under hot cups, blue/white under cold/ice!).
   */
  function drawLabTable3D(ctx, W, H, stateA, stateB) {
    const halfX = 4.9;
    const zBack = -2.25;
    const zFront = 2.05;
    const thick = -0.18;

    const pBL = project3D(-halfX, 0, zBack, W, H);
    const pBR = project3D(halfX, 0, zBack, W, H);
    const pFR = project3D(halfX, 0, zFront, W, H);
    const pFL = project3D(-halfX, 0, zFront, W, H);

    const pBLb = project3D(-halfX, thick, zBack, W, H);
    const pBRb = project3D(halfX, thick, zBack, W, H);
    const pFRb = project3D(halfX, thick, zFront, W, H);
    const pFLb = project3D(-halfX, thick, zFront, W, H);

    ctx.save();

    // True 360° solid 3D table side faces (sorted by camera depth so all 4 sides look crisp from any angle!)
    const sides = [
      { pts: [pFL, pFR, pFRb, pFLb], depth: (pFL.depth + pFR.depth) * 0.5, fill: "rgba(9, 15, 23, 0.94)" },
      { pts: [pBR, pBL, pBLb, pBRb], depth: (pBR.depth + pBL.depth) * 0.5, fill: "rgba(8, 13, 20, 0.94)" },
      { pts: [pBL, pFL, pFLb, pBLb], depth: (pBL.depth + pFL.depth) * 0.5, fill: "rgba(12, 18, 27, 0.94)" },
      { pts: [pFR, pBR, pBRb, pFRb], depth: (pFR.depth + pBR.depth) * 0.5, fill: "rgba(12, 18, 27, 0.94)" }
    ];
    sides.sort((a, b) => b.depth - a.depth);

    // Draw the 2 farther side walls behind top slab, then top slab, then the 2 nearer side bevels
    function drawSideFace(side) {
      ctx.fillStyle = side.fill;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(side.pts[0].sx, side.pts[0].sy);
      ctx.lineTo(side.pts[1].sx, side.pts[1].sy);
      ctx.lineTo(side.pts[2].sx, side.pts[2].sy);
      ctx.lineTo(side.pts[3].sx, side.pts[3].sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawSideFace(sides[0]);
    drawSideFace(sides[1]);

    // Table top reflective surface
    ctx.beginPath();
    ctx.moveTo(pBL.sx, pBL.sy);
    ctx.lineTo(pBR.sx, pBR.sy);
    ctx.lineTo(pFR.sx, pFR.sy);
    ctx.lineTo(pFL.sx, pFL.sy);
    ctx.closePath();

    const avgTemp = (stateA.T + stateB.T) * 0.5;
    const minY = Math.min(pBL.sy, pBR.sy, pFL.sy, pFR.sy);
    const maxY = Math.max(pBL.sy, pBR.sy, pFL.sy, pFR.sy);
    const tblGrad = ctx.createLinearGradient(W * 0.5, minY, W * 0.5, maxY);
    if (avgTemp >= 55) {
      tblGrad.addColorStop(0, "rgba(48, 28, 22, 0.88)");
      tblGrad.addColorStop(0.55, "rgba(26, 24, 30, 0.94)");
      tblGrad.addColorStop(1, "rgba(14, 18, 26, 0.96)");
    } else {
      tblGrad.addColorStop(0, "rgba(18, 38, 54, 0.88)");
      tblGrad.addColorStop(0.55, "rgba(13, 28, 42, 0.94)");
      tblGrad.addColorStop(1, "rgba(8, 18, 30, 0.96)");
    }
    ctx.fillStyle = tblGrad;
    ctx.fill();

    // Subtle 3D perspective lab bench grid lines + thermal caustics
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.065)";
    ctx.lineWidth = 1;
    for (let gx = -4; gx <= 4; gx += 1) {
      const a = project3D(gx, 0.002, zBack, W, H);
      const b = project3D(gx, 0.002, zFront, W, H);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    for (let gz = -2; gz <= 2; gz += 0.8) {
      const a = project3D(-halfX, 0.002, gz, W, H);
      const b = project3D(halfX, 0.002, gz, W, H);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    function drawCaustic(cx, cz, st) {
      const center = project3D(cx, 0.01, cz, W, H);
      const rx = 1.48 * center.scale;
      const ry = rx * (0.24 + Math.sin(camera.pitch) * 0.56);
      const pal = getThermalLiquidColors(st.T);
      const glowRgb = st.iceFraction > 0.55 ? [210, 244, 255] : pal.glow;
      const alpha = st.phase === "boiling" ? 0.38 : st.iceFraction > 0.5 ? 0.30 : 0.26;

      ctx.save();
      ctx.translate(center.sx, center.sy);
      ctx.scale(1, ry / Math.max(1, rx));
      const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      g.addColorStop(0, rgbStr(glowRgb, alpha));
      g.addColorStop(0.6, rgbStr(glowRgb, alpha * 0.4));
      g.addColorStop(1, rgbStr(glowRgb, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCaustic(-2.15, 0.0, stateA);
    drawCaustic(1.25, 0.0, stateB);
    ctx.restore();

    // Draw the 2 nearer visible side bevels cleanly in front
    drawSideFace(sides[2]);
    drawSideFace(sides[3]);

    // Crisp illuminated tabletop rim outline
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pBL.sx, pBL.sy);
    ctx.lineTo(pBR.sx, pBR.sy);
    ctx.lineTo(pFR.sx, pFR.sy);
    ctx.lineTo(pFL.sx, pFL.sy);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws a glossy 3D shaded sphere (used for H2O molecules, bubbles, thermometer bulb).
   */
  function draw3DSphere(ctx, sx, sy, r, baseRgb, hiRgb, alpha = 1) {
    if (r < 0.7) return;
    const grad = ctx.createRadialGradient(sx - r * 0.34, sy - r * 0.34, r * 0.08, sx, sy, r);
    grad.addColorStop(0, rgbStr(hiRgb, alpha));
    grad.addColorStop(0.42, rgbStr(baseRgb, alpha));
    grad.addColorStop(1, rgbStr([Math.round(baseRgb[0] * 0.45), Math.round(baseRgb[1] * 0.45), Math.round(baseRgb[2] * 0.48)], alpha));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Draws a realistic 3D H2O molecule (Oxygen sphere + 2 angled Hydrogen spheres + optional kinetic trail)
   * styled differently for SOLID (icy white-blue lattice), LIQUID (thermal orange↔blue), and GAS (glowing orange-gold).
   */
  function draw3DMolecule(ctx, sx, sy, scale, rot, mode, tempT, vel2d = null) {
    const oRadius = clamp(0.068 * scale, 2.4, 8.2);
    const hRadius = oRadius * 0.56;
    const bondLen = oRadius * 1.18;

    let oBase, oHi, hBase, hHi;
    if (mode === "solid") {
      oBase = [168, 224, 252];
      oHi = [255, 255, 255];
      hBase = [235, 249, 255];
      hHi = [255, 255, 255];
    } else if (mode === "gas") {
      oBase = [255, 118, 28];
      oHi = [255, 238, 165];
      hBase = [255, 206, 128];
      hHi = [255, 255, 230];
    } else {
      const pal = getThermalLiquidColors(tempT);
      oBase = pal.hi;
      oHi = [255, 250, 240];
      hBase = tempT >= 55 ? [255, 218, 172] : [206, 238, 255];
      hHi = [255, 255, 255];
    }

    // Kinetic speed trail for energized escaping GAS molecules!
    if (mode === "gas" && vel2d) {
      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy, sx - vel2d.x, sy - vel2d.y);
      grad.addColorStop(0, "rgba(255, 185, 92, 0.72)");
      grad.addColorStop(1, "rgba(255, 115, 28, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.4, oRadius * 0.55);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - vel2d.x, sy - vel2d.y);
      ctx.stroke();
      ctx.restore();
    }

    // Back-to-front tiny bond + Hydrogen atoms (104.5° water molecule geometry)
    for (const delta of [-0.91, 0.91]) {
      const hx = sx + Math.cos(rot + delta) * bondLen;
      const hy = sy + Math.sin(rot + delta) * bondLen * 0.85;
      ctx.strokeStyle = mode === "solid" ? "rgba(225, 246, 255, 0.8)" : "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = Math.max(1.0, oRadius * 0.28);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      draw3DSphere(ctx, hx, hy, hRadius, hBase, hHi, 0.95);
    }

    // Central Oxygen sphere
    draw3DSphere(ctx, sx, sy, oRadius, oBase, oHi, 0.96);
  }

  /**
   * Draws the realistic 3D Centerpiece Glass Mercury Thermometer standing between
   * Cup A and Cup B (inspired directly by the user's thermal artwork!).
   */
  function draw3DThermometer(ctx, tx, tz, envT, W, H) {
    const baseY = 0.04;
    const bulbY = 0.34;
    const topY = 2.48;
    const tubeR = 0.115;

    const pBulb = project3D(tx, bulbY, tz, W, H);
    const pTop = project3D(tx, topY, tz, W, H);
    const pBase = project3D(tx, baseY, tz, W, H);

    const bulbPx = 0.24 * pBulb.scale;
    const tubeW = tubeR * pBulb.scale * 2;
    const isHot = envT >= 45;
    const liquidRgb = isHot ? [242, 82, 18] : [64, 184, 244];
    const liquidHi = isHot ? [255, 214, 132] : [225, 250, 255];

    ctx.save();

    // Tabletop contact shadow + thermal bulb glow
    ctx.fillStyle = "rgba(4, 9, 14, 0.45)";
    ctx.beginPath();
    ctx.ellipse(pBase.sx, pBase.sy, bulbPx * 1.1, bulbPx * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    const aura = ctx.createRadialGradient(pBulb.sx, pBulb.sy, bulbPx * 0.2, pBulb.sx, pBulb.sy, bulbPx * 2.4);
    aura.addColorStop(0, rgbStr(liquidRgb, 0.45));
    aura.addColorStop(1, rgbStr(liquidRgb, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(pBulb.sx, pBulb.sy, bulbPx * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Outer glass stem body
    const glassGrad = ctx.createLinearGradient(pBulb.sx - tubeW * 0.5, 0, pBulb.sx + tubeW * 0.5, 0);
    glassGrad.addColorStop(0, "rgba(210, 232, 245, 0.36)");
    glassGrad.addColorStop(0.28, "rgba(255, 255, 255, 0.55)");
    glassGrad.addColorStop(0.72, "rgba(180, 206, 224, 0.18)");
    glassGrad.addColorStop(1, "rgba(220, 238, 250, 0.42)");

    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = "rgba(235, 246, 255, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(pTop.sx - tubeW * 0.5, pTop.sy, tubeW, pBulb.sy - pTop.sy, tubeW * 0.5);
    ctx.fill();
    ctx.stroke();

    // Live mercury/alcohol thermal column height (maps -40 °C -> 180 °C)
    const frac = clamp((envT - -40) / 220, 0.08, 0.95);
    const colTopY = lerp(bulbY + 0.18, topY - 0.16, frac);
    const pColTop = project3D(tx, colTopY, tz, W, H);
    const colW = tubeW * 0.42;

    const colGrad = ctx.createLinearGradient(pBulb.sx - colW * 0.5, 0, pBulb.sx + colW * 0.5, 0);
    colGrad.addColorStop(0, rgbStr(liquidRgb, 0.95));
    colGrad.addColorStop(0.35, rgbStr(liquidHi, 0.98));
    colGrad.addColorStop(1, rgbStr(liquidRgb, 0.95));
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.roundRect(pColTop.sx - colW * 0.5, pColTop.sy, colW, pBulb.sy - pColTop.sy, colW * 0.5);
    ctx.fill();

    // Graduated thermometer tick lines along glass
    ctx.strokeStyle = "rgba(240, 248, 255, 0.52)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const ty = lerp(bulbY + 0.3, topY - 0.18, i / 8);
      const pt = project3D(tx, ty, tz, W, H);
      const tw = i % 2 === 0 ? tubeW * 0.34 : tubeW * 0.2;
      ctx.beginPath();
      ctx.moveTo(pt.sx + tubeW * 0.18, pt.sy);
      ctx.lineTo(pt.sx + tubeW * 0.18 + tw, pt.sy);
      ctx.stroke();
    }

    // Glossy 3D spherical bulb at bottom
    draw3DSphere(ctx, pBulb.sx, pBulb.sy, bulbPx, liquidRgb, liquidHi, 0.98);
    ctx.strokeStyle = "rgba(240, 250, 255, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pBulb.sx, pBulb.sy, bulbPx, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp specular glass highlight line along tube
    ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pTop.sx - tubeW * 0.22, pTop.sy + 8);
    ctx.lineTo(pBulb.sx - tubeW * 0.22, pBulb.sy - bulbPx * 0.75);
    ctx.stroke();

    // Floating crisp ambient temperature badge above thermometer
    const label = `${Math.round(envT)} °C`;
    ctx.font = "700 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const lw = ctx.measureText(label).width + 12;
    const lx = pTop.sx - lw * 0.5;
    const ly = pTop.sy - 22;
    ctx.fillStyle = isHot ? "rgba(186, 66, 16, 0.88)" : "rgba(24, 96, 148, 0.88)";
    ctx.strokeStyle = isHot ? "rgba(255, 195, 120, 0.65)" : "rgba(160, 226, 255, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, 17, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pTop.sx, ly + 8.8);

    ctx.restore();
  }

  /**
   * Draws a 3D faceted hexagonal ice crystal growing radially from the EXACT 3D CENTER
   * of the blue liquid outward toward the outer cylindrical beaker walls!
   */
  function draw3DCenterOutwardIce(ctx, cx, cz, fillH, rBot, rTop, iceFraction, T, W, H, visualTime) {
    if (iceFraction <= 0.004) return;
    const f = clamp(iceFraction, 0, 1);

    const centerY = fillH * 0.51;
    const avgCylR = (rBot + rTop) * 0.46;
    const halfH = fillH * 0.47;

    // Area-accurate radial growth: visibly centered crystal at 15-55%, full solid block at 100%
    const s = Math.sqrt(f) * 0.88 + Math.pow(f, 3.0) * 0.26;
    const rx = Math.min(avgCylR * 0.99, avgCylR * s);
    const ry = Math.min(halfH * 0.99, halfH * s);
    const subzero = clamp(-T / 25, 0, 1);

    // 1. Soft 3D frosted aura right around the crystal core
    const pCenter = project3D(cx, centerY, cz, W, H);
    const haloPx = Math.max(rx, ry) * pCenter.scale * 1.32;
    ctx.save();
    const haloGrad = ctx.createRadialGradient(pCenter.sx, pCenter.sy, haloPx * 0.12, pCenter.sx, pCenter.sy, haloPx);
    haloGrad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
    haloGrad.addColorStop(0.55, "rgba(218, 245, 255, 0.68)");
    haloGrad.addColorStop(0.85, "rgba(148, 218, 250, 0.22)");
    haloGrad.addColorStop(1, "rgba(120, 200, 245, 0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(pCenter.sx, pCenter.sy, haloPx, 0, Math.PI * 2);
    ctx.fill();

    // 2. True 3D Faceted Hexagonal Star Bipyramid Crystal (12 equatorial star tips + top/bottom apexes)
    //    As f approaches 1.0, star indentation smooths out into a full solid 3D ice cylinder!
    const indent = lerp(0.68, 0.99, Math.pow(f, 2.2));
    const spin = 0.25 + visualTime * 0.06 * (1 - f); // subtly shimmers while growing, stops rigid when solid
    const ringCount = 12;
    const eqPts = [];
    for (let i = 0; i < ringCount; i++) {
      const ang = spin + (i / ringCount) * Math.PI * 2;
      const rad = i % 2 === 0 ? rx : rx * indent;
      eqPts.push({
        x: cx + Math.cos(ang) * rad,
        y: centerY,
        z: cz + Math.sin(ang) * rad
      });
    }

    const topApex = { x: cx, y: centerY + ry, z: cz };
    const botApex = { x: cx, y: centerY - ry, z: cz };

    // Build 3D triangular crystal facets & sort back-to-front by camera depth
    const lightDir = { x: -0.45, y: 0.72, z: 0.52 };
    const faces = [];

    function pushTri(a, b, c) {
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
      const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      const midX = (a.x + b.x + c.x) / 3;
      const midY = (a.y + b.y + c.y) / 3;
      const midZ = (a.z + b.z + c.z) / 3;
      const pa = project3D(a.x, a.y, a.z, W, H);
      const pb = project3D(b.x, b.y, b.z, W, H);
      const pc = project3D(c.x, c.y, c.z, W, H);
      const pm = project3D(midX, midY, midZ, W, H);

      const ndl = clamp(Math.abs(nx * lightDir.x + ny * lightDir.y + nz * lightDir.z), 0.15, 1.0);
      faces.push({ pa, pb, pc, depth: pm.depth, ndl });
    }

    for (let i = 0; i < ringCount; i++) {
      const p1 = eqPts[i];
      const p2 = eqPts[(i + 1) % ringCount];
      pushTri(topApex, p1, p2);
      pushTri(botApex, p2, p1);
    }

    faces.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < faces.length; i++) {
      const fc = faces[i];
      const bright = lerp(0.76, 1.0, fc.ndl);
      const rCol = Math.round(lerp(182 + subzero * 30, 255, bright));
      const gCol = Math.round(lerp(226 + subzero * 16, 255, bright));
      const bCol = 255;
      const alpha = lerp(0.78, 0.94, f);

      ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(2)})`;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.45 + 0.35 * fc.ndl).toFixed(2)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(fc.pa.sx, fc.pa.sy);
      ctx.lineTo(fc.pb.sx, fc.pb.sy);
      ctx.lineTo(fc.pc.sx, fc.pc.sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3. Radiating 3D dendritic snowflake/crystal axes from center outward
    ctx.strokeStyle = `rgba(175, 224, 248, ${(0.45 + 0.25 * f).toFixed(2)})`;
    ctx.lineWidth = 1.25;
    for (let k = 0; k < 6; k++) {
      const tip = project3D(eqPts[k * 2].x, eqPts[k * 2].y, eqPts[k * 2].z, W, H);
      ctx.beginPath();
      ctx.moveTo(pCenter.sx, pCenter.sy);
      ctx.lineTo(tip.sx, tip.sy);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Renders a full 3D Glass Beaker with volumetric hot-orange / cold-blue liquid,
   * center-outward 3D ice crystal, 3D bubbles, 3D Solid/Liquid/Gas H2O molecules,
   * curling 3D steam, heat-transfer arrows, and specular glass reflections.
   */
  function draw3DBeaker(ctx, cx, cz, state, particles, activity, labelChar, badgeHex, W, H, visualTime) {
    const rBot = 0.78;
    const rTop = 0.90;
    const beakerH = 2.15;
    const remainingMass = clamp(state.liquidMass + state.iceMass, 0, 1);
    const iceExpansion = 1 + 0.07 * state.iceFraction;
    const fillRatio = clamp(0.76 * remainingMass * iceExpansion, 0.04, 0.88);
    const fillH = beakerH * fillRatio;
    const isSolid = state.iceFraction >= 0.995;

    const rSurf = lerp(rBot, rTop, fillRatio) - 0.03;
    const rLiqBot = rBot - 0.03;
    const segs = 36;

    // Helper: wave height on the 3D liquid surface (fierce churning at 100 °C, rigid flat when frozen!)
    const waveAmp = isSolid ? 0 : 0.008 + state.agitation * 0.078;
    const waveSpeed = 2.2 + state.agitation * 10.5;
    const waveFn = (ang) =>
      (Math.sin(ang * 3 + visualTime * waveSpeed) * 0.6 +
        Math.cos(ang * 5 - visualTime * waveSpeed * 1.35) * 0.4) *
      waveAmp;

    // 1. Contact Shadow on Lab Bench
    const shadowRing = projectRing(cx, 0.015, cz, rBot * 1.08, 28, W, H);
    ctx.save();
    ctx.fillStyle = "rgba(4, 9, 15, 0.52)";
    ctx.beginPath();
    shadowRing.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Heat Transfer Arrows beside Beaker
    draw3DHeatArrows(ctx, cx - rTop - 0.52, beakerH * 0.5, cz, state.powerW, W, H, visualTime);

    // 3. Project glass outer rings & silhouette edge points
    const botGlass = projectRing(cx, 0.03, cz, rBot, segs, W, H);
    const topGlass = projectRing(cx, beakerH, cz, rTop, segs, W, H);

    // Find leftmost and rightmost projected silhouette indices of the 3D glass cylinder
    let leftTop = topGlass[0], rightTop = topGlass[0];
    let leftBot = botGlass[0], rightBot = botGlass[0];
    for (let i = 1; i < segs; i++) {
      if (topGlass[i].sx < leftTop.sx) leftTop = topGlass[i];
      if (topGlass[i].sx > rightTop.sx) rightTop = topGlass[i];
      if (botGlass[i].sx < leftBot.sx) leftBot = botGlass[i];
      if (botGlass[i].sx > rightBot.sx) rightBot = botGlass[i];
    }

    // 4. Back Glass Interior Tint
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftTop.sx, leftTop.sy);
    ctx.lineTo(leftBot.sx, leftBot.sy);
    ctx.quadraticCurveTo((leftBot.sx + rightBot.sx) * 0.5, Math.max(leftBot.sy, rightBot.sy) + 12, rightBot.sx, rightBot.sy);
    ctx.lineTo(rightTop.sx, rightTop.sy);
    ctx.closePath();
    ctx.fillStyle = "rgba(215, 236, 250, 0.07)";
    ctx.fill();
    ctx.restore();

    // 5. 3D Volumetric Liquid / Ice Body
    if (remainingMass > 0.01) {
      const liqBot = projectRing(cx, 0.06, cz, rLiqBot, segs, W, H);
      const liqTop = projectRing(cx, fillH, cz, rSurf, segs, W, H, waveFn);

      let lTop = liqTop[0], rTopPt = liqTop[0];
      let lBot = liqBot[0], rBotPt = liqBot[0];
      let maxBotY = -Infinity;
      for (let i = 0; i < segs; i++) {
        if (liqTop[i].sx < lTop.sx) lTop = liqTop[i];
        if (liqTop[i].sx > rTopPt.sx) rTopPt = liqTop[i];
        if (liqBot[i].sx < lBot.sx) lBot = liqBot[i];
        if (liqBot[i].sx > rBotPt.sx) rBotPt = liqBot[i];
        if (liqBot[i].sy > maxBotY) maxBotY = liqBot[i].sy;
      }

      // Compute Thermal Palette (Hot Orange <-> Warm Amber <-> Cold Blue)
      const pal = getThermalLiquidColors(state.T);
      // When molecules are shown, keep liquid gently semi-transparent so the 3D molecules glow vividly inside!
      const liqAlpha = appState.molecularView ? (isSolid ? 0.84 : 0.72) : isSolid ? 0.94 : 0.86;
      const whiteBlend = Math.pow(clamp(state.iceFraction, 0, 1), 2.4);

      const cHi = lerpRgb(pal.hi, [255, 255, 255], whiteBlend);
      const cMid = lerpRgb(pal.mid, [238, 249, 255], whiteBlend);
      const cDeep = lerpRgb(pal.deep, [196, 232, 250], whiteBlend);

      // Build clipped 3D liquid cylinder polygon (side wall + bottom ellipse curve + wavy top)
      ctx.save();
      ctx.beginPath();
      // Left wall down -> front bottom arc -> right wall up -> back top arc
      ctx.moveTo(lTop.sx, lTop.sy);
      ctx.lineTo(lBot.sx, lBot.sy);
      // Bottom front arc (points with larger sy = closer to viewer at positive pitch)
      const botFront = liqBot.slice(0, segs).filter((p) => p.sy >= (lBot.sy + rBotPt.sy) * 0.5 - 2).sort((a, b) => a.sx - b.sx);
      for (const p of botFront) ctx.lineTo(p.sx, p.sy);
      ctx.lineTo(rBotPt.sx, rBotPt.sy);
      ctx.lineTo(rTopPt.sx, rTopPt.sy);
      const topBack = liqTop.slice(0, segs).filter((p) => p.sy <= (lTop.sy + rTopPt.sy) * 0.5 + 2).sort((a, b) => b.sx - a.sx);
      for (const p of topBack) ctx.lineTo(p.sx, p.sy);
      ctx.closePath();

      // 3D Cylindrical Phong Shading Gradient (horizontal wrap from lit left-front to shaded right edge)
      const cylGrad = ctx.createLinearGradient(lTop.sx, 0, rTopPt.sx, 0);
      cylGrad.addColorStop(0.0, rgbStr(cDeep, liqAlpha));
      cylGrad.addColorStop(0.24, rgbStr(cHi, liqAlpha));
      cylGrad.addColorStop(0.55, rgbStr(cMid, liqAlpha));
      cylGrad.addColorStop(0.86, rgbStr(cDeep, liqAlpha));
      cylGrad.addColorStop(1.0, rgbStr(cMid, liqAlpha * 0.92));
      ctx.fillStyle = cylGrad;
      ctx.fill();

      // Clip interior effects cleanly inside the 3D fluid cylinder
      ctx.clip();

      // Incandescent warm bottom convection glow when hot/boiling!
      if (state.T > 62 && state.powerW > 0) {
        const pFloor = project3D(cx, 0.14, cz, W, H);
        const rad = rSurf * pFloor.scale * 1.35;
        const pulse = 0.25 + 0.1 * Math.sin(visualTime * 6.5);
        const boilGlow = ctx.createRadialGradient(pFloor.sx, pFloor.sy, 4, pFloor.sx, pFloor.sy, rad);
        boilGlow.addColorStop(0, `rgba(255, 224, 128, ${pulse.toFixed(3)})`);
        boilGlow.addColorStop(0.55, `rgba(255, 118, 22, ${(pulse * 0.6).toFixed(3)})`);
        boilGlow.addColorStop(1, "rgba(255, 80, 10, 0)");
        ctx.fillStyle = boilGlow;
        ctx.fillRect(lTop.sx - 10, lTop.sy - 30, rTopPt.sx - lTop.sx + 20, maxBotY - lTop.sy + 50);
      }

      // ---- 3D CENTER-OUTWARD CRYSTALLINE ICE EXPANSION ----
      if (state.iceFraction > 0.004) {
        draw3DCenterOutwardIce(ctx, cx, cz, fillH, rLiqBot, rSurf, state.iceFraction, state.T, W, H, visualTime);
      }

      // ---- DEPTH-SORTED 3D BUBBLES + 3D SOLID/LIQUID MOLECULES INSIDE BEAKER ----
      const drawables = [];

      // Queue 3D rising bubbles
      if (activity.bubbleActivity > 0.02 && !isSolid) {
        const isBoil = state.phase === "boiling";
        for (let i = 0; i < particles.bubbles.length; i++) {
          const b = particles.bubbles[i];
          if (activity.bubbleActivity <= b.threshold) continue;
          const wy = 0.10 + b.yNorm * (fillH - 0.18);
          const maxR = lerp(rLiqBot, rSurf, b.yNorm) * 0.85;
          const rCur = b.rNorm * maxR;
          const wx = cx + Math.cos(b.angle) * rCur;
          const wz = cz + Math.sin(b.angle) * rCur;
          const proj = project3D(wx, wy, wz, W, H);
          drawables.push({
            kind: "bubble",
            depth: proj.depth,
            sx: proj.sx,
            sy: proj.sy,
            r: b.radius * proj.scale * (0.65 + 0.7 * b.yNorm) * (isBoil ? 1.25 : 0.9),
            strength: clamp((activity.bubbleActivity - b.threshold) / 0.35, 0.3, 1),
            warm: state.T >= 55
          });
        }
      }

      // Queue 3D Solid & Liquid H2O molecules + Lattice / Transient Hydrogen Bonds
      const projectedMols = [];
      if (appState.molecularView) {
        const subzeroDamp = clamp(1 - Math.max(0, -state.T) / 35, 0.25, 1);
        for (let i = 0; i < particles.molecules.length; i++) {
          const m = particles.molecules[i];
          const maxR = lerp(rLiqBot, rSurf, m.y) * 0.88;
          // Tiny high-frequency crystal lattice vibration for frozen SOLID molecules
          const vib = m.isFrozen ? 0.014 * subzeroDamp : 0;
          const vxOff = vib ? Math.sin(visualTime * 16 + m.vibePhase) * vib : 0;
          const vyOff = vib ? Math.cos(visualTime * 19 + m.vibePhase) * vib : 0;
          const wx = cx + m.x * maxR + vxOff;
          const wy = 0.10 + m.y * (fillH - 0.18) + vyOff;
          const wz = cz + m.z * maxR;
          const proj = project3D(wx, wy, wz, W, H);
          const entry = {
            kind: "molecule",
            depth: proj.depth,
            sx: proj.sx,
            sy: proj.sy,
            scale: proj.scale,
            wx,
            wy,
            wz,
            rot: m.rot,
            isFrozen: m.isFrozen
          };
          projectedMols.push(entry);
          drawables.push(entry);
        }

        // Draw crystalline SOLID lattice bonds & transient LIQUID neighbor links first
        ctx.save();
        for (let i = 0; i < projectedMols.length; i++) {
          for (let j = i + 1; j < projectedMols.length; j++) {
            const a = projectedMols[i];
            const b = projectedMols[j];
            const d3 = Math.hypot(a.wx - b.wx, a.wy - b.wy, a.wz - b.wz);
            if (a.isFrozen && b.isFrozen && d3 < 0.72) {
              // Crisp crystalline SOLID hexagonal lattice bonds (high contrast over white ice!)
              ctx.strokeStyle = state.iceFraction > 0.65 ? "rgba(66, 152, 208, 0.72)" : "rgba(225, 248, 255, 0.78)";
              ctx.lineWidth = 1.5;
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.stroke();
            } else if (!a.isFrozen && !b.isFrozen && d3 < 0.56 && state.T < 92) {
              // Soft flickering dotted LIQUID intermolecular attraction
              ctx.strokeStyle = state.T >= 55 ? "rgba(255, 210, 145, 0.22)" : "rgba(165, 224, 255, 0.26)";
              ctx.lineWidth = 1.0;
              ctx.setLineDash([2.5, 3]);
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.stroke();
            }
          }
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Painter's depth sort (farthest -> nearest)
      drawables.sort((a, b) => b.depth - a.depth);
      for (let i = 0; i < drawables.length; i++) {
        const d = drawables[i];
        if (d.kind === "bubble") {
          const bBase = d.warm ? [255, 216, 155] : [188, 238, 255];
          const bHi = [255, 255, 255];
          ctx.fillStyle = rgbStr(bBase, 0.28 * d.strength);
          ctx.strokeStyle = rgbStr(bHi, 0.65 * d.strength);
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(d.sx, d.sy, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (d.r > 2.2) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(0.82 * d.strength).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(d.sx - d.r * 0.3, d.sy - d.r * 0.3, d.r * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          draw3DMolecule(ctx, d.sx, d.sy, d.scale, d.rot, d.isFrozen ? "solid" : "liquid", state.T);
        }
      }

      ctx.restore(); // end liquid interior clip

      // ---- 3D WAVY TOP LIQUID / FROZEN ICE SURFACE DISK ----
      ctx.save();
      ctx.beginPath();
      liqTop.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();

      const surfCenter = project3D(cx, fillH, cz, W, H);
      const surfRad = Math.max(12, (rTopPt.sx - lTop.sx) * 0.56);
      const surfGrad = ctx.createRadialGradient(
        surfCenter.sx - surfRad * 0.2,
        surfCenter.sy - surfRad * 0.12,
        surfRad * 0.08,
        surfCenter.sx,
        surfCenter.sy,
        surfRad
      );

      if (state.iceFraction > 0.02) {
        // Show white crystal expanding across the 3D top meniscus too!
        const whiteStop = clamp(Math.sqrt(state.iceFraction) * 0.96, 0.05, 1);
        surfGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
        surfGrad.addColorStop(Math.min(0.99, whiteStop * 0.85), "rgba(226, 246, 255, 0.88)");
        surfGrad.addColorStop(1, rgbStr(cHi, 0.82));
      } else {
        surfGrad.addColorStop(0, rgbStr(lerpRgb(cHi, [255, 255, 255], 0.35), 0.9));
        surfGrad.addColorStop(0.65, rgbStr(cHi, 0.82));
        surfGrad.addColorStop(1, rgbStr(cMid, 0.88));
      }
      ctx.fillStyle = surfGrad;
      ctx.fill();

      ctx.strokeStyle = isSolid
        ? "rgba(255, 255, 255, 0.92)"
        : state.T >= 60
          ? "rgba(255, 224, 165, 0.82)"
          : "rgba(205, 242, 255, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 6. Front 3D Glass Beaker Walls, View-Aware Specular Highlights, Volume Rings & Rim (360° accurate!)
    ctx.save();
    // View-dependent cylindrical specular reflection ribbon stays cleanly on the lit front-left arc across all 360°
    const hlAng = Math.PI * 0.72 + camera.yaw;
    const hlTop = project3D(cx + Math.cos(hlAng) * rTop * 0.95, beakerH - 0.12, cz + Math.sin(hlAng) * rTop * 0.95, W, H);
    const hlBot = project3D(cx + Math.cos(hlAng) * rBot * 0.95, 0.18, cz + Math.sin(hlAng) * rBot * 0.95, W, H);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hlTop.sx, hlTop.sy);
    ctx.lineTo(hlBot.sx, hlBot.sy);
    ctx.stroke();

    // Crisp outer glass silhouette walls & bottom curve
    ctx.strokeStyle = "rgba(232, 244, 252, 0.78)";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(leftTop.sx, leftTop.sy);
    ctx.lineTo(leftBot.sx, leftBot.sy);
    const botFrontGlass = botGlass.slice(0, segs).filter((p) => p.sy >= (leftBot.sy + rightBot.sy) * 0.5 - 2).sort((a, b) => a.sx - b.sx);
    for (const p of botFrontGlass) ctx.lineTo(p.sx, p.sy);
    ctx.lineTo(rightBot.sx, rightBot.sy);
    ctx.lineTo(rightTop.sx, rightTop.sy);
    ctx.stroke();

    // 3D curved top glass rim ellipse
    ctx.beginPath();
    topGlass.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.strokeStyle = "rgba(240, 248, 255, 0.85)";
    ctx.lineWidth = 1.85;
    ctx.stroke();

    // 3D curved front volume graduation ticks facing the orbiting camera
    ctx.strokeStyle = "rgba(235, 246, 252, 0.5)";
    ctx.lineWidth = 1.15;
    for (let g = 1; g <= 4; g++) {
      const gy = beakerH * 0.17 * g;
      const gr = lerp(rBot, rTop, gy / beakerH) + 0.005;
      const aStart = (g % 2 === 0 ? 0.24 : 0.34) + camera.yaw;
      const aEnd = 0.58 + camera.yaw;
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const ang = lerp(aStart, aEnd, s / 6);
        const pt = project3D(cx + Math.cos(ang) * gr, gy, cz + Math.sin(ang) * gr, W, H);
        if (s === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.stroke();
    }

    // Outer frost crystals sparkling on glass when solid ice chills below 0 °C
    if (state.iceFraction > 0.85 && state.T <= 0) {
      const frostAlpha = clamp(0.38 + (-state.T / 25) * 0.6, 0, 0.95);
      ctx.strokeStyle = `rgba(225, 248, 255, ${frostAlpha.toFixed(2)})`;
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.4;
        const fy = lerp(0.35, fillH - 0.2, i / 5);
        const fr = lerp(rBot, rTop, fy / beakerH) + 0.06;
        const pt = project3D(cx + Math.cos(ang) * fr, fy, cz + Math.sin(ang) * fr, W, H);
        const sz = 4.0;
        ctx.beginPath();
        ctx.moveTo(pt.sx - sz, pt.sy);
        ctx.lineTo(pt.sx + sz, pt.sy);
        ctx.moveTo(pt.sx, pt.sy - sz);
        ctx.lineTo(pt.sx, pt.sy + sz);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 7. 3D Curling Steam Plumes & Escaping 3D GAS Molecules Above the Liquid Surface!
    if (activity.steamActivity > 0.03 && remainingMass > 0.02) {
      draw3DSteam(ctx, cx, cz, fillH, rSurf, particles.steam, activity.steamActivity, state.T >= 60, W, H, visualTime);
    }

    if (appState.molecularView && activity.gasActivity > 0.03 && remainingMass > 0.02) {
      const gasDraw = [];
      for (let i = 0; i < particles.gasMolecules.length; i++) {
        const g = particles.gasMolecules[i];
        if (activity.gasActivity <= g.threshold) continue;
        const wx = cx + g.x * rSurf;
        const wy = fillH + 0.14 + g.y;
        const wz = cz + g.z * rSurf;
        const pNow = project3D(wx, wy, wz, W, H);
        const pPrev = project3D(wx - g.vx * 0.14, wy - g.vy * 0.14, wz - g.vz * 0.14, W, H);
        gasDraw.push({
          depth: pNow.depth,
          sx: pNow.sx,
          sy: pNow.sy,
          scale: pNow.scale,
          rot: g.rot,
          vel2d: { x: pNow.sx - pPrev.sx, y: pNow.sy - pPrev.sy }
        });
      }
      gasDraw.sort((a, b) => b.depth - a.depth);
      for (const gm of gasDraw) {
        draw3DMolecule(ctx, gm.sx, gm.sy, gm.scale, gm.rot, "gas", 100, gm.vel2d);
      }
    }

    // 8. Boiling Surface Micro-Splashes above churning orange 100 °C water
    if (state.phase === "boiling" && state.agitation > 0.65 && remainingMass > 0.05) {
      ctx.save();
      const count = Math.round(5 + state.agitation * 7);
      for (let i = 0; i < count; i++) {
        const cyc = (visualTime * (2.8 + (i % 3) * 0.7) + i * 0.57) % 1;
        const arch = Math.sin(cyc * Math.PI);
        const ang = i * 1.9 + Math.floor(visualTime * 2);
        const rad = rSurf * 0.65 * ((i % 4) / 4 + 0.15);
        const pt = project3D(cx + Math.cos(ang) * rad, fillH + arch * 0.34, cz + Math.sin(ang) * rad, W, H);
        ctx.fillStyle = `rgba(255, 212, 130, ${(arch * 0.9).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, 1.5 + (i % 2) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Floating 3D Cup Badge ('A' or 'B') kept cleanly on camera-front-left across full 360° orbit
    const badgeAng = Math.PI * 0.78 + camera.yaw;
    const pBadge = project3D(cx + Math.cos(badgeAng) * (rBot + 0.24), 0.26, cz + Math.sin(badgeAng) * (rBot + 0.24), W, H);
    ctx.save();
    ctx.fillStyle = badgeHex;
    ctx.beginPath();
    ctx.arc(pBadge.sx, pBadge.sy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelChar, pBadge.sx, pBadge.sy + 0.5);
    ctx.restore();
  }

  function draw3DSteam(ctx, cx, cz, surfaceY, spreadR, steamPool, steamActivity, isWarm, W, H, visualTime) {
    ctx.save();
    for (let i = 0; i < steamPool.length; i++) {
      const s = steamPool[i];
      if (steamActivity <= s.threshold) continue;
      const p = s.progress;
      const alpha = Math.sin(p * Math.PI) * steamActivity * 0.45;
      const r0 = s.rNorm * spreadR * 0.75;
      const wx0 = cx + Math.cos(s.angle) * r0;
      const wz0 = cz + Math.sin(s.angle) * r0;
      const wy0 = surfaceY + 0.1 + p * 1.15;
      const sway = Math.sin(visualTime * 2.6 + s.swayPhase + p * 4.0) * 0.16 * (0.4 + p);

      const p1 = project3D(wx0 + sway * 0.4, wy0 - 0.15, wz0, W, H);
      const p2 = project3D(wx0 - sway * 0.6, wy0 + 0.08, wz0, W, H);
      const p3 = project3D(wx0 + sway, wy0 + 0.34, wz0, W, H);

      ctx.strokeStyle = isWarm
        ? `rgba(255, 224, 185, ${alpha.toFixed(3)})`
        : `rgba(216, 240, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.8 + p * 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.quadraticCurveTo(p2.sx, p2.sy, p3.sx, p3.sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw3DHeatArrows(ctx, wx, wy, wz, powerW, W, H, visualTime) {
    if (Math.abs(powerW) < 4) return;
    const heating = powerW > 0;
    const intensity = clamp(Math.abs(powerW) / 140, 0.3, 1);
    const shift = Math.sin(visualTime * (2.6 + intensity * 3.5)) * 0.07;
    const color = heating
      ? `rgba(255, 148, 56, ${(0.52 + 0.42 * intensity).toFixed(2)})`
      : `rgba(112, 208, 252, ${(0.52 + 0.42 * intensity).toFixed(2)})`;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.0;
    ctx.lineCap = "round";

    for (const dy of [-0.22, 0.12]) {
      const x1 = wx + (heating ? shift : -shift);
      const x2 = x1 + 0.36;
      const p1 = project3D(x1, wy + dy, wz, W, H);
      const p2 = project3D(x2, wy + dy, wz, W, H);

      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();

      const dx = p2.sx - p1.sx;
      const dy2 = p2.sy - p1.sy;
      const len = Math.hypot(dx, dy2) || 1;
      const ux = dx / len, uy = dy2 / len;
      const px = -uy, py = ux;

      ctx.beginPath();
      if (heating) {
        ctx.moveTo(p2.sx + ux * 2, p2.sy + uy * 2);
        ctx.lineTo(p2.sx - ux * 5 + px * 4, p2.sy - uy * 5 + py * 4);
        ctx.lineTo(p2.sx - ux * 5 - px * 4, p2.sy - uy * 5 - py * 4);
      } else {
        ctx.moveTo(p1.sx - ux * 2, p1.sy - uy * 2);
        ctx.lineTo(p1.sx + ux * 5 + px * 4, p1.sy + uy * 5 + py * 4);
        ctx.lineTo(p1.sx + ux * 5 - px * 4, p1.sy + uy * 5 - py * 4);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws the 3D Metallic Spinning Laboratory Fan beside Cup B (facing -X toward Cup B)
   * with 3D pedestal base, cage rings, spinning contoured blades, and 3D airflow streamlines!
   */
  function draw3DFan(ctx, fx, fz, fanAngle, kB, W, H, visualTime) {
    const hubY = 1.12;
    const cageR = 0.62;
    const pBase = project3D(fx, 0.03, fz, W, H);
    const pHub = project3D(fx, hubY, fz, W, H);

    ctx.save();

    // 1. Base shadow & 3D circular metallic pedestal
    const baseRing = projectRing(fx, 0.03, fz, 0.42, 24, W, H);
    ctx.fillStyle = "rgba(6, 12, 18, 0.52)";
    ctx.beginPath();
    baseRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy + 3) : ctx.lineTo(p.sx, p.sy + 3)));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(182, 206, 222, 0.42)";
    ctx.strokeStyle = "rgba(220, 238, 248, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    baseRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Chrome stand neck
    const pNeckTop = project3D(fx + 0.08, hubY - cageR * 0.85, fz, W, H);
    ctx.strokeStyle = "rgba(205, 226, 240, 0.78)";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pBase.sx, pBase.sy);
    ctx.lineTo(pNeckTop.sx, pNeckTop.sy);
    ctx.stroke();

    // Helper: projects a vertical YZ circle at x = fx + dxOffset (since fan blows along -X)
    function projectFanRing(xOff, r, segs = 32) {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(project3D(fx + xOff, hubY + Math.sin(a) * r, fz + Math.cos(a) * r, W, H));
      }
      return pts;
    }

    // 3. Depth-Sorted 3D Fan Sub-Assemblies (Accurate across full 360° rotation!)
    function drawMotorAndBackCage() {
      // Back wire cage ring
      const backRing = projectFanRing(0.14, cageR * 0.96, 28);
      ctx.strokeStyle = "rgba(178, 208, 224, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      backRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.stroke();

      // Rear cylindrical metallic motor barrel (visible clearly when rotating behind fan at 180°/270°!)
      const mFront = projectFanRing(0.14, 0.21, 18);
      const mBack = projectFanRing(0.36, 0.17, 18);
      ctx.fillStyle = "rgba(92, 122, 144, 0.86)";
      ctx.strokeStyle = "rgba(210, 232, 246, 0.65)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 18; i++) {
        const j = (i + 1) % 18;
        ctx.beginPath();
        ctx.moveTo(mFront[i].sx, mFront[i].sy);
        ctx.lineTo(mFront[j].sx, mFront[j].sy);
        ctx.lineTo(mBack[j].sx, mBack[j].sy);
        ctx.lineTo(mBack[i].sx, mBack[i].sy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      mBack.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fillStyle = "rgba(132, 162, 184, 0.92)";
      ctx.fill();
      ctx.stroke();
    }

    function drawSpinningBlades() {
      for (let b = 0; b < 4; b++) {
        const a0 = fanAngle + (b * Math.PI) / 2;
        const a1 = a0 + 0.48;
        const p0 = project3D(fx, hubY, fz, W, H);
        const pMid1 = project3D(fx - 0.04, hubY + Math.sin(a0) * cageR * 0.55, fz + Math.cos(a0) * cageR * 0.55, W, H);
        const pTip1 = project3D(fx - 0.06, hubY + Math.sin(a0 + 0.14) * cageR * 0.88, fz + Math.cos(a0 + 0.14) * cageR * 0.88, W, H);
        const pTip2 = project3D(fx + 0.04, hubY + Math.sin(a1) * cageR * 0.86, fz + Math.cos(a1) * cageR * 0.86, W, H);
        const pMid2 = project3D(fx + 0.04, hubY + Math.sin(a1 - 0.08) * cageR * 0.45, fz + Math.cos(a1 - 0.08) * cageR * 0.45, W, H);

        const shade = 0.55 + 0.35 * Math.sin(a0 + 0.8);
        ctx.fillStyle = `rgba(${Math.round(140 + 80 * shade)}, ${Math.round(190 + 55 * shade)}, ${Math.round(215 + 38 * shade)}, 0.78)`;
        ctx.strokeStyle = "rgba(235, 248, 255, 0.58)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.quadraticCurveTo(pMid1.sx, pMid1.sy, pTip1.sx, pTip1.sy);
        ctx.lineTo(pTip2.sx, pTip2.sy);
        ctx.quadraticCurveTo(pMid2.sx, pMid2.sy, p0.sx, p0.sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      draw3DSphere(ctx, pHub.sx, pHub.sy, 0.12 * pHub.scale, [165, 206, 228], [255, 255, 255], 0.95);
    }

    function drawFrontCage() {
      const frontRing = projectFanRing(-0.08, cageR, 32);
      ctx.strokeStyle = "rgba(218, 238, 250, 0.84)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      frontRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.stroke();

      const innerFrontRing = projectFanRing(-0.08, cageR * 0.52, 24);
      ctx.strokeStyle = "rgba(218, 238, 250, 0.38)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      innerFrontRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.stroke();
    }

    const fanLayers = [
      { depth: project3D(fx + 0.22, hubY, fz, W, H).depth, draw: drawMotorAndBackCage },
      { depth: project3D(fx, hubY, fz, W, H).depth, draw: drawSpinningBlades },
      { depth: project3D(fx - 0.10, hubY, fz, W, H).depth, draw: drawFrontCage }
    ];
    fanLayers.sort((a, b) => b.depth - a.depth);
    for (const fl of fanLayers) fl.draw();

    // 6. 3D Animated Airflow Streamlines blowing onto Cup B
    const airAlpha = clamp(0.28 + (kB / 0.22) * 0.38, 0.25, 0.72);
    ctx.strokeStyle = `rgba(148, 222, 252, ${airAlpha.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = visualTime * (42 + kB * 240);

    const streamOffsets = [
      { dy: 0.28, dz: -0.18 },
      { dy: 0.0, dz: 0.02 },
      { dy: -0.26, dz: 0.18 }
    ];
    for (const off of streamOffsets) {
      ctx.beginPath();
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const sx3 = lerp(fx - 0.16, 2.24, u);
        const sy3 = hubY + off.dy + Math.sin(u * Math.PI * 2 - visualTime * 5) * 0.035;
        const sz3 = fz + off.dz;
        const pt = project3D(sx3, sy3, sz3, W, H);
        if (s === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  /**
   * Renders the full interactive 3D Experiment Bench frame with proper back-to-front
   * depth sorting across Cup A, Cup B, Centerpiece Thermometer, and 3D Fan!
   */
  function drawBench(stateA, stateB, frameDt) {
    const W = 760;
    const H = 310;
    const ctx = prepCanvas(dom.benchCanvas, W, H);
    ctx.clearRect(0, 0, W, H);

    // Update live animation clocks & smooth 3D camera damping
    appState.visualClock += frameDt;
    const fanSpeed = 2.8 + appState.config.kB * 34;
    appState.fanAngle += fanSpeed * frameDt;

    if (camera.autoOrbit && !camera.isDragging) {
      // Smooth continuous 360-degree presentation turntable rotation!
      camera.targetYaw += frameDt * 0.52;
    }
    const damp = Math.min(1, frameDt * 9);
    camera.yaw = lerp(camera.yaw, camera.targetYaw, damp);
    camera.pitch = lerp(camera.pitch, camera.targetPitch, damp);
    camera.dist = lerp(camera.dist, camera.targetDist, damp);

    // Update live 360° orbit angle badge (normalized cleanly to 0°..359°)
    if (dom.cameraAngleReadout) {
      const rawDeg = Math.round(((camera.yaw * 180) / Math.PI) % 360);
      const normDeg = ((rawDeg % 360) + 360) % 360;
      dom.cameraAngleReadout.textContent = `360° View · ${normDeg}°`;
    }

    const actA = stepParticles3D(cupVisuals.A, stateA, frameDt);
    const actB = stepParticles3D(cupVisuals.B, stateB, frameDt);

    // 1. Reflective 3D Lab Bench Table + Thermal Caustics
    drawLabTable3D(ctx, W, H, stateA, stateB);

    // 2. Depth-sort the 4 main 3D laboratory props so rotating 360° always renders accurately!
    const props = [
      {
        depth: project3D(-0.44, 1.1, -0.52, W, H).depth,
        draw: () => draw3DThermometer(ctx, -0.44, -0.52, stateA.envT, W, H)
      },
      {
        depth: project3D(-2.15, 1.0, 0.0, W, H).depth,
        draw: () => draw3DBeaker(ctx, -2.15, 0.0, stateA, cupVisuals.A, actA, "A", "#d85818", W, H, appState.visualClock)
      },
      {
        depth: project3D(1.25, 1.0, 0.0, W, H).depth,
        draw: () => draw3DBeaker(ctx, 1.25, 0.0, stateB, cupVisuals.B, actB, "B", "#2278b4", W, H, appState.visualClock)
      },
      {
        depth: project3D(3.25, 1.1, -0.06, W, H).depth,
        draw: () => draw3DFan(ctx, 3.25, -0.06, appState.fanAngle, appState.config.kB, W, H, appState.visualClock)
      }
    ];

    props.sort((a, b) => b.depth - a.depth);
    for (const prop of props) prop.draw();
  }

  // --------------------------------------------------------------------------
  // 10. Interactive Temperature-over-Time Graph Renderer
  // --------------------------------------------------------------------------
  const CHART_LAYOUT = {
    W: 760,
    H: 265,
    padLeft: 50,
    padRight: 64,
    padTop: 22,
    padBottom: 38
  };

  function getChartYBounds() {
    const cfg = appState.config;
    const candidates = [cfg.startTemp, cfg.airTemp, cfg.targetTemp, 0, 100];
    if (cfg.hasTransfer) candidates.push(cfg.chamberTemp);
    const rawMin = Math.min(...candidates);
    const rawMax = Math.max(...candidates);
    return {
      yMin: Math.floor((rawMin - 8) / 10) * 10,
      yMax: Math.ceil((rawMax + 12) / 10) * 10
    };
  }

  function drawChart(stateA, stateB) {
    const { W, H, padLeft, padRight, padTop, padBottom } = CHART_LAYOUT;
    const ctx = prepCanvas(dom.chartCanvas, W, H);
    ctx.clearRect(0, 0, W, H);

    const plotW = W - padLeft - padRight;
    const plotH = H - padTop - padBottom;
    const cfg = appState.config;
    const duration = cfg.duration;
    const { yMin, yMax } = getChartYBounds();

    const xOf = (t) => padLeft + (t / duration) * plotW;
    const yOf = (temp) => padTop + ((yMax - temp) / (yMax - yMin)) * plotH;

    // Subtle warm-to-cold thermal background tint bands on dark chart
    const y100 = clamp(yOf(100), padTop, padTop + plotH);
    const y0 = clamp(yOf(0), padTop, padTop + plotH);
    if (y100 > padTop) {
      ctx.fillStyle = "rgba(255, 132, 42, 0.09)";
      ctx.fillRect(padLeft, padTop, plotW, y100 - padTop);
    }
    if (y0 < padTop + plotH) {
      ctx.fillStyle = "rgba(68, 174, 236, 0.10)";
      ctx.fillRect(padLeft, y0, plotW, padTop + plotH - y0);
    }

    // Horizontal gridlines & Y labels
    const yRange = yMax - yMin;
    const yStep = yRange > 140 ? 40 : yRange > 80 ? 20 : 10;
    const firstTick = Math.ceil(yMin / yStep) * yStep;

    ctx.font = "500 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let temp = firstTick; temp <= yMax; temp += yStep) {
      const y = yOf(temp);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();

      ctx.fillStyle = "#9ab0c2";
      ctx.fillText(`${temp}`, padLeft - 8, y);
    }

    ctx.fillStyle = "#c8d8e6";
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("°C", padLeft - 14, padTop - 10);

    // Vertical gridlines & X labels
    const xStep = duration <= 30 ? 5 : 10;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "500 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

    for (let t = 0; t <= duration + 1e-6; t += xStep) {
      const x = xOf(t);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();

      ctx.fillStyle = "#9ab0c2";
      ctx.fillText(`${t}`, x, padTop + plotH + 8);
    }

    ctx.fillStyle = "#c8d8e6";
    ctx.font = "600 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Time (min)", padLeft + plotW / 2, H - 14);

    // Ambient air dotted step curve + Transfer marker
    ctx.save();
    ctx.strokeStyle = "rgba(182, 204, 222, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2.5, 3.5]);
    ctx.beginPath();
    if (cfg.hasTransfer) {
      const tx = xOf(cfg.transferTime);
      ctx.moveTo(xOf(0), yOf(cfg.chamberTemp));
      ctx.lineTo(tx, yOf(cfg.chamberTemp));
      ctx.lineTo(tx, yOf(cfg.airTemp));
      ctx.lineTo(xOf(duration), yOf(cfg.airTemp));
    } else {
      ctx.moveTo(xOf(0), yOf(cfg.airTemp));
      ctx.lineTo(xOf(duration), yOf(cfg.airTemp));
    }
    ctx.stroke();

    if (cfg.hasTransfer) {
      const tx = xOf(cfg.transferTime);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(210, 225, 238, 0.35)";
      ctx.beginPath();
      ctx.moveTo(tx, padTop);
      ctx.lineTo(tx, padTop + plotH);
      ctx.stroke();

      ctx.fillStyle = "#c4d6e4";
      ctx.font = "600 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("Transfer", tx + 4, padTop - 4);
    }

    // Goal dashed horizontal line
    const gy = yOf(cfg.targetTemp);
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(176, 204, 224, 0.48)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(padLeft, gy);
    ctx.lineTo(padLeft + plotW, gy);
    ctx.stroke();
    ctx.restore();

    ctx.font = "600 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#dbeaf5";
    ctx.fillText(`Goal ${cfg.targetTemp}°`, padLeft + plotW + 6, gy);

    const ay = yOf(cfg.airTemp);
    if (Math.abs(ay - gy) > 13) {
      ctx.fillStyle = "#96aec2";
      ctx.fillText(`Air ${cfg.airTemp}°`, padLeft + plotW + 6, ay);
    }

    // Curves: Cup A (glowing fiery orange) & Cup B (glowing arctic cyan dashed)
    function plotCurve(traj, color, dash) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.setLineDash(dash);
      ctx.beginPath();
      const samples = traj.samples;
      for (let i = 0; i < samples.length; i += 2) {
        const s = samples[i];
        const x = xOf(s.t);
        const y = yOf(s.T);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const last = samples[samples.length - 1];
      ctx.lineTo(xOf(last.t), yOf(last.T));
      ctx.stroke();
      ctx.restore();
    }

    plotCurve(appState.trajA, "#ff8538", []);
    plotCurve(appState.trajB, "#54c6f7", [6, 4]);

    // Open milestone rings at first target crossing
    function drawMilestoneRing(tHit, color) {
      if (tHit === null) return;
      ctx.save();
      ctx.fillStyle = "#0f1b27";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(xOf(tHit), yOf(cfg.targetTemp), 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawMilestoneRing(appState.trajA.milestones.firstTargetTime, "#ff8538");
    drawMilestoneRing(appState.trajB.milestones.firstTargetTime, "#54c6f7");

    // Live cursor & position dots
    if (appState.scenarioKey !== "manual_explorer") {
      const cx = xOf(appState.currentTime);
      ctx.save();
      ctx.strokeStyle = "rgba(240, 248, 255, 0.58)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, padTop);
      ctx.lineTo(cx, padTop + plotH);
      ctx.stroke();

      for (const [st, color] of [
        [stateA, "#ff8538"],
        [stateB, "#54c6f7"]
      ]) {
        ctx.fillStyle = color;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, yOf(st.T), 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (appState.hoverTime !== null && appState.scenarioKey !== "manual_explorer") {
      const hx = xOf(appState.hoverTime);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 165, 86, 0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, padTop);
      ctx.lineTo(hx, padTop + plotH);
      ctx.stroke();
      ctx.restore();
    }

    // Axes border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, padTop + plotH);
    ctx.lineTo(padLeft + plotW, padTop + plotH);
    ctx.stroke();
  }

  // --------------------------------------------------------------------------
  // 11. UI Event Handlers, 3D Orbit Controls & Snapshot Export
  // --------------------------------------------------------------------------
  function applyScenario(key) {
    const preset = SCENARIOS[key] || SCENARIOS.boil_to_ice;
    appState.scenarioKey = key;
    appState.config = { ...preset };
    appState.currentTime = preset.initialTime || 0;
    dom.scenarioSelect.value = key;

    const isManual = key === "manual_explorer";
    dom.scenarioDescription.textContent = preset.description;
    dom.timeControlsBar.classList.toggle("hidden", isManual);
    dom.manualControlsBar.classList.toggle("hidden", !isManual);
    dom.numericSettingsWrap.classList.toggle("hidden", isManual);
    dom.manualSettingsNote.classList.toggle("hidden", !isManual);
    dom.rowChamberTemp.classList.toggle("hidden", !preset.hasTransfer);
    dom.labelAirTemp.textContent = preset.hasTransfer ? "Air after transfer" : "Surrounding air";
    dom.chartHint.textContent = isManual
      ? "Reference Boil-to-Ice curve shown below. Switch scenarios to run full time-based experiments."
      : "Click or drag anywhere on the graph to scrub through hot boiling, cooling, and freezing.";

    dom.inputStartTemp.value = String(preset.startTemp);
    dom.inputChamberTemp.value = String(preset.chamberTemp);
    dom.inputAirTemp.value = String(preset.airTemp);
    dom.inputTargetTemp.value = String(preset.targetTemp);
    dom.inputKA.value = String(preset.kA);
    dom.inputKB.value = String(preset.kB);
    dom.inputMass.value = String(preset.mass);

    if (!isManual) {
      appState.isPlaying = true;
      syncPlayPauseButton();
    }
    recomputeSimulation();
  }

  function syncPlayPauseButton() {
    dom.playPauseIcon.textContent = appState.isPlaying ? "❚❚" : "▶";
    dom.playPauseLabel.textContent = appState.isPlaying ? "Pause" : "Play";
  }

  function readNumericSettings() {
    const cfg = appState.config;
    const parseOr = (el, fallback, min, max) => {
      const n = parseFloat(el.value);
      return Number.isFinite(n) ? clamp(n, min, max) : fallback;
    };
    cfg.startTemp = parseOr(dom.inputStartTemp, cfg.startTemp, -40, 100);
    cfg.chamberTemp = parseOr(dom.inputChamberTemp, cfg.chamberTemp, 100, 250);
    cfg.airTemp = parseOr(dom.inputAirTemp, cfg.airTemp, -50, 220);
    cfg.targetTemp = parseOr(dom.inputTargetTemp, cfg.targetTemp, -40, 100);
    cfg.kA = parseOr(dom.inputKA, cfg.kA, 0.01, 0.8);
    cfg.kB = parseOr(dom.inputKB, cfg.kB, 0.01, 0.8);
    cfg.mass = parseOr(dom.inputMass, cfg.mass, 0.02, 5.0);
    recomputeSimulation();
  }

  function exportSnapshotPng() {
    const state = getActiveCupStates();
    const outW = 820;
    const outH = 710;
    const out = document.createElement("canvas");
    out.width = outW * 2;
    out.height = outH * 2;
    const ctx = out.getContext("2d");
    ctx.scale(2, 2);

    // Dark dual-thermal backdrop matching main theme
    const bgGrad = ctx.createLinearGradient(0, 0, outW, outH);
    bgGrad.addColorStop(0, "#1d1310");
    bgGrad.addColorStop(0.5, "#101923");
    bgGrad.addColorStop(1, "#0a1b2b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, outW, outH);

    // Thermal top ribbon
    const rib = ctx.createLinearGradient(0, 0, outW, 0);
    rib.addColorStop(0, "#e25c14");
    rib.addColorStop(0.5, "#ffb248");
    rib.addColorStop(1, "#54c6f7");
    ctx.fillStyle = rib;
    ctx.fillRect(0, 0, outW, 5);

    ctx.fillStyle = "#f2f7fc";
    ctx.font = "700 22px Georgia, serif";
    ctx.fillText("Cooling Cup Lab 3D — Heat & Temperature Simulation", 28, 38);
    ctx.fillStyle = "#b9cad8";
    ctx.font = "500 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const meta =
      appState.scenarioKey === "manual_explorer"
        ? `Manual Explorer · A: ${state.A.T.toFixed(1)} °C (${formatPhaseLabel(state.A)}) | B: ${state.B.T.toFixed(1)} °C (${formatPhaseLabel(state.B)})`
        : `Scenario: ${appState.config.name} · t = ${appState.currentTime.toFixed(1)} min · A: ${state.A.T.toFixed(1)} °C | B: ${state.B.T.toFixed(1)} °C`;
    ctx.fillText(meta, 28, 58);

    // Dark 3D bench backdrop
    const benchGrad = ctx.createLinearGradient(24, 74, 796, 398);
    if (state.A.envT >= 45) {
      benchGrad.addColorStop(0, "#2d160c");
      benchGrad.addColorStop(1, "#111924");
    } else {
      benchGrad.addColorStop(0, "#0b1c2c");
      benchGrad.addColorStop(1, "#081624");
    }
    ctx.fillStyle = benchGrad;
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(24, 74, 772, 326, 12);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(dom.benchCanvas, 30, 82, 760, 310);

    // Dark glass chart card
    ctx.fillStyle = "#0f1b27";
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(24, 414, 772, 276, 12);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(dom.chartCanvas, 30, 420, 760, 265);

    const link = document.createElement("a");
    link.download = `cooling-cup-lab-3d-${appState.currentTime.toFixed(1)}min.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }

  // Interactive 3D Orbit Drag & Wheel Zoom on Bench Canvas
  dom.benchCanvas.addEventListener("pointerdown", (evt) => {
    camera.isDragging = true;
    camera.lastX = evt.clientX;
    camera.lastY = evt.clientY;
    dom.benchCanvas.setPointerCapture(evt.pointerId);
  });

  dom.benchCanvas.addEventListener("pointermove", (evt) => {
    if (!camera.isDragging) return;
    const dx = evt.clientX - camera.lastX;
    const dy = evt.clientY - camera.lastY;
    camera.lastX = evt.clientX;
    camera.lastY = evt.clientY;
    // Unrestricted 360-degree continuous horizontal orbit + wide vertical tilt (eye-level to high overhead!)
    camera.targetYaw += dx * 0.0085;
    camera.targetPitch = clamp(camera.targetPitch + dy * 0.0065, 0.02, 1.12);
  });

  dom.benchCanvas.addEventListener("pointerup", () => {
    camera.isDragging = false;
  });

  dom.benchCanvas.addEventListener(
    "wheel",
    (evt) => {
      evt.preventDefault();
      camera.targetDist = clamp(camera.targetDist + evt.deltaY * 0.0045, 5.6, 12.6);
    },
    { passive: false }
  );

  dom.btnResetCamera.addEventListener("click", () => {
    camera.autoOrbit = false;
    dom.btnAutoOrbit.setAttribute("aria-pressed", "false");
    // Normalize current yaw first so reset takes the shortest smooth turn back to default front view
    const twoPi = Math.PI * 2;
    camera.yaw = ((((camera.yaw + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
    camera.targetYaw = -0.13;
    camera.targetPitch = 0.27;
    camera.targetDist = 8.4;
  });

  dom.btnAutoOrbit.addEventListener("click", () => {
    camera.autoOrbit = !camera.autoOrbit;
    dom.btnAutoOrbit.setAttribute("aria-pressed", String(camera.autoOrbit));
  });

  dom.btnMolecular.addEventListener("click", () => {
    appState.molecularView = !appState.molecularView;
    dom.btnMolecular.setAttribute("aria-pressed", String(appState.molecularView));
  });

  dom.btnExportPng.addEventListener("click", exportSnapshotPng);
  dom.scenarioSelect.addEventListener("change", (e) => applyScenario(e.target.value));

  [
    dom.inputStartTemp,
    dom.inputChamberTemp,
    dom.inputAirTemp,
    dom.inputTargetTemp,
    dom.inputKA,
    dom.inputKB,
    dom.inputMass
  ].forEach((input) => input.addEventListener("input", readNumericSettings));

  dom.btnPlayPause.addEventListener("click", () => {
    if (appState.currentTime >= appState.config.duration - 0.05) appState.currentTime = 0;
    appState.isPlaying = !appState.isPlaying;
    syncPlayPauseButton();
  });

  dom.btnReset.addEventListener("click", () => {
    appState.currentTime = 0;
    dom.timeSlider.value = "0";
    appState.isPlaying = true;
    syncPlayPauseButton();
  });

  dom.timeSlider.addEventListener("input", (e) => {
    appState.currentTime = parseFloat(e.target.value) || 0;
    appState.isPlaying = false;
    syncPlayPauseButton();
  });

  dom.speedButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.speed = parseFloat(btn.dataset.speed) || 1;
      dom.speedButtons.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  dom.manualThermalSlider.addEventListener("input", (e) => {
    appState.manualSlider = parseFloat(e.target.value) || 0;
  });

  dom.presetChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const val = parseFloat(chip.dataset.manual);
      if (Number.isFinite(val)) {
        appState.manualSlider = val;
        dom.manualThermalSlider.value = String(val);
      }
    });
  });

  dom.eduTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      dom.eduTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      dom.eduPanels.forEach((panel) => panel.classList.toggle("active", panel.id === `tab-${target}`));
    });
  });

  // Chart scrubbing & hover tooltip
  function chartEventToTime(evt) {
    const rect = dom.chartCanvas.getBoundingClientRect();
    const relX = ((evt.clientX - rect.left) / rect.width) * CHART_LAYOUT.W;
    const plotW = CHART_LAYOUT.W - CHART_LAYOUT.padLeft - CHART_LAYOUT.padRight;
    const frac = clamp((relX - CHART_LAYOUT.padLeft) / plotW, 0, 1);
    return { t: frac * appState.config.duration, pxX: evt.clientX - rect.left, pxY: evt.clientY - rect.top, rectW: rect.width };
  }

  dom.chartCanvas.addEventListener("pointerdown", (evt) => {
    if (appState.scenarioKey === "manual_explorer") return;
    appState.isDraggingChart = true;
    dom.chartCanvas.setPointerCapture(evt.pointerId);
    const { t } = chartEventToTime(evt);
    appState.currentTime = t;
    dom.timeSlider.value = String(t);
    appState.isPlaying = false;
    syncPlayPauseButton();
  });

  dom.chartCanvas.addEventListener("pointermove", (evt) => {
    if (appState.scenarioKey === "manual_explorer") return;
    const { t, pxX, pxY, rectW } = chartEventToTime(evt);
    appState.hoverTime = t;
    if (appState.isDraggingChart) {
      appState.currentTime = t;
      dom.timeSlider.value = String(t);
    }
    const sA = sampleAtTime(appState.trajA, t);
    const sB = sampleAtTime(appState.trajB, t);
    dom.chartTooltip.innerHTML =
      `<strong>t = ${t.toFixed(1)} min</strong> · Air ${Math.round(sA.envT)} °C<br>` +
      `<span style="color:#ff9c52">A: ${sA.T.toFixed(1)} °C</span> (${formatPhaseLabel(sA)})<br>` +
      `<span style="color:#6fd0f7">B: ${sB.T.toFixed(1)} °C</span> (${formatPhaseLabel(sB)})`;
    dom.chartTooltip.classList.remove("hidden");
    const tipX = pxX > rectW * 0.62 ? pxX - 210 : pxX + 14;
    const tipY = Math.max(8, pxY - 24);
    dom.chartTooltip.style.left = `${Math.max(8, tipX)}px`;
    dom.chartTooltip.style.top = `${tipY}px`;
  });

  dom.chartCanvas.addEventListener("pointerup", () => {
    appState.isDraggingChart = false;
  });

  dom.chartCanvas.addEventListener("pointerleave", () => {
    appState.hoverTime = null;
    appState.isDraggingChart = false;
    dom.chartTooltip.classList.add("hidden");
  });

  // --------------------------------------------------------------------------
  // 12. Main 60 FPS Animation Loop & URL Query Boot
  // --------------------------------------------------------------------------
  let lastFrameMs = performance.now();

  function tick(nowMs) {
    const frameDt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    if (appState.scenarioKey !== "manual_explorer" && appState.isPlaying) {
      appState.currentTime += frameDt * 2.2 * appState.speed;
      if (appState.currentTime >= appState.config.duration) {
        appState.currentTime = appState.config.duration;
        appState.isPlaying = false;
        syncPlayPauseButton();
      }
      dom.timeSlider.value = String(appState.currentTime);
    }

    const { A, B } = getActiveCupStates();
    updateTelemetryDOM(A, B);
    drawBench(A, B, frameDt);
    drawChart(A, B);

    requestAnimationFrame(tick);
  }

  // Initialize from optional URL params: ?scenario=...&t=...&paused=1&molecular=0&yaw=0.3
  const urlParams = new URLSearchParams(window.location.search);
  const initScenario = urlParams.get("scenario");
  applyScenario(initScenario && SCENARIOS[initScenario] ? initScenario : "boil_to_ice");

  const initTimeParam = parseFloat(urlParams.get("t"));
  if (Number.isFinite(initTimeParam)) {
    appState.currentTime = clamp(initTimeParam, 0, appState.config.duration);
    dom.timeSlider.value = String(appState.currentTime);
  }
  if (urlParams.get("paused") === "1") {
    appState.isPlaying = false;
    syncPlayPauseButton();
  }
  if (urlParams.get("molecular") === "0") {
    appState.molecularView = false;
    dom.btnMolecular.setAttribute("aria-pressed", "false");
  }
  const initYaw = parseFloat(urlParams.get("yaw"));
  if (Number.isFinite(initYaw)) {
    camera.yaw = initYaw;
    camera.targetYaw = initYaw;
  }
  const initPitch = parseFloat(urlParams.get("pitch"));
  if (Number.isFinite(initPitch)) {
    camera.pitch = clamp(initPitch, 0.02, 1.12);
    camera.targetPitch = camera.pitch;
  }

  // Pre-warm particle steps briefly so initial paused renders show lively steam/gas/lattice state
  const initStates = getActiveCupStates();
  for (let k = 0; k < 20; k++) {
    stepParticles3D(cupVisuals.A, initStates.A, 0.05);
    stepParticles3D(cupVisuals.B, initStates.B, 0.05);
  }
  updateTelemetryDOM(initStates.A, initStates.B);
  drawBench(initStates.A, initStates.B, 0.016);
  drawChart(initStates.A, initStates.B);

  requestAnimationFrame(tick);
})(typeof globalThis !== "undefined" ? globalThis : window);
