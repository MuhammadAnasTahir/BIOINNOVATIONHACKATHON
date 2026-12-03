# The Crystallinity Barrier

**BioInnovation Hackathon 2026** — Vecura Campus Friends × DKU iGEM Club
Track 02 · Environment & Agriculture

> **Problem statement.** Enzymes can now depolymerise PET plastic into recyclable monomers, but only when the plastic is loosely packed. Highly crystalline PET resists enzymatic attack and is piling up. Propose a biological strategy that makes crystalline PET waste accessible to enzymatic degradation.

**→ Live demo: https://muhammadanastahir.github.io/BIOINNOVATIONHACKATHON/**

---

## Thesis

Enzymatic PET recycling is limited by **access**, not catalysis.

We tested the two intuitive ways to widen that access. The evidence closes both doors, and what remains is chemical attack on the lattice itself.

| | Approach | Result |
|---|---|---|
| **Rule-out 1** | Fuse a binding module to the hydrolase | Reaches the same ceiling sooner. **Ceiling moves ~1 point.** |
| **Rule-out 2** | Run above PET's glass transition to mobilise chains | **No significant rate change** across T<sub>g</sub> in a controlled experiment |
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
README.md     this file
```

## Limitations

- The model is **calibration, not validation**. Computational predictions are preliminary evidence, not experimental results.
- The 45% lattice-opening figure for the oxidative route is an assumption, not a measurement. It is the weakest number in the work.
- The swelling-agent lever is retained in the model but **contested** — we do not claim it works.
- Oxidative damage may reduce monomer purity, which matters for rPET.
- Product inhibition, textile dyes and finishes, oxidant supply and solvent recovery costs are not modelled.

## Tools

Vecura — literature retrieval, UniProt/PDB sequence verification, AlphaFold2 structure prediction (uniref90 MSA, mmseqs2, 5 models).
Other AI assistance used for analysis, model calibration and visualisation, as required by the competition's disclosure rule.
