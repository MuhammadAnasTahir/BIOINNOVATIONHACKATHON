# The Crystallinity Barrier

**BioInnovation Hackathon 2026** — Vecura Campus Friends × DKU iGEM Club
Track 02 · Environment & Agriculture

> **Problem statement.** Enzymes can now depolymerise PET plastic into recyclable monomers, but only when the plastic is loosely packed. Highly crystalline PET resists enzymatic attack and is piling up. Propose a biological strategy that makes crystalline PET waste accessible to enzymatic degradation.

## Deliverables

- **Interactive model** — <https://muhammadanastahir.github.io/BIOINNOVATIONHACKATHON/>
  3D PET lattice, the kinetic model, both rule-outs. Runs in any browser, no install.
- **Pitch deck** — 8 slides plus references, submitted by email before the Friday 2:00 PM deadline.

---

## Thesis

Enzymatic PET recycling is limited by **access**, not catalysis.

We tested the two intuitive ways to widen that access. The evidence closes both doors. What we propose instead — chemical attack on the lattice before the enzyme arrives — is **our hypothesis, not a result**: the rule-outs are evidence-backed, the proposal is not yet.

| | Approach | Result |
|---|---|---|
| **Rule-out 1** | Fuse a binding module to the hydrolase | Brizendine et al. measured this directly: particle-size reduction **raises rate, not conversion extent**. Our model encodes that finding; it does not independently prove it. Ceiling moves **~1 point**. |
| **Rule-out 2** | Run above PET's glass transition to mobilise chains | **4.81 ± 0.83, 4.56 ± 0.64, 4.38 ± 0.86 mM/h** at initial bulk T<sub>g</sub> of 74.8, 68.9 and 60.4 °C — all three reactions at 68 °C, **not significantly different** |
| **Proposal** *(hypothesis)* | Cell-free oxidative pre-attack modelled on *Gloeophyllum trabeum* | Radicals are sub-nanometre; the enzyme is ~5 nm. **Ceiling moves +24 points** (bottle wall, X<sub>c</sub> 30%) or **+30** (heat-set neck, X<sub>c</sub> 38%) — *conditional on the pre-attack opening 45% of the blocked pool, which is an assumption.* |

Both closed doors share a mechanism: they try to *move chains*. Our proposal does not — it breaks them.

### The proposal's gain is a scenario, not a prediction

Everything downstream of the oxidative route hangs on one unmeasured number: **what fraction of the blocked (crystalline + rigid amorphous) pool a Fenton pre-attack actually opens.** We assume 45%. We have no measurement. Here is the whole sensitivity, bottle-wall PET at X<sub>c</sub> 30%, untreated ceiling 37%:

| Fraction opened | 0% | 10% | 20% | 30% | 45% | 60% |
|---|---|---|---|---|---|---|
| Modelled ceiling | 37% | 42% | 48% | 53% | **62%** | 70% |
| Gain | −0 | +5 | +11 | +16 | **+24** | +33 |

At 0% opened there is no gain at all. **The honest headline is a range of 42–70%, not a single 62%.** Which end is right is an experiment, not an argument — see the deciding experiment below.

## The barrier

PET is semi-crystalline. Hydrolases such as LCC-ICCG are surface-eroding enzymes with a shallow catalytic groove; a chain segment must leave the bulk and lie down in that groove to be cut. Chains inside a crystalline lamella cannot. Neither can the **rigid amorphous fraction** pinned against them.

Conversion therefore plateaus at the *mobile amorphous fraction*, not at 100%.

## Kinetic model

A four-compartment model (mobile amorphous → soluble monomer, with competing cold crystallisation), calibrated against published LCC-ICCG reactor conversions.

| Substrate | Crystallinity | Published | Model |
|---|---|---|---|
| Amorphous film | 4.2% | 91.3% @ 48 h | 89% |
| Semicrystalline powder | 32.5–35.7% | 19.2% @ 144 h | 30% |
| Bottle-production fines | 37.3% | 24.0% @ 144 h | 24% |

Parameters: `k0 = 0.18`, rigid-amorphous ratio `1.00`, cold crystallisation `0.015 /h`.
Temperature enters only through enzyme activity (Arrhenius × thermal denaturation above ~84 °C) — deliberately **not** through a glass-transition mobility term, because the controlled experiment in rule-out 2 does not support one.

The powder datapoint is our largest residual (30% modelled vs 19.2% reported); geometry and particle size differ between calibration experiments and are not modelled.

## Designed construct

Mature LCC-ICCG · (GGGGS)₃ linker · mature HFBI — **349 residues**, catalytic triad at **Ser131–Asp176–His208** in fusion numbering.

