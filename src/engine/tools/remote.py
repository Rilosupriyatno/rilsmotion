#!/usr/bin/env python3
"""ENGINE tool: a full render on another machine, over ssh, that cannot fail in silence.

  python3 remote.py sync <host> <workspace> <id> [more paths]        send src, public/<id> and the config files (no ._ files from a Mac)
  python3 remote.py run  <host> <workspace> <id> [--concurrency 3] [--start "<command>"] [--wait]
      Writes a job of its own, out/jobs/<job>.cmd (.sh on Linux / macOS), with a log and a status file of its own, sends it, starts it, and looks whether it
      REALLY started (START in the status file, 60 s). No START = exit 1. With --wait it stays until the end.
  python3 remote.py run  <host> <workspace> --golden                 the golden frames instead of an act -> out/golden
  python3 remote.py wait <host> <workspace> <job> [--stall 20]       until DONE (exit 0) or FAILED (exit 1, with the end of the log); log silent for 20 minutes = exit 3
  python3 remote.py script <workspace> <id>                          only print the job

<host> and <workspace> = render_host and pc_root of video-profile.md. A workspace like C:\\... means Windows. There a program started over ssh does not reach the GPU,
so the job runs as a scheduled task in the session of the user who is logged in there. --start: another way to start it, {cmd} = the full path of the job file, {job} = its name.
Why one log per job: with a fixed log file another program can hold it open; then nothing runs, and whoever started it hears "success".
"""
import os, re, shlex, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__)); SSH = os.environ.get('SSH', 'ssh')
POLL = float(os.environ.get('REMOTE_POLL', 15)); START_WAIT = float(os.environ.get('REMOTE_START_WAIT', 60))

def win(ws): return bool(re.match(r'^[A-Za-z]:[\\/]', ws))
def path(ws, *p): return (ws.rstrip('\\/').replace('/', '\\') + '\\' + '\\'.join(p)) if win(ws) else '/'.join([ws.rstrip('/'), *p])
def ssh(host, cmd, data=None):
    r = subprocess.run([SSH, host, cmd], input=data, capture_output=True); return r.returncode, r.stdout.decode('utf-8', 'replace'), r.stderr.decode('utf-8', 'replace').strip()
def quoted(ws, p): return f'"{p}"' if win(ws) else shlex.quote(p)
def read(host, ws, p):
    """a file there; '' = not there, None = the host cannot be reached right now"""
    rc, out, _ = ssh(host, ('type ' if win(ws) else 'cat ') + quoted(ws, p)); return out if rc == 0 else None if rc == 255 else ''

def send(host, ws, root, paths):
    """tar | ssh tar. macOS tar would add a ._ file next to every file with extended attributes; on the other side those are read as source or media"""
    tar = subprocess.Popen(['tar', '--no-xattrs', '--exclude', '._*', '--exclude', '.DS_Store', '-czf', '-', '-C', root, *paths], stdout=subprocess.PIPE, env={**os.environ, 'COPYFILE_DISABLE': '1'})
    r = subprocess.run([SSH, host, f'tar xzf - -C {quoted(ws, ws)}'], stdin=tar.stdout, capture_output=True); tar.stdout.close()
    if tar.wait() or r.returncode: sys.exit(f'FAILED: could not send {" ".join(paths)} to {host}:{ws}\n{r.stderr.decode("utf-8", "replace").strip()}')

def sync(host, ws, vid, more):
    want = ['src', f'public/{vid}', 'package.json', 'package-lock.json', 'remotion.config.ts', 'tsconfig.json', *more]; have = [p for p in want if os.path.exists(p)]
    if 'src' not in have: sys.exit('start this from the project root')
    send(host, ws, '.', have); print(f'sent to {host}:{ws}: {" ".join(have)}' + (f'   (not here: {" ".join(p for p in want if p not in have)})' if len(have) < len(want) else ''))

def steps(vid, conc, golden):
    """[(act, arguments of remotion, the file it makes)]"""
    if not golden: return [(vid, f'render src/index.ts Video out/{vid}_hd.mp4 --codec h264 --concurrency={conc}', f'out/{vid}_hd.mp4')]
    sys.path.insert(0, HERE); import golden as G; F = G.frames()
    if not F: sys.exit(G.EMPTY)
    return [(f['video'], f"still src/index.ts Video out/golden/{G.name(f)} --frame={f['frame']} --scale=0.3", f'out/golden/{G.name(f)}') for f in F]

