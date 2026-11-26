"""Estimate male-minus-female differences standardized to the nine island-years."""
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import t

ROOT = Path(__file__).resolve().parent
TRAITS = ["body_mass_g", "flipper_length_mm", "bill_length_mm", "bill_depth_mm"]
data = pd.read_csv(ROOT / "data/penguins.csv")
adelie = data.loc[data.species == "Adelie"]
sample = adelie.dropna(subset=["sex", "island", "year", *TRAITS])
groups = sample.groupby(["island", "year", "sex"])
cells = groups[TRAITS].agg(["count", "mean", "var"])
results = []
strata = []

for trait in TRAITS:
    counts = cells[trait]["count"].unstack()
    means = cells[trait]["mean"].unstack()
    variances = cells[trait]["var"].unstack()
    if counts.isna().any().any() or counts.min().min() < 2:
        raise ValueError("Each island-year needs at least two birds of each sex.")
    differences = means["male"] - means["female"]
    estimate = differences.mean()
    # Each cell mean has weight +1/K or -1/K in the overall contrast.
    contributions = variances / counts / len(differences)**2
    variance = contributions.to_numpy().sum()
    df = variance**2 / (contributions**2 / (counts - 1)).to_numpy().sum()
    se = np.sqrt(variance)
    margin = t.ppf(0.975, df) * se
    results.append(dict(trait=trait, female_mean=means.female.mean(),
                        male_mean=means.male.mean(), difference=estimate,
                        ci_low=estimate-margin, ci_high=estimate+margin,
                        df=df, p=2*t.sf(abs(estimate/se), df)))
    for island, year in means.index:
        key = (island, year)
        strata.append(dict(trait=trait, island=island, year=year,
                           n_female=counts.female[key], n_male=counts.male[key],
                           female_mean=means.female[key], male_mean=means.male[key],
                           difference=differences[key]))

table = pd.DataFrame(results)
ordered = table.p.sort_values()
# Holm step-down adjustment in ascending p-value order.
multipliers = np.arange(len(ordered), 0, -1)
table["p_holm"] = (ordered * multipliers).cummax().clip(upper=1)
table["reject_at_0.05"] = table.p_holm <= 0.05
output = ROOT / "results"
output.mkdir(exist_ok=True)
table.to_csv(output / "contrasts.csv", index=False, float_format="%.10g")
pd.DataFrame(strata).to_csv(output / "island_year.csv", index=False, float_format="%.10g")
print(f"{len(sample)} of {len(adelie)} Adélie records included.")
print(table.to_string(index=False))