| Component | UniProt | Length | Mature chain |
|---|---|---|---|
| Leaf-branch compost cutinase (LCC) | `G9BY57` | 293 aa | 35–293 |
| IsPETase | `A0A0K8P6T7` | 290 aa | 28–290 |
| Hydrophobin HFBI | `P52754` | 97 aa | 23–97 |
| Expansin EXLX1 (YoaJ) | `O34918` | 232 aa | 26–232 |

ICCG substitutions F243I / D238C / S283C / Y127G applied in G9BY57 precursor numbering. Catalytic Ser165 retained — PDB `6THT` carries an additional S165A crystallographic substitution and is *not* the active four-mutation sequence.

**On the structure prediction.** AlphaFold2 has no co-evolutionary signal linking two domains that never co-occur in nature, so inter-domain orientation across a flexible 15-residue linker is unreliable even when per-domain pLDDT is high. The diagnostic is the LCC↔HFBI block of the **PAE matrix**, not mean pLDDT. An open cleft in a substrate-free model would also not demonstrate access to crystalline PET.

## Proposed strategy

The biology we are copying is specific, named and characterised. The transfer to PET is not.

### The natural system

*Gloeophyllum trabeum*, a brown-rot fungus, degrades crystalline cellulose it is far too large to enter. It does so without a processive cellulase, by secreting a small-molecule oxidative system instead:

| Component | Identity | Measured in nature |
|---|---|---|
| Redox mediator | **2,5-dimethoxyhydroquinone (2,5-DMHQ)** and its quinone 2,5-DMBQ; also 4,5-dimethoxycatechol | ≈ 20 µM each in the aqueous phase of colonised spruce after one week |
| Regenerating enzyme | **QRD1** (gene *qrd1*) — FMN-containing, NADH-dependent quinone reductase | Expression coincides with quinone production in secondary metabolism |
| Iron carrier | **Oxalate**; ferric oxalate is the predominant species | 500 ± 150 µM extracellular oxalate in 7-day cultures |

DMHQ reduces Fe³⁺ to Fe²⁺; O₂ reduction supplies H₂O₂; Fe²⁺ and H₂O₂ generate hydroxyl radicals. The radical is ~0.5 nm and diffuses where a 5 nm enzyme cannot. Other fungi run variants of the same cycle — *Rhodonia placenta* (laccase JGI 111314 oxidises DMHQ), *Serpula lacrymans*, *Coniophora puteana* (cellobiose dehydrogenase route).

**Cell-free minimum component set: reduced 2,5-DMHQ + redox-accessible iron + dissolved O₂.** No live fungus and no dosed peroxide are required for a finite reaction. This has been run on a polymer: 20 µM FeSO₄ with 500 µM 2,5-DMHQ re-dosed on days 0, 1 and 2 at 28 °C cut polystyrene sulfonate from **M<sub>n</sub> 19.5 ± 0.5 → 5.5 ± 0.1 kDa** in three days.

### Our three-step proposal

1. **Cell-free oxidative pre-attack** modelled on the *G. trabeum* DMHQ/Fe cycle — chain scission inside packed domains that the hydrolase cannot reach.
2. **Quench, wash, re-buffer** — a hard separation, for two independent reasons. Radicals inactivate the hydrolase; and the two chemistries want incompatible pH (below).
3. **LCC-ICCG depolymerisation** — the proven back end, now acting on a substrate with a larger accessible fraction.

### What the literature does not support

We checked, and state it plainly rather than let a judge find it:

- **No primary demonstration exists of fungal CMF chemistry depolymerising crystalline PET, or of it raising subsequent LCC monomer yield.** The polymer precedent is polystyrene sulfonate, which is water-soluble and not a polyester. The closest PET numbers come from whole-fungus work that cannot be attributed to this mechanism — *Pleurotus sajor-caju* gave 20.3% PET **weight loss** at 14 days, which is not terephthalate yield.
- **The pH windows are incompatible for a one-pot process.** Fungal DMHQ chemistry is documented in decayed wood at pH 2–4 and measured at pH 4.0; LCC-ICCG runs at pH 8–9 and 65–72 °C. The cell-free polymer experiment used a medium formulated at pH 6, so "CMF requires exactly pH 3" is too strong — but nothing validates the fungal cycle at our hydrolase's operating point. Staged separation in time has precedent on lignocellulose; on PET it is untested.
- **More chelator is not better.** 50 µM oxalate enhanced iron reduction, but oxalate:iron ratios favouring the 2:1 and 3:1 complexes *inhibited* it.
- **No heterologous host has reconstructed the complete system.** QRD2 and the *R. placenta* laccase have been expressed individually; a self-regenerating QRD–DMHQ–hydrolase cocktail has not been demonstrated.

