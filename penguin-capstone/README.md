# Body size differences in Adélie penguins

**Biological question.** Among Adélie penguins sampled at three Palmer Archipelago islands in 2007–2009, how much did average body mass, flipper length, bill length and bill depth differ between birds recorded as male and female when each island and year received equal weight?

## Findings

The estimated male–female body mass difference was **659 g**, about 20% of the standardized female mean of 3,376 g. Male birds were heavier on average in each of the nine island-year groups. The size of that difference varied from 300 to 833 g.

| Measurement | Female mean | Male mean | Male − female (95% CI) | Holm-adjusted p |
|---|---:|---:|---:|---:|
| Body mass (g) | 3,376.5 | 4,035.0 | 658.5 (559.2 to 757.8) | 7.69 × 10⁻²² |
| Flipper length (mm) | 187.55 | 192.05 | 4.50 (2.62 to 6.38) | 1.04 × 10⁻⁵ |
| Bill length (mm) | 37.29 | 40.35 | 3.06 (2.32 to 3.80) | 5.57 × 10⁻¹² |
| Bill depth (mm) | 17.67 | 19.07 | 1.40 (1.12 to 1.68) | 1.26 × 10⁻¹⁵ |

Means use the same island-year weights for both sexes. Intervals are pointwise. Holm adjustment controls the family-wise error rate across the four two-sided tests at 0.05.

All four average differences survived correction, consistent with sexual size dimorphism in these sampled birds. The pattern varied locally. The smallest island-year estimates for flipper length and bill depth were −0.20 mm and −0.28 mm, respectively. A positive overall average therefore cannot tell us that every local comparison, or every individual comparison, points in the same direction.

## Data and analysis

The public Palmer Penguins table contains 344 records spanning three species. Restricting the analysis to Adélie penguins avoids mixing species with different body sizes. Of 152 Adélie records, six lacked recorded sex, including one also missing measurements. Complete-case analysis retained 73 females and 73 males across Biscoe, Dream and Torgersen islands. Each sex-by-island-by-year cell contained 5–10 birds.

1. Within each island-year, compute the male and female mean for each measurement and subtract the female mean from the male mean.
2. Average the nine differences with equal weights. This describes a typical sampled island-year and prevents unequal sampling across locations or years from determining the result.
3. Estimate the variance from the 18 sex-specific cell variances. For each cell, its contribution is the sample variance divided by its sample size and by 9². Sum the contributions and use Welch–Satterthwaite degrees of freedom for two-sided tests of zero average difference and 95% intervals. This allows unequal cell variances.
4. Apply Holm correction to the four p-values as one family. Retain every planned outcome.

[Full estimates, degrees of freedom and p-values](results/contrasts.csv) · [Group counts, means and contrasts by island and year](results/island_year.csv)

## Limitations and confounders

- Location and season can influence size and condition. Comparing birds within island-year accounts for differences in the mix of these groups. Individual age, breeding stage and recent feeding could still contribute to the observed contrasts, particularly for body mass.
- The analysis treats birds as independent within cells. Nest mates or repeated observations across seasons could be correlated, and the simplified table lacks nest and individual identifiers. The intervals and p-values may misstate precision if this assumption fails. Small cell sizes also limit the accuracy of the t approximation.
- Birds of unknown sex were excluded. If sex recording depended on body size, the complete-case estimates could be biased. Three islands over three years provide limited evidence about other colonies or periods.
- These are observational estimates of average differences. They neither establish a causal mechanism nor measure how accurately an individual bird's sex can be predicted.

## Reproduce

From this project folder with Python 3.12 installed:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python analysis.py
```

On Windows PowerShell, activate with `.venv\Scripts\Activate.ps1`. The script reads the bundled CSV and writes both results tables. After dependencies are installed it runs offline.

## Data credit

Kristen Gorman and the Palmer Station Antarctica Long Term Ecological Research program collected the data. Allison Horst, Alison Hill and Kristen Gorman distributed the simplified table in *palmerpenguins*. The bundled CC0 CSV was retrieved on 26 November 2026. Its SHA-256 is `f204b2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93`.

[Dataset documentation and attribution](https://allisonhorst.github.io/palmerpenguins/) · [Source CSV](https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv) · [Original study, Gorman et al. (2014)](https://doi.org/10.1371/journal.pone.0090081)
