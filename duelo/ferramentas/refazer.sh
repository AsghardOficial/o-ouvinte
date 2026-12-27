#!/bin/bash
# Esculpe de novo os modelos e grava em dados/:   bash refazer.sh breu bronze serpente
# Precisa de Python 3 com numpy, scipy, scikit-image, numba e fast-simplification (PY=caminho/do/python, se for outro).
cd "$(dirname "$0")" && export PYTHONDONTWRITEBYTECODE=1 && exec "${PY:-python3}" exportar.py "$@"
