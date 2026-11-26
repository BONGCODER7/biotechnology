# Identifying myoglobin by sequence similarity

Can a human myoglobin sequence distinguish mammalian myoglobins from related hemoglobin chains? The five strongest matches in this search are reviewed primate myoglobins. Each aligns across all 154 query residues with at least 98.70% identity. The strongest hemoglobin match, muskrat hemoglobin beta, ranks 87th with 31.34% identity over 87.01% of the query. The results support a myoglobin annotation within this reference set. Several species have nearly identical sequences, so these hits alone cannot establish species of origin.

[Read the top-five annotation table](results/annotations.tsv) · [Inspect all 250 ranked hits](results/hits.tsv)

## Search parameters

| Parameter | Setting |
|---|---|
| Query | [Human myoglobin, P02144](https://www.uniprot.org/uniprotkb/P02144/entry), canonical protein, sequence version 2, 154 amino acids |
| Reference database | UniProtKB/Swiss-Prot, frozen FASTA snapshot retrieved 26 November 2026 |
| UniProt REST endpoint | https://rest.uniprot.org/uniprotkb/stream with format=fasta |
| Database filter | `(reviewed:true AND taxonomy_id:40674 AND (gene_exact:MB OR gene_exact:HBA1 OR gene_exact:HBB))` |
| Scope | All 251 returned mammalian records, including fragments. The human query entry was excluded before alignment. |
| Method | Exhaustive local protein alignment using Biopython 1.86 PairwiseAligner, BLOSUM62, gap opening −11 and extension −1 |
| Reporting | All 250 comparisons retained. Ranked by descending raw score, then ascending accession for ties. The first optimal alignment supplies the metrics. No masking, E-value calculation or significance cutoff. |

Identity is the percentage of alignment columns containing identical residues, including gaps in the denominator. Coverage is the percentage of query residues spanned by the local alignment. Query coordinates are 1-based and inclusive. The raw score weights substitutions, which is why the four matches with 153 identical residues can receive different scores. The search was limited to three gene names to test a focused globin comparison. Rankings apply only to this snapshot.

## Reproduce the search

From the repository root, using Python 3.12 in a virtual environment, run:

```sh
python -m pip install -r requirements.txt
python search.py
```

The script reads the bundled query and reference FASTA files in `data/` and regenerates `results/hits.tsv` offline once dependencies are installed. The annotation table is a manual interpretation of the five highest-scoring rows. Residue changes use the numbering of the downloaded human sequence, including its initiating methionine.

Sequence data and entry names are from the [UniProt Consortium](https://www.uniprot.org/), distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