So the honest claim is: **the mediator and its cell-free polymer-cleaving activity are established; increased access to crystalline PET is our hypothesis.**

### The deciding experiment

One paired comparison settles whether this project is worth pursuing, and it comes first:

> Take crystalline PET (bottle wall, X<sub>c</sub> ≈ 30%) from one characterised lot. Split it. Treat one half with the DMHQ/Fe system, leave the other untreated. Quench, wash and re-buffer both. Run LCC-ICCG on both under identical conditions. **Measure terephthalate release by HPLC.**

Controls that make the result mean something: pre-treatment only (no enzyme), iron omitted, mediator omitted, enzyme only. Surface roughening by SEM would *not* validate the claim — only monomer release does.

If the treated half does not release materially more TPA, the hypothesis is wrong and no amount of modelling rescues it.

Three ways it could fail, and the evidence that each is a live risk:

- **Surface-limited attack.** Hydroxyl radicals are extremely short-lived. Wood is water-swellable and lets the chemistry travel; PET is dense and barely absorbs water. The warning sign is already in the literature: *insoluble* polystyrene showed only weak effects with *G. trabeum* despite the strong result on soluble PSS.
- **Chemicrystallisation.** Chain scission raises mobility in the amorphous phase and can let the polymer *recrystallise*. Measured on a polyester: PLA under *P. ostreatus* rose from 28.86% to 37.16% X<sub>c</sub> in 30 days. PET needs no enzyme at all to do this — at 70 °C in buffer alone, X<sub>c</sub> rose from 4.3% to over 13% in 48 h. Oxidation could make the substrate worse.
- **The pH gap.** If re-buffering between steps proves lossy or the oxidant cannot be fully quenched, the staged process may not be practical at scale.

### Wet-lab validation

