"""Rank the frozen UniProtKB reference set by local protein alignment."""
import csv
import re
from pathlib import Path

from Bio import Align, SeqIO
from Bio.Align import substitution_matrices

root = Path(__file__).resolve().parent
query = SeqIO.read(root / "data/query.fasta", "fasta")
aligner = Align.PairwiseAligner(mode="local")
aligner.substitution_matrix = substitution_matrices.load("BLOSUM62")
aligner.open_gap_score = -11
aligner.extend_gap_score = -1

rows = []
for hit in SeqIO.parse(root / "data/references.fasta", "fasta"):
    if hit.id == query.id:
        continue
    accession = hit.id.split("|")[1]
    name, species, gene = re.search(
        r"^\S+ (.+?) OS=(.+?) OX=\d+ GN=(\S+)", hit.description
    ).groups()
    aln = aligner.align(query.seq, hit.seq)[0]
    counts = aln.counts()
    start, end = aln.coordinates[0, [0, -1]]
    rows.append([accession, name, species, gene, int(aln.score),
                 counts.identities, aln.length,
                 f"{100 * counts.identities / aln.length:.2f}",
                 f"{100 * (end - start) / len(query):.2f}",
                 start + 1, end])

rows.sort(key=lambda row: (-row[4], row[0]))
fields = ["rank", "accession", "protein", "organism", "gene", "raw_score",
          "identical", "alignment_columns", "identity_pct", "query_coverage_pct",
          "query_start", "query_end"]
with (root / "results/hits.tsv").open("w", newline="") as out:
    writer = csv.writer(out, delimiter="\t", lineterminator="\n")
    writer.writerow(fields)
    writer.writerows([rank, *row] for rank, row in enumerate(rows, 1))
