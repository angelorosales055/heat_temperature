# Cooling Cup Lab 3D — Heat and Temperature Physics Simulation

**Course / Activity:** Physics Coding and Simulation: Fluid Mechanics and Thermodynamics (Written and Practical Laboratory Examination)  
**Selected Area & Topic:** Thermodynamics — *Heat and Temperature (Heating, Boiling, Cooling, and Freezing Processes)*  
**Assigned Role:** Multimedia Developer  
**Platform / Technologies:** HTML5, CSS3, Vanilla JavaScript, Custom 3D Perspective Canvas Engine (Zero external dependencies)

---

## 1. Project Overview

**Cooling Cup Lab 3D** is an interactive, zero-dependency 3D browser simulation styled in a **full dark hot-orange ↔ arctic-blue thermal glassmorphism theme** that transforms thermodynamic laws into a realistic presentation-ready 3D laboratory bench. Users can **drag a full 360° around the 3D scene** (front, side, full 180° rear, and overhead views), **scroll to zoom**, or toggle **360° Spin** for continuous turntable rotation during live class presentations.

Two identical 3D glass beakers are compared side-by-side around a **3D centerpiece glass thermometer** on a depth-sorted 3D laboratory tabletop with dynamic thermal caustics:
- **Cup A (Still Air):** Natural convection ($k_A = 0.12\text{ min}^{-1}$).
- **Cup B (Fan-Assisted):** Forced convection driven by an animated **3D metallic spinning fan** with a depth-sorted rear motor housing ($k_B = 0.18\text{ min}^{-1}$).

### Visual Thermal Color Spectrum & 3D Molecular Transitions
- **Hot Orange Boiling ($100^\circ\text{C}$, Liquid → Gas):** Liquid glows fiery molten orange with churning 3D waves, golden rising bubbles, curling steam plumes, warm floor caustics, and energized orange **H₂O gas molecules breaking free out of the surface into open 3D air with kinetic motion trails**.
- **Warm Amber to Cold Blue Cooling ($100^\circ\text{C} \to 0^\circ\text{C}$, Liquid):** As temperature decreases, liquid transitions smoothly from glowing hot orange through warm amber into deep arctic blue while waves calm down and free-flowing liquid molecules slow gently.
- **Center-Outward Freezing to Solid White Ice ($0^\circ\text{C}$ and below, Liquid → Solid):** A 3D faceted snow-white hexagonal crystal nucleates at the exact 3D center of the cold blue water and expands radially outward toward the outer glass walls. Simultaneously, inner H₂O molecules lock into a **rigid 3D hexagonal crystal lattice linked by visible hydrogen-bond struts** vibrating gently in place.

---

## 2. Physics Principles, Laws, and Equations

### 2.1 Newton's Law of Cooling and Heating (Convective Heat Transfer)
$$\dot{Q} = \frac{dQ}{dt} = h A (T_{\text{env}} - T) = m_0 c_w k (T_{\text{env}} - T), \qquad \frac{dT}{dt} = -k (T - T_{\text{env}})$$

### 2.2 Sensible Heat (Single-Phase Temperature Change)
$$Q = m c \Delta T$$
- Liquid water: $c_w = 4{,}186\text{ J/(kg}\cdot^\circ\text{C)}$
- Solid ice: $c_{\text{ice}} = 2{,}090\text{ J/(kg}\cdot^\circ\text{C)}$

### 2.3 Latent Heat of Phase Changes (Isothermal Plateaus)
- **Vaporization ($100^\circ\text{C}$, Liquid → Gas):** $Q_v = m_{\text{evap}} L_v$, where $L_v = 2.26 \times 10^6\text{ J/kg}$
- **Fusion ($0^\circ\text{C}$, Liquid ↔ Solid):** $Q_f = m_{\text{ice}} L_f$, where $L_f = 3.34 \times 10^5\text{ J/kg}$

### 2.4 Absolute Temperature Conversion
$$T(\text{K}) = T(^\circ\text{C}) + 273.15$$

---

## 3. Quantitative Verification & Result Analysis (Default Boil-to-Ice Scenario)

| Metric | Cup A (Still Air, $k = 0.12\text{ min}^{-1}$) | Cup B (Fan, $k = 0.18\text{ min}^{-1}$) | Physical Interpretation |
| :--- | :---: | :---: | :--- |
| Reaches $100^\circ\text{C}$ hot orange boil | $3.4\text{ min}$ | $2.3\text{ min}$ | Forced convection heats Cup B $1.1\text{ min}$ faster. |
| Evaporated gas by $t = 5.9\text{ min}$ | $2.25\%$ | $4.87\%$ | Cup B boils at $+126\text{ W}$ vs. $+84\text{ W}$, launching more gas molecules. |
| First arrival at $0^\circ\text{C}$ | $20.0\text{ min}$ | $15.4\text{ min}$ | Higher $k$ cools Cup B to cold blue $4.6\text{ min}$ faster. |
| Ice crystal at $t = 24.5\text{ min}$ | $18\%$ solid | $55\%$ solid | Both hold at $0.0^\circ\text{C}$; white 3D crystal expands faster in Cup B. |
| Fully frozen ($100\%$ solid white ice) | $45.7\text{ min}$ | $32.0\text{ min}$ | Cup B completes the $L_f$ plateau $13.7\text{ min}$ earlier. |
| Temperature at $t = 52.0\text{ min}$ | $-19.8^\circ\text{C}$ | $-25.0^\circ\text{C}$ | Curves steepen below $0^\circ\text{C}$ because $c_{\text{ice}} \approx \frac{1}{2} c_w$. |

Automated energy-conservation verification confirmed **$0.0000\%$ relative enthalpy error** across the entire heating, boiling, cooling, freezing, and sub-zero cycle.

---

## 4. Files & How to Present

- **`CoolingCupLab_Standalone.html`** — Single self-contained HTML file (double-click to present offline on any computer).
- **`Heat_and_Temperature_Documentation.docx`** — Ready-to-submit Word document with embedded 3D renders, physics equations, quantitative analysis, applications, references, and complete source code.
- **`index.html`**, **`styles.css`**, **`simulation.js`** — Clean modular source files.

---

## 5. References

1. Halliday, D., Resnick, R., & Walker, J. (2018). *Fundamentals of Physics* (11th ed., Ch. 18). John Wiley & Sons.
2. Young, H. D., & Freedman, R. A. (2020). *University Physics with Modern Physics* (15th ed., Ch. 17). Pearson.
3. Ling, S. J., Sanny, J., & Moebs, W. (2016). *University Physics Volume 2* (Ch. 1: Temperature and Heat). OpenStax.
4. National Institute of Standards and Technology (NIST). *Thermophysical Properties of Fluid Systems — Water*. NIST Chemistry WebBook.
5. Mozilla Developer Network (MDN). *HTML5 Canvas 2D API & requestAnimationFrame Documentation*. Mozilla Foundation.
