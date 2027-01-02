---
applies_to:
  - apps/von-neumann/modules/*/pyproject.toml
---

## A model gets its own directory only with a surface, paper or two importers

A model earns its own modules/ directory only with a frontend surface, a paper, or 2+ importers; otherwise it is a submodule (subsystems.thermal). It binds in reverse: a submodule gaining any of the three must be promoted back out.
