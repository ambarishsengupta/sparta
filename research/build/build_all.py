"""Rebuilds every derived file. Refuses to build if validate.py fails."""
import subprocess, sys, pathlib
B = pathlib.Path(__file__).parent
steps = ['build_observations.py', 'assign_clusters.py', 'validate.py', 'build_personas.py', 'build_empathy.py', 'build_affinity.py', 'build_vpc.py', 'build_value_chain.py', 'build_rtm.py', 'build_six_hats.py', 'build_summary.py']
for s in steps:
    print('==', s)
    r = subprocess.run([sys.executable, str(B / s)])
    if r.returncode:
        sys.exit(f'{s} failed')
