#!/usr/bin/env python3
"""Read-only ArkTS/Cangjie source inventory. No project code or SDK is executed."""
import argparse
import collections
import json
import os
from pathlib import Path
import re

SKIP = {'.git', '.idea', '.hvigor', '.sign', '.toolchains', '.cxx', '.gradle',
        'node_modules', 'oh_modules', 'build', 'target', 'dist', 'coverage', 'generated'}
PATTERNS = {
    'ui': r'@(?:ComponentV2|Component|Builder|Entry)\b',
    'system': r'(?:@kit\.|@ohos\.|@system\.)',
    'db': r'\b(?:relationalStore|querySql|executeSql|beginTransaction|rollBack)\b',
    'data': r'\b(?:JSON\.(?:parse|stringify)|\w+\.(?:sort|reduce|filter|map|matchAll)|(?:Uint|Int|Float)\d+Array)\b',
    'loop': r'\b(?:for|while)\s*\(',
    'async': r'\b(?:taskpool|worker|spawn|Future|launchAsync)\b|@Concurrent\b',
    'bridge': r'@Interop\s*\[\s*ArkTS|ark_interop|JSModule\.registerModule|\.so[\'"]|napi_(?:module|env|value)|@C\b|\bforeign\s+func\b',
}
PATTERNS = {key: re.compile(expr) for key, expr in PATTERNS.items()}


def scan(root):
    report = {'configs': [], 'nested_projects': [], 'signing_hint': [], 'skipped': [], 'modules': {}}
    counts = collections.Counter()
    def error(exc):
        report['skipped'].append(str(Path(exc.filename).relative_to(root)))
    for base, dirs, files in os.walk(root, onerror=error, followlinks=False):
        folder = Path(base)
        dirs[:] = sorted(d for d in dirs if d not in SKIP and not (folder / d).is_symlink())
        if folder != root and 'AppScope' in dirs and 'build-profile.json5' in files:
            report['nested_projects'].append(folder.relative_to(root).as_posix())
            dirs.clear()
            continue
        for name in sorted(files):
            path = folder / name
            config = name in {'app.json5', 'module.json5', 'build-profile.json5', 'hvigorfile.ts',
                              'oh-package.json5', 'cjpm.toml', 'CMakeLists.txt'}
            if not config and path.suffix not in {'.ets', '.ts', '.cj', '.c', '.cpp', '.h'}:
                continue
            rel = path.relative_to(root)
            label = rel.as_posix()
            if path.is_symlink() or not path.is_file():
                report['skipped'].append(label)
                continue
            try:
                if config:
                    report['configs'].append(label)
                    if name == 'build-profile.json5' and re.search(r'\bsigningConfig[s]?\b', path.read_text(encoding='utf8')):
                        report['signing_hint'].append(label)
                    continue
                idx = next((i for i, part in enumerate(rel.parts[:-1]) if part == 'src'), None)
                module = '/'.join(rel.parts[:idx]) if idx else '.'
                kind = 'declaration' if name.endswith(('.d.ts', '.d.ets')) else path.suffix[1:]
                tags = {}
                with path.open(encoding='utf8') as stream:
                    for n, line in enumerate(stream, 1):
                        for key, pattern in PATTERNS.items():
                            if key not in tags and pattern.search(line):
                                tags[key] = n
                counts[kind] += 1
                report['modules'].setdefault(module, []).append({'path': label, 'kind': kind, 'signals': tags})
            except (OSError, UnicodeError):
                report['skipped'].append(label)
    report['counts'] = dict(counts)
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project', type=Path)
    args = parser.parse_args()
    root = args.project.resolve()
    if not root.is_dir():
        parser.error('Expected a project directory')
    report = scan(root)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if not report['configs'] and not report['counts']:
        parser.exit(1, 'No recognized sources or project configuration\n')
