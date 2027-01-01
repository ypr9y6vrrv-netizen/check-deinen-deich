#!/bin/bash
# alle Teilergebnisse -> out_h.pkl
cd /tmp/claude-0/s/647633779765/scratchpad/passat; ../venv/m/bin/python gen/mrg.py out_h.pkl out_s.pkl out_d.pkl out_g1.pkl out_g2.pkl out_l1.pkl out_t.pkl out_m.pkl out_rd.pkl out_t2.pkl out_rr.pkl out_l.pkl out_dk.pkl $(ls out_z*.pkl 2>/dev/null)
