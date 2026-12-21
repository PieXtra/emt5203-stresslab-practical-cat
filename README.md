# StressLab — EMT 5203 Practical CAT (2026/2027)

An interactive, mobile-friendly, client-side web application for **two-dimensional stress analysis** and **rectangular/delta strain rosette analysis**. Built to meet the requirements of the 30-mark EMT 5203 Practical Exercise.

## Quick start

No dependencies or build steps. Serve files from this directory (ES modules need an HTTP origin):

```bash
python3 -m http.server 8080
```

Open http://localhost:8080/ and change the fields. Alternatively, `npm run serve` runs the same local server. Requires a modern browser.

## Features against rubric

| Requirement | Implementation |
|---|---|
| 2D stress inputs | σx, σy, τxy, and plane angle θ in degrees |
| 2D stress outputs | Principal stresses/directions, max in-plane shear, selected-plane normal/shear stresses |
| Interactive graphical displays | Live SVG Mohr's circle and rotated stress element, axis directions, coordinates, legend |
| Rosettes | Rectangular 0°/45°/90° and delta 0°/60°/120° |
| Rosette inputs | Three gauge readings in με, E in GPa, ν dimensionless |
| Rosette outputs | εx, εy, γxy, ε1, ε2, principal direction, plane-stress σx, σy, τxy, σ1, σ2 |
| Verification | Two independently calculated 2D stress scenarios and one for each rosette, plus nine automated tests |
| Deployment | Plain static HTML/CSS/JS: suitable for GitHub Pages or any static host |

## Sign conventions and units

- **Stress:** tensile normal stress is positive; compression is negative. Positive τxy acts on the **+x face toward +y**, with complementary shear on the +y face toward +x. In-plane units are **MPa**.
- **Rotation:** θ is the counterclockwise angle from the +x axis to the normal of the selected +x′ plane. θp locates the major principal stress. The minor principal axis is 90° further CCW.
- **Mohr's circle:** horizontal axis = normal stress σ increasing rightward; vertical axis = shear stress τ **positive upward**. With this convention, positive physical rotation θ corresponds to **clockwise 2θ** on the Mohr diagram. Points A = (σx, τxy) and Pθ = (σθ, τθ).
- **Strain:** measured strains are entered in **microstrain** (με = 10⁻⁶). γxy is **engineering shear strain** (twice the tensor shear strain). The three gauges observe identical local conditions and are ideal along their stated axes.
- **Material:** homogeneous isotropic linear elasticity, plane stress (σz = τxz = τyz = 0), small strains. E > 0 GPa and −1 < ν < 0.5. Outputs are MPa or με as labelled. Principal angles are undefined for isotropic in-plane stress/strain (the UI shows “Any angle”).

## Equations

### 2D stress

Mean stress and Mohr's radius:

```
σavg = (σx + σy)/2
D = (σx − σy)/2
R = √(D² + τxy²)
```

Principal and maximum in-plane shear:

```
σ1 = σavg + R
σ2 = σavg − R
τmax,in-plane = R = (σ1 − σ2)/2
θp = 1/2 atan2(2τxy, σx − σy)  [reported in degrees]
θshear = θp + 45°
```

Stress transformation with θ CCW:

```
σθ = σavg + D cos(2θ) + τxy sin(2θ)
τθ = −D sin(2θ) + τxy cos(2θ)
σθ+90 = σx + σy − σθ
```

**Note:** Maximum *in-plane* shear is not necessarily the absolute 3D maximum. No out-of-plane principal stress is reported for stress inputs.

### General strain transformation

```
εθ = εx cos² θ + εy sin² θ + γxy sin θ cos θ
    = (εx + εy)/2 + (εx − εy)/2 cos(2θ) + γxy/2 sin(2θ)
```

### Rectangular strain rosette

At gauge angles A=0°, B=45°, C=90°:

```
εx = εA
εy = εC
γxy = 2εB − εA − εC
```

### Delta strain rosette

At gauge angles A=0°, B=60°, C=120°:

```
εx = εA
εy = (2εB + 2εC − εA)/3
γxy = 2(εB − εC)/√3
```

### Principal strains and direction

```
εavg = (εx + εy)/2
εradius = √(((εx − εy)/2)² + (γxy/2)²)
ε1 = εavg + εradius
ε2 = εavg − εradius
θp = 1/2 atan2(γxy, εx − εy)
```

### Linear-elastic plane-stress Hooke's law

For dimensional strain and E in MPa:

