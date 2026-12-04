# Crystallinity Barrier: reproducible Vecura workflow

Computational part of the Crystallinity Barrier project (LCC-ICCG + (GGGGS)3 + HFBI, Track 2).

## Reproduce in Vecura (about 2 minutes)
1. Vecura > Workflows > New workflow (any name).
2. In the editor: ... (More actions) > Import JSON > choose `crystallinity_barrier_workflow.json`.
3. Press Execute workflow. 10 nodes run in about 72 s; none needs a human choice.
4. Compare with `results_vecura_run_a64be70a.csv` (our run). Energies depend on the preparation step and may differ slightly.

## What the workflow does
- Lane 1: UniProt G9BY57 (LCC) > RCSB 6THT (1.14 A) > PDBFixer > OpenMM minimisation.
- Lane 2: UniProt P52754 (HFBI) > RCSB 2FZ6 (2.10 A, auto-picked) > PDBFixer > OpenMM.
- Lane 3: UniProt checks of A0A0K8P6T7 (IsPETase) and O34918 (expansin YoaJ).

## AlphaFold2 fusion step (not a canvas node)
Vecura's canvas has no AlphaFold2 prediction node, so this step runs through the Vee agent. Paste into Vee, with `fusion_sequences.fasta`:

> Run AlphaFold2 on the first sequence in the attached FASTA (LCC-ICCG-(GGGGS)3-HFBI, 349 aa) as one chain: 5 models, uniref90 MSA, mmseqs2. Report per-domain pLDDT (LCC residues 1-259, linker 260-274, HFBI 275-349), the catalytic Ser-His distance, and the closest approach of HFBI to the catalytic Ser in each model. If PAE is missing, say so; do not estimate it.

Sequence construction: LCC residues 35-293 (mature, UniProt G9BY57) with F243I, D238C, S283C, N246M (ICCG), then GGGGSGGGGSGGGGS, then HFBI residues 23-97 (mature, UniProt P52754). 259 + 15 + 75 = 349.

## Not in Vecura
The four-compartment kinetic model and its calibration, and the literature pass, are not Vecura nodes. Literature was retrieved with Vee; the model is separate.

## Limits
Predictions are preliminary and unverified in the lab. The workflow checks sequences and structures; it does not show that the Fenton pre-treatment opens crystalline PET.