| Readout | Measures |
|---|---|
| DSC | Degree of crystallinity before/after (ΔH<sub>m</sub> against 140 J/g) |
| GPC | Chain scission — the direct test of oxidative attack |
| HPLC | TPA / MHET / BHET release |
| ATR-FTIR | *trans*/*gauche* band ratio |
| SEM | Surface erosion and pitting |

Substrates: amorphous film, post-consumer bottle flake, heat-set and polyester textile. Controls: enzyme only, pre-treatment only, heat-killed enzyme.

## Repository

```
index.html    interactive model — 3D lattice, kinetics, rule-outs
assets/       styles, scripts, fonts, images and the 6THT enzyme geometry
README.md     this file
```

The page is static: no build step, nothing to install. Three.js and GSAP are bundled in `assets/vendor`, so it also runs offline. Open `index.html` locally or use the hosted link above.

## Limitations

- The model is **calibration, not validation**. Computational predictions are preliminary evidence, not experimental results.
- The 45% lattice-opening figure for the oxidative route is an assumption, not a measurement. It is the weakest number in the work, and the ceiling is roughly linear in it — see the sensitivity table above.
- **The model cannot prove rule-out 1.** Binding is implemented as a rate multiplier and does not touch the accessible fraction, so a small ceiling shift is a *consequence of that structure*. The structure is justified by Brizendine et al., who measured it; the evidence is theirs, not ours.
- **No published evidence that chelator-mediated Fenton improves enzymatic PET depolymerisation.** We looked for it specifically; the result is ABSENT. The polymer precedent is on water-soluble polystyrene sulfonate, and *insoluble* polystyrene responded only weakly to the same chemistry. Wood swells with water; PET does not.
- **The two chemistries want incompatible pH.** Fungal DMHQ chemistry is documented at pH 2-4; LCC-ICCG runs at pH 8-9. This forces a staged process with a wash and re-buffer step between, which we have not costed. Staged Fenton-then-enzyme has precedent on lignocellulose, none on PET.
- **The source organism is named, the transfer is not demonstrated.** *G. trabeum*, 2,5-DMHQ, QRD1 and oxalate are all characterised; no heterologous host has reconstructed the complete production-export-recycling system, and nobody has run it on PET.
- **The energy case is incomplete.** The −67% electricity / −50% energy / −$0.24 per kg figures come from a scenario that *removes* mechanical pretreatment. We would be *adding* an oxidative step, whose oxidant supply, iron handling, quench and wash costs we have not modelled. Those numbers are an upper bound on the saving, not a net figure.
- The swelling-agent lever is retained in the model but **contested** — we do not claim it works.
- Oxidative damage may reduce monomer purity, which matters for rPET.
- Product inhibition, textile dyes and finishes, oxidant supply and solvent recovery costs are not modelled.

## References

1. Thomsen, Radmer & Meyer. *Enzymatic degradation of poly(ethylene terephthalate) (PET): identifying the cause of the hypersensitive enzyme kinetic response to increased PET crystallinity.*
2. Thomsen, Hunt & Meyer. *Influence of substrate crystallinity and glass transition temperature on enzymatic degradation of poly(ethylene terephthalate).*
3. Thomsen, Almdal & Meyer. *Significance of poly(ethylene terephthalate) (PET) substrate crystallinity on enzymatic degradation.*
4. Tournier et al. *An engineered PET depolymerase to break down and recycle plastic bottles.* Incl. Extended Data on pretreated post-consumer PET at 72 and 75 °C.
5. Brizendine et al. *Particle size reduction of poly(ethylene terephthalate) increases the rate of enzymatic depolymerization but does not increase the overall conversion extent.*
6. Wei et al. *Biocatalytic degradation efficiency of postconsumer polyethylene terephthalate packaging determined by their polymer microstructures.*
7. *Recent advances in enzyme engineering for improved deconstruction of poly(ethylene terephthalate) (PET) plastics.*
8. *Process innovations to enable viable enzymatic poly(ethylene terephthalate) recycling* — Supplementary Information, amorphization supplement.
9. Eberl et al. — N,N-diethyl-2-phenylacetamide (DEPA) as a plasticiser in *Thermobifida fusca* cutinase hydrolysis of semicrystalline PET film and fabric.
10. US Patent 4,618,515. *Polyester container with oriented, crystallized threaded neck finish* — description and claim 18.
11. Abbasi, Mojtahedi & Kotek. *Experimental study on draw-ability of filament yarns produced from recycled and bottle grade PET.*
12. PURE LOOP. *Innovative solutions for post-industrial recycling of polyester textile* — 2025 forecast; cited as a forecast, not a measurement.
13. Textile Exchange. *Materials Market Report 2025* — global polyester production and recycled feedstocks, 2024.
14. UniProt `G9BY57` (LCC), `A0A0K8P6T7` (IsPETase), `P52754` (HFBI), `O34918` (EXLX1); RCSB PDB `6THT`.
15. Identification of 2,5-dimethoxy-1,4-benzoquinone and 4,5-dimethoxy-1,2-benzoquinone with their reduced partners in *Gloeophyllum trabeum* cultures and colonised spruce (~20 uM each at one week).
16. *qrd1* / QRD1 - FMN-containing NADH-dependent quinone reductase of *G. trabeum*; *qrd2* / QRD2 heterologously expressed and catalytically active.
17. Extracellular oxalate in 7-day *G. trabeum* cultures (500 +/- 150 uM); ferric oxalate speciation and the inhibitory effect of 2:1 and 3:1 oxalate:iron ratios on iron reduction.
18. Cell-free DMHQ/Fe depolymerisation of polystyrene sulfonate - 20 uM FeSO4, 500 uM 2,5-DMHQ re-dosed days 0-2, 28 C, M<sub>n</sub> 19.5 +/- 0.5 -> 5.5 +/- 0.1 kDa.
19. 2,5-DMHQ in decaying aspen with *Rhodonia placenta* laccase (JGI 111314); 2,5-DMHQ in *Serpula lacrymans*-decayed wood with variegatic acid not detected; *Coniophora puteana* cellobiose dehydrogenase iron reduction.
20. *Pleurotus sajor-caju* on PET pellets - 20.3% weight loss at 14 days (gravimetric, not terephthalate yield).
21. *Pleurotus ostreatus* on PLA microplastics - crystallinity 28.86% -> 37.16% over 30 days, attributed predominantly to laccase.
22. Fe-EDDS circumneutral photo-Fenton treatment of dissolved micropollutants (0.1 mM iron) - cited only as a chelator precedent, not as validation at pH 8-9.

Sources were retrieved and cross-checked through Vecura, which attached a per-claim confidence flag to every number above. Where a number is a forecast or a model output rather than a measurement, this README says so.

## Tools

Vecura (agent: Vee) — literature retrieval with per-claim confidence flags, UniProt/PDB sequence verification, and AlphaFold2 structure prediction of the 349-residue fusion (5 models, uniref90 MSA, mmseqs2; job `f80fc509`). Two research chats, 36 cited sources, one completed structure job. The adversarial pass - "where is the evidence ABSENT?" - produced the limitations above, including the finding that no published work demonstrates this chemistry on crystalline PET.
Other AI assistance used for analysis, model calibration and visualisation, as required by the competition's disclosure rule.