```
σx  = E/(1 − ν²) × (εx + ν εy)
σy  = E/(1 − ν²) × (εy + ν εx)
τxy = E/[2(1 + ν)] × γxy
```

The code converts E from GPa ×1000 and each input microstrain ×10⁻⁶, then calls the stress principal-value function. For isotropic elasticity, strain and stress principal axes coincide.

## Independent hand-calculation checks

The values below are calculated **independently** by hand using the equations and trigonometric identities above, recorded as literal reference values in `validation.mjs`. The application's numeric engine does not import its own expected results. Matching tolerance is `max(10⁻⁶, |expected| ×10⁻⁷)`.

### S1 — Mixed biaxial stress

**Inputs:** σx=80 MPa, σy=20 MPa, τxy=30 MPa, θ=30°.

```
σavg = (80 + 20)/2 = 50 MPa
D = (80 − 20)/2 = 30 MPa
R = √(30² + 30²) = 42.4264068712 MPa
σ1 = 50 + R = 92.4264068712 MPa
σ2 = 50 − R = 7.5735931288 MPa
θp = 1/2 atan2(60,60) = 22.5°
σ30 = 50 + 30 cos60° + 30 sin60° = 90.9807621135 MPa
τ30 = −30 sin60° + 30 cos60° = −10.9807621135 MPa
```

### S2 — Pure shear

**Inputs:** σx=0 MPa, σy=0 MPa, τxy=40 MPa, θ=45°.

```
σavg=0, D=0, R=40 MPa
σ1=+40 MPa, σ2=−40 MPa, τmax=40 MPa
θp=45°
σ45=40 MPa, τ45=0 MPa
```

### R1 — Rectangular rosette

**Inputs:** εA=400 με, εB=350 με, εC=100 με, E=200 GPa, ν=0.30.

```
εx = 400 με; εy = 100 με
γxy = 2(350) − 400 − 100 = 200 με
εavg = 250 με
εradius = √(150² + 100²) = 180.2775637732 με
ε1 = 430.2775637732 με, ε2 = 69.7224362268 με
θp = (1/2)atan2(200, 300) = 16.845033763°
σx = (200000/0.91) × (430×10⁻⁶) = 94.5054945055 MPa
σy = (200000/0.91) × (220×10⁻⁶) = 48.3516483516 MPa
τxy = (200000/2.6) × (200×10⁻⁶) = 15.3846153846 MPa
σ1 = 99.1635812398 MPa; σ2 = 43.6935616173 MPa
```

### R2 — Delta rosette

**Inputs:** εA=300 με, εB=150 με, εC=0 με, E=70 GPa, ν=0.33.

```
εx = 300 με
εy = [2(150)+2(0)−300]/3 = 0 με
γxy = 2(150−0)/√3 = 173.2050807569 με
εavg = 150 με
εradius = √(150²+86.6025403784²) = 173.2050807569 με
ε1 = 323.2050807569 με; ε2 = −23.2050807569 με
θp = (1/2)atan2(173.2050807569,300) = 15°
σx = (70000/0.8911) × 300×10⁻⁶ = 23.5663786332 MPa
σy = (70000/0.8911) × 99×10⁻⁶ = 7.7769049489 MPa
τxy = (70000/2.66) ×173.2050807569×10⁻⁶ = 4.5580284410 MPa
σ1 = 24.7876986730 MPa; σ2 = 6.5555849091 MPa
```

## Automated tests

Run with Node.js 18+:

```bash
npm test
```

The suite tests the four hand-solved cases and, separately, stress invariants, an isotropic/undefined principal angle, coincident strain/stress principal axes, reconstruction of delta-gauge readings, and invalid-input rejection.

## Working application

Live Railway deployment: **https://stresslab-web-production.up.railway.app/**

The project was deployed as a Railway Function serving these same static source files. The site processes calculations entirely in the browser; no credentials or personal information are required. Public repository: **https://github.com/PieXtra/emt5203-stresslab-practical-cat**.

## GitHub Pages deployment

1. The source code is already published at **https://github.com/PieXtra/emt5203-stresslab-practical-cat** (including `tests/`). No credentials or student identifiers are in this package.
2. In repository **Settings → Pages**, select **Deploy from a branch**, branch **main**, folder **/(root)** and save.
3. Once GitHub Pages finishes, use the published URL for the practical CAT submission, together with the public GitHub repo URL.

You can also deploy unchanged to any static host. No environment variables, external APIs, or build pipeline are required.

## Privacy

No credentials, keys, personal registration numbers, analytics scripts, external requests, or personal information are used. The site processes all inputs locally in the visitor's browser.