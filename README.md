# Full-Stack Calculator

A React + TypeScript calculator that calls a Go REST API for every calculation.

## Assumptions

- **Calculations run from left to right**, as on a basic pocket calculator. There is no operator
  precedence: `2 + 3 × 4 =` gives `20`, not `14`.
- **`a % of b` means a percent of b**: `20 % of 150 =` gives `30`.
