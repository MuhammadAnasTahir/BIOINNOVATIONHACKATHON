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

We tested the two intuitive ways to widen that access. The evidence closes both doors, and what remains is chemical attack on the lattice itself.

| | Approach | Result |
|---|---|---|
| **Rule-out 1** | Fuse a binding module to the hydrolase | Reaches the same ceiling sooner. **Ceiling moves ~1 point.** |
| **Rule-out 2** | Run above PET's glass transition to mobilise chains | **4.81 ± 0.83, 4.56 ± 0.64, 4.38 ± 0.86 mM/h** at initial bulk T<sub>g</sub> of 74.8, 68.9 and 60.4 °C — all three reactions at 68 °C, **not significantly different** |
| **Proposal** | Chelator-mediated Fenton pre-attack | Radicals are sub-nanometre; the enzyme is ~5 nm. **Ceiling moves 26–33 points.** |

Both closed doors share a mechanism: they try to *move chains*. The remaining option does not — it breaks them.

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

1. **Chelator-mediated Fenton pre-attack** — biogenic hydroquinones cycle Fe³⁺/Fe²⁺ with H₂O₂, generating hydroxyl radicals that create chain scissions inside packed domains. Precedent: brown-rot fungi degrade wood they cannot physically enter.
2. **Staged separation** — radicals inactivate the hydrolase, so the two steps cannot be simultaneous.
3. **LCC-ICCG depolymerisation** — the proven back end, now acting on a substrate with a much larger accessible fraction.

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
- The 45% lattice-opening figure for the oxidative route is an assumption, not a measurement. It is the weakest number in the work.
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

Sources were retrieved and cross-checked through Vecura, which attached a per-claim confidence flag to every number above. Where a number is a forecast or a model output rather than a measurement, this README says so.

## Tools

Vecura (agent: Vee) — literature retrieval with per-claim confidence flags, UniProt/PDB sequence verification, and AlphaFold2 structure prediction of the 349-residue fusion (5 models, uniref90 MSA, mmseqs2; job `f80fc509`). Two research chats, 25 cited sources, one completed structure job.
Other AI assistance used for analysis, model calibration and visualisation, as required by the competition's disclosure rule.
