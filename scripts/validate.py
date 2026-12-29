#!/usr/bin/env python3
"""Validate the distributable skill and exercise the project scanner offline."""
import html
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def check(ok, message):
    if not ok:
        raise SystemExit(message)


def prose(path):
    """Ignore fenced code blocks when checking headings and inline links."""
    fence = None
    for line in path.read_text(encoding='utf-8').splitlines():
        if fence:
            if line.strip().startswith(fence) and not line.strip().strip(fence[0]):
                fence = None
        elif match := re.match(r'^\s*(`{3,}|~{3,})', line):
            fence = match[1]
        else:
            yield line


def anchors(path):
    names = set()
    for line in prose(path):
        match = re.match(r'^#{1,6}\s+(.+)', line)
        if not match:
            continue
        title = html.unescape(re.sub(r'</?sup>', '', match[1].strip())).lower()
        slug = re.sub(r'[^\w -]', '', title).replace(' ', '-')
        name = slug
        suffix = 1
        while name in names:
            name = f'{slug}-{suffix}'
            suffix += 1
        names.add(name)
    return names


def validate_package():
    for item in ('agents/openai.yaml', 'docs/installation.md', 'docs/installation.en.md',
                 'references/official-docs/LICENSE', 'LICENSE',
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
    md_paths = [ROOT / 'README.md', ROOT / 'README.en.md', ROOT / 'SKILL.md',
                *sorted((ROOT / 'docs').rglob('*.md')),
                *sorted((ROOT / 'references').rglob('*.md'))]
    doc_anchors = {path.resolve(): anchors(path) for path in md_paths}
    commands = []
    link_re = re.compile(r'''\]\(([^\s)]+)(?:\s+"[^"]*")?\)|(?:href|src)=["']([^"']+)["']''')
    for path in md_paths:
        for line in prose(path):
            for md_url, attr_url in link_re.findall(line):
                raw = md_url or attr_url
                parsed = urlsplit(raw)
                if parsed.scheme or parsed.netloc:
                    continue
                target = (path.parent / unquote(parsed.path)).resolve() if parsed.path else path.resolve()
                check(ROOT in target.parents and target.is_file(), f'Broken link in {path.relative_to(ROOT)}: {raw}')
                if parsed.fragment and target.suffix == '.md':
                    fragment = unquote(parsed.fragment)
                    check(fragment in doc_anchors.get(target, anchors(target)),
                          f'Unknown anchor in {path.relative_to(ROOT)}: {raw}')
        if path.parent == ROOT and path.name.startswith('README'):
            doc = path.read_text(encoding='utf-8')
            commands.append(re.findall(r'^```bash\n(.*?)\n```', doc, re.S | re.M))
    check(len(commands) == 2 and commands[0] and commands[0] == commands[1],
          'README commands differ or are missing')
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
