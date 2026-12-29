# David Sommerer

Electrical engineering student at HTL Salzburg. I build machines that move.

**Website:** [davidsommerer.com](https://www.davidsommerer.com)

| Project | What it is | Status |
| :--- | :--- | :--- |
| [HEXADRIVE](https://www.davidsommerer.com/projects/6dof-driving-sim.html) | 6DoF motion racing simulator ([code](https://github.com/DaSommsi/6DoF_Fahrsimulator_HTBLuVA)) | In development |
| [Vortex](https://www.davidsommerer.com/projects/ground-effect-vehicle.html) | Autonomous 1:10 suction-fan race car | Simulation stage |
| [SAR VTOL drone](https://www.davidsommerer.com/projects/tri-tilt-vtol.html) | Diploma thesis: tilt-rotor search-and-rescue drone | Design phase |
| [CPU8](https://www.davidsommerer.com/projects/cpu8.html) | Own 8 bit CPU with assembler, emulated in the browser | In development |
| [Mop Crew](https://www.davidsommerer.com/projects/mop-crew.html) | 2D online co-op game (team project) | In development |
| [Crazy Car](https://www.davidsommerer.com/projects/crazy-car.html) | Reinforcement learning RC car | Finished |
| [OBXID](https://obxid.io) | obxid.io | |

## Editing the website

Static HTML, CSS and JavaScript, no framework. All page text lives in `tools/build.py`.
The `.html` files are generated from it, so edit there and then run:

```bash
pip install pillow
python tools/build.py
python -m http.server   # preview at http://localhost:8000
```

## Contact

[david.sommerer.200811@gmail.com](mailto:david.sommerer.200811@gmail.com) · [LinkedIn](https://www.linkedin.com/in/david-sommerer-131535405) · [GitHub](https://github.com/DaSommsi)
