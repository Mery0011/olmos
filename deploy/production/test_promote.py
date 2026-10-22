import importlib.util
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('promote', Path(__file__).with_name('promote.py'))
promote = importlib.util.module_from_spec(spec)
spec.loader.exec_module(promote)


class PromotionTests(unittest.TestCase):
    def test_checks_both_repository_identities_and_exact_payload_hashes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            manifest = {}
            for component, repo in [('api', 'olmos'), ('web', 'olmos-next')]:
                (root / (component + '.tar.gz')).write_bytes(component.encode())
                manifest[component] = {'repository': 'Mery0011/' + repo, 'commit': 'a' * 40, 'run': '123', 'sha256': promote.digest(root / (component + '.tar.gz'))}
            (root / 'release.json').write_text(json.dumps(manifest))
            self.assertEqual(promote.validate_bundle(root), manifest)
            (root / 'web.tar.gz').write_bytes(b'changed')
            with self.assertRaisesRegex(ValueError, 'checksum'):
                promote.validate_bundle(root)

    def test_rejects_traversal_outside_links_special_entries_and_env(self):
        for name in ['/etc/passwd', '../escape', 'node_modules/../../escape', '.env', '.env.production']:
            with self.assertRaises(ValueError):
                promote.validate_members([tarfile.TarInfo(name)])
        for kind, target in [(tarfile.SYMTYPE, '../../../etc'), (tarfile.LNKTYPE, '/etc/passwd')]:
            entry = tarfile.TarInfo('node_modules/link')
            entry.type, entry.linkname = kind, target
            with self.assertRaises(ValueError):
                promote.validate_members([entry])
        entry = tarfile.TarInfo('device'); entry.type = tarfile.CHRTYPE
        with self.assertRaises(ValueError):
            promote.validate_members([entry])

    def test_allows_normal_payloads_and_internal_package_links(self):
        entry = tarfile.TarInfo('./node_modules/.bin/tool')
        entry.type, entry.linkname = tarfile.SYMTYPE, '../tool/bin.js'
        promote.validate_members([tarfile.TarInfo('./'), tarfile.TarInfo('./dist/apps/olmos-api/main.js'), entry])

    def test_switch_is_atomic_and_retains_previous_target_for_recovery(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory).resolve()
            (root / 'old').mkdir(); (root / 'new').mkdir()
            link = root / 'current'; link.symlink_to(root / 'old')
            previous = link.resolve()
            promote.switch(link, root / 'new')
            self.assertEqual(link.resolve(), root / 'new')
            promote.switch(link, previous)
            self.assertEqual(link.resolve(), root / 'old')
            self.assertFalse(list(root.glob('.current-promotion-*')))

    def test_web_checks_require_the_exact_build_id_on_every_route(self):
        class Response:
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self): return b'<script id="__NEXT_DATA__" type="application/json">{"buildId":"checked"}</script>'
        with patch.object(promote.urllib.request, 'urlopen', return_value=Response()) as request:
            promote.web_check('https://olmos.kr', 'checked')
            self.assertEqual(request.call_count, 4)
        with patch.object(promote.urllib.request, 'urlopen', return_value=Response()), patch.object(promote.time, 'sleep'):
            with self.assertRaisesRegex(RuntimeError, 'identity'):
                promote.web_check('https://olmos.kr', 'old')

    def test_failed_web_activation_restores_both_application_links(self):
        from types import SimpleNamespace
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory).resolve()
            roots = {name: base / name for name in ['api', 'web']}
            for root in roots.values():
                (root / 'releases/old').mkdir(parents=True)
                (root / 'current').symlink_to(root / 'releases/old')
            manifest = {name: {'commit': 'a' * 40, 'run': '123'} for name in roots}
            def unpack(archive, destination):
                component = archive.name.split('.')[0]
                files = ['dist/apps/olmos-api/main.js', 'package.json'] if component == 'api' else ['server.js', '.next/BUILD_ID', 'next-i18next.config.js']
                for file in files:
                    target = destination / file; target.parent.mkdir(parents=True, exist_ok=True); target.write_text('checked')
                directories = ['node_modules'] if component == 'api' else ['public', '.next/static']
                for item in directories: (destination / item).mkdir(parents=True, exist_ok=True)
                if component == 'web':
                    (destination / 'deployment-manifest.json').write_text(json.dumps({'commit': 'a' * 40, 'run': '123', 'api': '/backend', 'graphql': '/graphql', 'ws': '/chat'}))
            calls = []
            def restart(component):
                calls.append(component)
                if calls == ['api', 'web']: raise RuntimeError('fixture web startup failed')
            class Response:
                def __enter__(self): return self
                def __exit__(self, *args): pass
                def read(self, *args): return b'{"errors":[{"message":"Bearer Token is not provided!"}]}'
            with patch.object(promote, 'BASE', base), patch.object(promote, 'ROOTS', roots), patch.object(promote, 'BACKUPS', base / 'backups'), \
                 patch.object(promote.os, 'geteuid', return_value=0), patch.object(promote, 'validate_bundle', return_value=manifest), \
                 patch.object(promote.subprocess, 'run'), patch.object(promote, 'assert_loopback'), \
                 patch.object(promote.shutil, 'disk_usage', return_value=SimpleNamespace(free=4 * 1024 ** 3)), \
                 patch.object(promote, 'extract', side_effect=unpack), patch.object(promote.os, 'chown'), \
                 patch.object(promote.pwd, 'getpwnam', return_value=SimpleNamespace(pw_uid=1, pw_gid=1)), \
                 patch.object(promote, 'control', side_effect=restart), patch.object(promote, 'wait_api'), \
                 patch.object(promote, 'catalog_check'), patch.object(promote.urllib.request, 'urlopen', return_value=Response()):
                with self.assertRaisesRegex(RuntimeError, 'fixture web'):
                    promote.promote(base / 'bundle')
            self.assertEqual(calls, ['api', 'web', 'web', 'api'])
            for root in roots.values(): self.assertEqual((root / 'current').resolve(), root / 'releases/old')

    def test_missing_order_schema_is_not_mistaken_for_an_authentication_guard(self):
        class Response:
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self, *args): return b'{"errors":[{"message":"Cannot query field getMyOrders"}]}'
        with patch.object(promote.urllib.request, 'urlopen', return_value=Response()):
            with self.assertRaisesRegex(RuntimeError, 'authentication'):
                promote.order_guard_check()


if __name__ == '__main__':
    unittest.main()
