# Invariant Transfer Studio

A scientific machine-learning lab about generalisation under changed initial conditions. Open `index.html` for a self-contained offline simulation.

An RK4 simulator integrates a damped oscillator with acceleration `a = −kx − cv − βx³`. Set stiffness, damping, cubic stiffness, seed, target noise and shifted amplitude. The learner fits on ten synthetic small-swing trajectories and selects the sparse model using four separate validation trajectories. Test trajectories are independent and kept out of optimisation. The intervention changes the starting displacement and velocity while the plant parameters remain fixed.

The comparison includes a polynomial clock-only shortcut, a dense state-feature ridge model and a sparse search over feature subsets of up to four terms, ranked by validation MSE plus a per-term penalty. The sparse candidate library contains the true terms by design. We report acceleration RMSE under both starting-condition distributions and displacement RMSE in a free-running shifted rollout. A diverged trajectory is explicitly marked and its incomplete tail is blank in the CSV.

The sparse-feature approach was inspired by [Brunton et al.](https://doi.org/10.1073/pnas.1517384113). This repository uses its own enumerated model search and original code.

## Development

Run `node build.mjs` and `node --test`. No dependencies or external APIs are needed. The engine is in `engine.mjs`, and tests cover coefficient recovery, held-out isolation, reproducibility and evaluation coverage. `index.html` is a committed generated file for GitHub Pages.
