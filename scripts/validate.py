#!/usr/bin/env python3
"""Validate the distributable skill and exercise the project scanner offline."""
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def validate_package():
    for item in ('agents/openai.yaml', 'references/official-docs/LICENSE', 'LICENSE',
                 'scripts/official-docs.mjs', 'references/official-docs/official-docs.test.mjs',
                 '.github/workflows/validate.yml'):
        check((ROOT / item).is_file(), f'Missing {item}')
    skill = (ROOT / 'SKILL.md').read_text(encoding='utf-8')
    header = skill.split('---\n', 2)
    check(len(header) == 3 and not header[0], 'Missing SKILL.md front matter')
    fields = dict(line.split(': ', 1) for line in header[1].splitlines() if ': ' in line)
    check(fields.get('name') == 'switch-to-cangjie' and fields.get('description'), 'Invalid skill metadata')
    check(fields.get('license') == 'LicenseRef-MITNC-1.0', 'Check the skill license field')
    check('SPDX-License-Identifier: LicenseRef-MITNC-1.0' in (ROOT / 'LICENSE').read_text(encoding='utf-8'),
          'Check the root license')
    commands = []
    for path in [ROOT / 'README.md', ROOT / 'README.en.md', ROOT / 'SKILL.md',
                 *sorted((ROOT / 'references').rglob('*.md'))]:
        doc = path.read_text(encoding='utf-8')
        headings = {s.lower().replace(' ', '-') for s in re.findall(r'^## (.+)$', doc, re.M)}
        for url in re.findall(r'(?:\]\(|href="|src=")([^)"\s]+)', doc):
            if url.startswith('https://'):
                continue
            if url.startswith('#'):
                check(url[1:] in headings, f'Unknown anchor in {path.name}: {url}')
                continue
            target = (path.parent / url.split('#')[0]).resolve()
            check(ROOT in target.parents and target.is_file(), f'Broken link in {path.name}: {url}')
        if path.name.startswith('README'):
            commands.append(re.findall(r'^```bash\n(.*?)\n```', doc, re.S | re.M))
    check(commands[0] and commands[0] == commands[1], 'README commands differ or are missing')
    print('PASS package metadata, local links, anchors and bilingual command examples')


def validate_scanner():
    files = {
        'AppScope/app.json5': '{}',
        'build-profile.json5': '{"signingConfigs":[{"name":"private-fixture"}]}',
        'entry/src/main/ets/Index.ets': '@ComponentV2\nstruct Index {}\n',
        'entry/src/main/cangjie/core.cj': 'package demo\n@Interop[ArkTS]\npublic func demo(): Unit {}\n',
        'entry/build/generated.ets': 'generated',
        'child/AppScope/app.json5': '{}',
        'child/build-profile.json5': '{}',
        'child/index.ets': 'nested',
    }
    with tempfile.TemporaryDirectory() as folder:
        base = Path(folder)
        for name, content in files.items():
            path = base / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf-8')
        result = subprocess.check_output(
            [sys.executable, str(ROOT / 'scripts/scan_project.py'), folder], cwd=folder, encoding='utf-8')
        report = json.loads(result)
        check(report['counts'] == {'cj': 1, 'ets': 1}, 'Unexpected language counts')
        check(report['nested_projects'] == ['child'], 'Nested project not isolated')
        check(report['signing_hint'] == ['build-profile.json5'] and 'private-fixture' not in result,
              'Unexpected signing configuration output')
        signals = {item['kind']: item['signals'] for item in report['modules']['entry']}
        check(signals['ets'].get('ui') == 1 and signals['cj'].get('bridge') == 2, 'Scan signals missing')
        after = {f.relative_to(base).as_posix(): f.read_text(encoding='utf-8')
                 for f in base.rglob('*') if f.is_file()}
        check(after == files, 'Scanner changed the project')
    print('PASS read-only project scan, nested roots and config redaction')


if __name__ == '__main__':
    validate_package()
    validate_scanner()