def script(ws, job, S):
    """the job: START, then every step into the log of this job. A file from an earlier run is deleted first, so an old one is never taken for the new one"""
    if win(ws):
        st, log = f'out\\jobs\\{job}.status', f'out\\jobs\\{job}.log'
        L = ['@echo off', f'cd /d "{ws}"', 'if not exist out\\jobs mkdir out\\jobs', 'if not exist out\\golden mkdir out\\golden', f'>"{st}" echo START %date% %time%', 'set REMOTION_LOOK=full']
        for act, args, f in S:
            g = f.replace('/', '\\'); L += [f'if exist "{g}" del "{g}"', f'set VIDEO={act}', f'call node_modules\\.bin\\remotion.cmd {args} >> "{log}" 2>&1', f'if errorlevel 1 goto failed', f'if not exist "{g}" goto failed']
        return '\r\n'.join(L + [f'>>"{st}" echo DONE %date% %time%', 'exit /b 0', ':failed', f'>>"{st}" echo FAILED %date% %time%', 'exit /b 1']) + '\r\n'
    st, log = f'out/jobs/{job}.status', f'out/jobs/{job}.log'
    L = ['#!/bin/sh', f'cd {shlex.quote(ws)} || exit 1', 'mkdir -p out/jobs out/golden', f'echo "START $(date)" > {st}', f'fail() {{ echo "FAILED $(date)" >> {st}; exit 1; }}', 'export REMOTION_LOOK=full']
    for act, args, f in S: L += [f'rm -f {f}', f'VIDEO={act} ./node_modules/.bin/remotion {args} >> {log} 2>&1 || fail', f'[ -s {f} ] || fail']
    return '\n'.join(L + [f'echo "DONE $(date)" >> {st}']) + '\n'

def tail(host, ws, job, n=25): return '\n'.join((read(host, ws, path(ws, 'out', 'jobs', job + '.log')) or '').replace('\r', '\n').strip().split('\n')[-n:])

def run(host, ws, vid, conc=3, start=None, golden=False, wait_=False):
    job = f"{'golden' if golden else vid}_{time.strftime('%Y%m%d-%H%M%S')}"; S = steps(vid, conc, golden); name = job + ('.cmd' if win(ws) else '.sh'); there = path(ws, 'out', 'jobs', name)
    with tempfile.TemporaryDirectory() as t:
        os.makedirs(f'{t}/out/jobs'); open(f'{t}/out/jobs/{name}', 'w', newline='').write(script(ws, job, S)); os.chmod(f'{t}/out/jobs/{name}', 0o755); send(host, ws, t, [f'out/jobs/{name}'])
    if start: cmds = [start.replace('{cmd}', there).replace('{job}', job)]
    elif win(ws): cmds = [f'schtasks /create /tn "rilsmotion_{job}" /tr ' + (f'"\\"{there}\\""' if ' ' in there else f'"{there}"') + f' /sc once /st 00:00 /it /f', f'schtasks /run /tn "rilsmotion_{job}"']
    else: cmds = [f'nohup sh {shlex.quote(there)} >/dev/null 2>&1 </dev/null &']
    for c in cmds:
        rc, out, err = ssh(host, c)
        if rc: sys.exit(f'FAILED: {host} did not take the job ({rc}): {c}\n{(err or out).strip()}')
    t0 = time.time()
    while time.time() - t0 < START_WAIT:   # "started" from the task planner proves nothing: only the job itself can say so
        if 'START' in (read(host, ws, path(ws, 'out', 'jobs', job + '.status')) or ''): break
        time.sleep(min(3, POLL))
    else: sys.exit(f'FAILED: {job} did not start on {host} within {START_WAIT:.0f} s. NOTHING IS RENDERING. The command was accepted, the job never ran: is somebody logged in there, is the disk full, does {there} run by hand?')
    print(f'{job} is running on {host}. It is not finished: remote.py wait {host} {quoted(ws, ws)} {job}')
    if wait_: wait(host, ws, job)

def wait(host, ws, job, stall=20.0):
    last, since = '', time.time(); st = path(ws, 'out', 'jobs', job + '.status')
    while True:
        s = read(host, ws, st)
        if s is not None and 'START' not in s: sys.exit(f'FAILED: there is no {st} on {host}: this job never started')
        s = s or ''
        if win(ws) and ('DONE' in s or 'FAILED' in s): ssh(host, f'schtasks /delete /tn "rilsmotion_{job}" /f')
        if 'FAILED' in s: sys.exit(f'FAILED: {job} on {host}. End of its log:\n{tail(host, ws, job)}')
        if 'DONE' in s: print(f'DONE: {job}. The file is in {path(ws, "out")} on {host}; get it with scp'); return
        now = tail(host, ws, job)
        if now != last: last, since = now, time.time()
        elif time.time() - since > stall * 60: print(f'STALLED: {job} on {host} has written nothing for {stall:.0f} minutes, and is neither DONE nor FAILED (asleep, logged off, hanging?). End of its log:\n{now}'); sys.exit(3)
        time.sleep(POLL)

if __name__ == '__main__':
    a = sys.argv[1:]; opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    pos = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or a[i - 1] not in ('--concurrency', '--start', '--stall'))]
    if len(pos) >= 4 and pos[0] == 'sync': sync(pos[1], pos[2], pos[3], pos[4:])
    elif pos[:1] == ['run'] and len(pos) >= (3 if '--golden' in a else 4): run(pos[1], pos[2], pos[3] if len(pos) > 3 else '', int(opt('--concurrency', 3)), opt('--start'), '--golden' in a, '--wait' in a)
    elif len(pos) == 4 and pos[0] == 'wait': wait(pos[1], pos[2], pos[3], float(opt('--stall', 20)))
    elif len(pos) == 3 and pos[0] == 'script': sys.stdout.write(script(pos[1], pos[2] + '_test', steps(pos[2], 3, False)))
    else: sys.exit(__doc__)
